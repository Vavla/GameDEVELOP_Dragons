import Phaser from 'phaser';
import { HUD_TOP_Y } from './constants';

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

/** Глубина кнопок движения и действий: выше HUD (5), ниже сообщений (8) и мини-меню (20). */
const BUTTON_DEPTH = 6;

/** Глубина кнопки паузы: выше оверлея паузы (10), чтобы её можно было снять. */
const PAUSE_DEPTH = 11;

/** Радиус кнопок D-pad и действий (пикселей). */
const D_PAD_RADIUS = 36;
const ACTION_RADIUS = 44;

/** Размер квадратной кнопки паузы (пикселей). */
const PAUSE_SIZE = 44;

/** Прозрачность кнопок в покое и при нажатии. */
const BUTTON_ALPHA = 0.4;
const BUTTON_ALPHA_ACTIVE = 0.7;

/** Цвета: фон кнопки, обводка, подпись. */
const BUTTON_FILL = 0x1e293b;
const BUTTON_STROKE = 0xfacc15;
const LABEL_COLOR = '#ffffff';

/** Отступы углов D-pad и кнопок действий от краёв экрана (пиксели). */
const PAD_LEFT_X = 48;
const PAD_RIGHT_X = 160;
const PAD_CENTER_Y_OFFSET = 104;
const PAD_UP_Y_OFFSET = 152;
const PAD_DOWN_Y_OFFSET = 56;
const ACTION_RIGHT_X = 80;
const ACTION_FIRE_Y_OFFSET = 160;
const ACTION_SHIELD_Y_OFFSET = 64;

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
 * Экранные кнопки для тач-устройств: D-pad движения слева и кнопки
 * «Огонь», «Щит», «Пауза». Состояние движения читает Player, действия
 * приходят колбэками из игровой сцены.
 */
export class TouchControls {
  readonly state: TouchState = { left: false, right: false, up: false, down: false };

  constructor(scene: Phaser.Scene, callbacks: TouchCallbacks) {
    // Несколько указателей нужны, чтобы держать направление и стрелять одновременно.
    scene.input.addPointer(3);

    const { width, height } = scene.scale;

    this.createDirectionButton(scene, PAD_LEFT_X, height - PAD_CENTER_Y_OFFSET, '←', 'left');
    this.createDirectionButton(scene, PAD_RIGHT_X, height - PAD_CENTER_Y_OFFSET, '→', 'right');
    this.createDirectionButton(scene, PAD_LEFT_X + D_PAD_RADIUS * 2, height - PAD_UP_Y_OFFSET, '↑', 'up');
    this.createDirectionButton(scene, PAD_LEFT_X + D_PAD_RADIUS * 2, height - PAD_DOWN_Y_OFFSET, '↓', 'down');

    this.createActionButton(scene, width - ACTION_RIGHT_X, height - ACTION_FIRE_Y_OFFSET, 'Огонь', callbacks.onFire);
    this.createActionButton(scene, width - ACTION_RIGHT_X, height - ACTION_SHIELD_Y_OFFSET, 'Щит', callbacks.onShield);
    this.createPauseButton(scene, width / 2, HUD_TOP_Y, callbacks.onPause);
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
    this.addLabel(scene, x, y, glyph, 28);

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

  /** Кнопка паузы вверху по центру: выше оверлея паузы, чтобы её можно было снять. */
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