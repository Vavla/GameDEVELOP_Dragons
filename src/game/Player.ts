import Phaser from 'phaser';
import { fieldBottomY, PLAYER_SPEED, PLAYER_TARGET_WIDTH, START_X, START_Y } from './constants';
import type { JoystickDirection } from './JoystickControls';

/**
 * Дракон игрока. Движение свободное и непрерывное: клавиатура/WASD и джойстик
 * двигают дракона в направлении нажатия с скоростью PLAYER_SPEED (с ускорением
 * из магазина — быстрее). Сцена только вызывает update() и moveByDirection().
 */
export class Player {
  /** Картинка дракона — используется подсистемой препятствий для проверок столкновений. */
  readonly image: Phaser.GameObjects.Image;

  private readonly scene: Phaser.Scene;
  private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly wasd: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  /** Множитель скорости: 1 — обычная, больше — после покупки ускорения. */
  private speedMultiplier = 1;

  constructor(
    scene: Phaser.Scene,
    wasd: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>,
    cursors: Phaser.Types.Input.Keyboard.CursorKeys,
  ) {
    // Столкновение считается по маскам видимых пикселей (HitMask).
    this.image = scene.add.image(START_X, START_Y, 'dragon');
    // Масштаб считаем от исходной ширины, чтобы картинка любого размера была одной величины.
    this.image.setScale(PLAYER_TARGET_WIDTH / this.image.width);
    this.scene = scene;
    this.wasd = wasd;
    this.cursors = cursors;
  }

  /** Верхняя кромка картинки (для проверки пересечения финиша). */
  get top(): number {
    return this.image.y - this.image.displayHeight / 2;
  }

  update(seconds: number): void {
    let dx = 0;
    let dy = 0;
    if (this.wasd.A.isDown || this.cursors.left.isDown) dx -= 1;
    if (this.wasd.D.isDown || this.cursors.right.isDown) dx += 1;
    if (this.wasd.W.isDown || this.cursors.up.isDown) dy -= 1;
    if (this.wasd.S.isDown || this.cursors.down.isDown) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy);
      const speed = PLAYER_SPEED * this.speedMultiplier;
      this.image.x += (dx / length) * speed * seconds;
      this.image.y += (dy / length) * speed * seconds;
    }

    this.keepOnScreen();
  }

  /**
   * Двигает дракона в направлении джойстика: вектор уже нормализован
   * (длина ≤ 1), скорость — та же, что у клавиатуры. Нулевой вектор —
   * джойстик в покое, дракон стоит.
   */
  moveByDirection(direction: JoystickDirection, seconds: number): void {
    if (direction.x === 0 && direction.y === 0) {
      return;
    }
    const speed = PLAYER_SPEED * this.speedMultiplier;
    this.image.x += direction.x * speed * seconds;
    this.image.y += direction.y * speed * seconds;
    this.keepOnScreen();
  }

  /** Возвращает дракона на стартовую позицию (новый уровень). */
  resetPosition(): void {
    this.scene.tweens.killTweensOf(this.image);
    this.image.setPosition(START_X, START_Y);
    this.keepOnScreen();
  }

  /** Задаёт множитель скорости дракона (усиление из магазина). */
  setSpeedMultiplier(value: number): void {
    this.speedMultiplier = value;
  }

  /** Держит дракона в пределах поля: снизу — граница поля (выше джойстика). */
  private keepOnScreen(): void {
    const halfW = this.image.displayWidth / 2;
    const halfH = this.image.displayHeight / 2;
    const { width } = this.scene.scale;
    this.image.x = Phaser.Math.Clamp(this.image.x, halfW, width - halfW);
    this.image.y = Phaser.Math.Clamp(this.image.y, halfH, fieldBottomY() - halfH);
  }
}
