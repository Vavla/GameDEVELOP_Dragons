import Phaser from 'phaser';
import { isPortrait } from './layout';

/** Состояние экранных кнопок движения (читается игроком каждый кадр). */
export interface TouchState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

/** Действия экранных кнопок, которые сцена выполняет по нажатию. */
export interface TouchCallbacks {
  onFire: () => void;
  onShield: () => void;
  onPause: () => void;
}

/** Глубина кнопок действий: выше HUD (5), ниже сообщений (8) и мини-меню (20). */
const BUTTON_DEPTH = 6;

/** Глубина кнопки паузы: выше оверлея паузы (10), чтобы её можно было снять. */
const PAUSE_DEPTH = 11;

/** Радиус кнопок действий (пикселей). */
const ACTION_RADIUS = 48;

/** Размер квадратной кнопки паузы (пикселей). */
const PAUSE_SIZE = 44;

/** Прозрачность кнопок в покое и при нажатии. */
const BUTTON_ALPHA = 0.4;
const BUTTON_ALPHA_ACTIVE = 0.7;

/** Цвета: фон кнопки, обводка, подпись. */
const BUTTON_FILL = 0x1e293b;
const BUTTON_STROKE = 0xfacc15;
const LABEL_COLOR = '#ffffff';

/** Отступ кнопок правого столбика от правого и нижнего края экрана (пикселей). */
const COLUMN_EDGE_MARGIN = 16;

/** Вертикальный зазор между кнопками правого столбика (пикселей). */
const BUTTON_GAP = 12;

/**
 * Радиус кнопок D-pad: такой же, как у кнопок «Огонь»/«Щит», чтобы
 * весь нижний ряд управления выглядел одинаковым.
 */
const D_PAD_RADIUS = ACTION_RADIUS;

/**
 * Расстояние от центра крестовины до центра каждой кнопки (пикселей).
 * Подобрано так, чтобы соседние по диагонали круги не наезжали друг
 * на друга: D_PAD_RADIUS * √2 ≈ 68, берём с небольшим зазором.
 */
const D_PAD_STEP = 72;

/** Отступ крестовины от левого и нижнего края экрана (пикселей). */
const D_PAD_EDGE_MARGIN = 16;

/** Размер шрифта стрелок D-pad (пикселей). */
const D_PAD_GLYPH_SIZE = 34;

/**
 * Определяет устройство с грубым указателем (палец): на нём показываем
 * экранные кнопки. На десктопе с мышью/клавиатурой — false.
 */
export function isTouchDevice(scene: Phaser.Scene): boolean {
  if (!scene.sys.game.device.input.touch) {
    return false;
  }
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(pointer: coarse)').matches;
}

/**
 * Экранные кнопки для тач-устройств: «Огонь» и «Щит» справа внизу и кнопка
 * паузы в правом нижнем углу. В вертикальном профиле слева внизу добавляется
 * D-pad движения, расставленный как стрелки на клавиатуре. Кнопки «Огонь»
 * и «Щит» видны только пока есть купленное снаряжение (см. setInventory).
 */
export class TouchControls {
  /** Состояние кнопок движения: читается Player каждый кадр. */
  readonly state: TouchState = { left: false, right: false, up: false, down: false };

  private readonly fireButton: Phaser.GameObjects.Arc;
  private readonly fireLabel: Phaser.GameObjects.Text;
  private readonly shieldButton: Phaser.GameObjects.Arc;
  private readonly shieldLabel: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, callbacks: TouchCallbacks) {
    // Несколько указателей нужны, чтобы одновременно удерживать стрелку
    // движения и нажимать кнопку действия.
    scene.input.addPointer(3);

    const { width, height } = scene.scale;

    // Кнопка паузы стоит в нижнем правом углу, «Огонь» и «Щит» — столбиком над ней:
    // кнопки не наезжают друг на друга и не перекрывают иконку меню вверху экрана.
    const actionX = width - COLUMN_EDGE_MARGIN - ACTION_RADIUS;
    const pauseY = height - COLUMN_EDGE_MARGIN - PAUSE_SIZE / 2;
    const shieldY = pauseY - PAUSE_SIZE / 2 - BUTTON_GAP - ACTION_RADIUS;
    const fireY = shieldY - ACTION_RADIUS * 2 - BUTTON_GAP;

    const fire = this.createActionButton(scene, actionX, fireY, 'Огонь', callbacks.onFire);
    this.fireButton = fire.button;
    this.fireLabel = fire.label;
    const shield = this.createActionButton(scene, actionX, shieldY, 'Щит', callbacks.onShield);
    this.shieldButton = shield.button;
    this.shieldLabel = shield.label;
    this.createPauseButton(
      scene,
      width - COLUMN_EDGE_MARGIN - PAUSE_SIZE / 2,
      pauseY,
      callbacks.onPause,
    );

    // D-pad движения рисуем только в вертикальном профиле: в горизонтальном
    // окне им не хватает места в нижнем левом углу.
    if (isPortrait()) {
      this.createDirectionPad(scene, height);
    }
  }

  /**
   * Показывает или скрывает кнопки «Огонь» и «Щит» по остатку снаряжения:
   * кнопка появляется на экране, только пока есть купленный запас (снаряды
   * огня или прочность щита). Вызывается сценой при каждом изменении остатков.
   */
  setInventory(shieldHits: number, fireShots: number): void {
    this.shieldButton.setVisible(shieldHits > 0);
    this.shieldLabel.setVisible(shieldHits > 0);
    this.fireButton.setVisible(fireShots > 0);
    this.fireLabel.setVisible(fireShots > 0);
  }

  /**
   * D-pad движения в левом нижнем углу, расположение как у стрелок на
   * клавиатуре: «вверх» сверху по центру, «влево» и «вправо» по бокам
   * на средней линии, «вниз» снизу по центру.
   */
  private createDirectionPad(scene: Phaser.Scene, height: number): void {
    const centerX = D_PAD_EDGE_MARGIN + D_PAD_STEP + D_PAD_RADIUS;
    const centerY = height - D_PAD_EDGE_MARGIN - D_PAD_STEP - D_PAD_RADIUS;

    this.createDirectionButton(scene, centerX, centerY - D_PAD_STEP, '↑', 'up');
    this.createDirectionButton(scene, centerX - D_PAD_STEP, centerY, '←', 'left');
    this.createDirectionButton(scene, centerX + D_PAD_STEP, centerY, '→', 'right');
    this.createDirectionButton(scene, centerX, centerY + D_PAD_STEP, '↓', 'down');
  }

  /** Кнопка D-pad: удерживание включает направление, отпускание — выключает. */
  private createDirectionButton(
    scene: Phaser.Scene,
    x: number,
    y: number,
    glyph: string,
    direction: keyof TouchState,
  ): void {
    const button = this.createCircle(scene, x, y, D_PAD_RADIUS);
    this.addLabel(scene, x, y, glyph, D_PAD_GLYPH_SIZE);

    const press = (): void => {
      this.state[direction] = true;
      button.setAlpha(BUTTON_ALPHA_ACTIVE);
    };
    const release = (): void => {
      this.state[direction] = false;
      button.setAlpha(BUTTON_ALPHA);
    };

    button.on('pointerdown', press);
    button.on('pointerup', release);
    button.on('pointerupoutside', release);
    button.on('pointerout', release);
  }

  /** Кнопка действия («Огонь»/«Щит»): одиночное нажатие по pointerdown. */
  private createActionButton(
    scene: Phaser.Scene,
    x: number,
    y: number,
    label: string,
    onAction: () => void,
  ): { button: Phaser.GameObjects.Arc; label: Phaser.GameObjects.Text } {
    const button = this.createCircle(scene, x, y, ACTION_RADIUS);
    const text = this.addLabel(scene, x, y, label, 16);

    button.on('pointerdown', () => {
      button.setAlpha(BUTTON_ALPHA_ACTIVE);
      onAction();
    });
    button.on('pointerup', () => button.setAlpha(BUTTON_ALPHA));
    button.on('pointerupoutside', () => button.setAlpha(BUTTON_ALPHA));

    return { button, label: text };
  }

  /** Кнопка паузы в правом нижнем углу: выше оверлея паузы, чтобы её можно было снять. */
  private createPauseButton(scene: Phaser.Scene, x: number, y: number, onPause: () => void): void {
    const button = this.createCircle(scene, x, y, PAUSE_SIZE / 2, PAUSE_DEPTH);
    this.addLabel(scene, x, y, 'II', 20, PAUSE_DEPTH + 1);
    button.on('pointerdown', onPause);
  }

  /** Полупрозрачный круг с обводкой и круглой зоной нажатия. */
  private createCircle(
    scene: Phaser.Scene,
    x: number,
    y: number,
    radius: number,
    depth = BUTTON_DEPTH,
  ): Phaser.GameObjects.Arc {
    const button = scene.add
      .circle(x, y, radius, BUTTON_FILL, BUTTON_ALPHA)
      .setStrokeStyle(2, BUTTON_STROKE)
      .setDepth(depth);

    // Локальные координаты Shape: центр круга в (radius, radius).
    button.setInteractive(
      new Phaser.Geom.Circle(radius, radius, radius),
      Phaser.Geom.Circle.Contains,
    );
    return button;
  }

  /** Подпись поверх кнопки (не интерактивна, нажатие ловит круг под ней). */
  private addLabel(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    fontSize: number,
    depth = BUTTON_DEPTH + 1,
  ): Phaser.GameObjects.Text {
    return scene.add
      .text(x, y, text, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: `${fontSize}px`,
        color: LABEL_COLOR,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(depth);
  }
}