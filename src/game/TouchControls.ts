import Phaser from 'phaser';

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
 * паузы в правом нижнем углу. Движение на тач-устройствах выполняет жест
 * (SwipeControls или FingerFollowControls), а не кнопки направления,
 * поэтому D-pad здесь не нужен.
 */
export class TouchControls {
  constructor(scene: Phaser.Scene, callbacks: TouchCallbacks) {
    // Второй указатель нужен, чтобы одновременно свайпить и нажимать кнопку.
    scene.input.addPointer(1);

    const { width, height } = scene.scale;

    // Кнопка паузы стоит в нижнем правом углу, «Огонь» и «Щит» — столбиком над ней:
    // кнопки не наезжают друг на друга и не перекрывают иконку меню вверху экрана.
    const actionX = width - COLUMN_EDGE_MARGIN - ACTION_RADIUS;
    const pauseY = height - COLUMN_EDGE_MARGIN - PAUSE_SIZE / 2;
    const shieldY = pauseY - PAUSE_SIZE / 2 - BUTTON_GAP - ACTION_RADIUS;
    const fireY = shieldY - ACTION_RADIUS * 2 - BUTTON_GAP;

    this.createActionButton(scene, actionX, fireY, 'Огонь', callbacks.onFire);
    this.createActionButton(scene, actionX, shieldY, 'Щит', callbacks.onShield);
    this.createPauseButton(
      scene,
      width - COLUMN_EDGE_MARGIN - PAUSE_SIZE / 2,
      pauseY,
      callbacks.onPause,
    );
  }

  /** Кнопка действия («Огонь»/«Щит»): одиночное нажатие по pointerdown. */
  private createActionButton(
    scene: Phaser.Scene,
    x: number,
    y: number,
    label: string,
    onAction: () => void,
  ): void {
    const button = this.createCircle(scene, x, y, ACTION_RADIUS);
    this.addLabel(scene, x, y, label, 16);

    button.on('pointerdown', () => {
      button.setAlpha(BUTTON_ALPHA_ACTIVE);
      onAction();
    });
    button.on('pointerup', () => button.setAlpha(BUTTON_ALPHA));
    button.on('pointerupoutside', () => button.setAlpha(BUTTON_ALPHA));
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
  ): void {
    scene.add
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