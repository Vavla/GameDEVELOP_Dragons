import Phaser from 'phaser';
import {
  PLAYER_SPEED,
  PLAYER_TARGET_WIDTH,
  START_X,
  START_Y,
} from './constants';
import type { TouchState } from './TouchControls';

/**
 * Дракон игрока: движение стрелками, WASD или экранными кнопками-стрелками
 * (TouchState) с нормализацией диагонали и удержанием в границах экрана.
 * Сцена только вызывает update().
 */
export class Player {
  /** Картинка дракона — используется подсистемой препятствий для проверок столкновений. */
  readonly image: Phaser.GameObjects.Image;

  private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly wasd: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  /** Состояние экранных кнопок-стрелок (только на тач-устройствах в портрете). */
  private readonly touch?: TouchState;
  /** Множитель скорости: 1 — обычная, больше — после покупки ускорения. */
  private speedMultiplier = 1;

  constructor(
    scene: Phaser.Scene,
    wasd: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>,
    cursors: Phaser.Types.Input.Keyboard.CursorKeys,
    touch?: TouchState,
  ) {
    // Столкновение считается по маскам видимых пикселей (HitMask).
    this.image = scene.add.image(START_X, START_Y, 'dragon');
    // Масштаб считаем от исходной ширины, чтобы картинка любого размера была одной величины.
    this.image.setScale(PLAYER_TARGET_WIDTH / this.image.width);
    this.wasd = wasd;
    this.cursors = cursors;
    this.touch = touch;
  }

  /** Верхняя кромка картинки (для проверки пересечения финиша). */
  get top(): number {
    return this.image.y - this.image.displayHeight / 2;
  }

  update(seconds: number): void {
    let dx = 0;
    let dy = 0;
    if (this.wasd.A.isDown || this.cursors.left.isDown || this.touch?.left) dx -= 1;
    if (this.wasd.D.isDown || this.cursors.right.isDown || this.touch?.right) dx += 1;
    if (this.wasd.W.isDown || this.cursors.up.isDown || this.touch?.up) dy -= 1;
    if (this.wasd.S.isDown || this.cursors.down.isDown || this.touch?.down) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy);
      const speed = PLAYER_SPEED * this.speedMultiplier;
      this.image.x += (dx / length) * speed * seconds;
      this.image.y += (dy / length) * speed * seconds;
    }

    this.keepOnScreen();
  }

  /** Возвращает дракона на стартовую позицию (новый уровень). */
  resetPosition(): void {
    this.image.setPosition(START_X, START_Y);
  }

  /** Задаёт множитель скорости дракона (усиление из магазина). */
  setSpeedMultiplier(value: number): void {
    this.speedMultiplier = value;
  }

  private keepOnScreen(): void {
    const halfW = this.image.displayWidth / 2;
    const halfH = this.image.displayHeight / 2;
    const { width, height } = this.image.scene.scale;
    this.image.x = Phaser.Math.Clamp(this.image.x, halfW, width - halfW);
    this.image.y = Phaser.Math.Clamp(this.image.y, halfH, height - halfH);
  }
}
