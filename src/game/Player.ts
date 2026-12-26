import Phaser from 'phaser';
import {
  PLAYER_SPEED,
  PLAYER_TARGET_WIDTH,
  START_X,
  START_Y,
  SWIPE_DAMPING,
  SWIPE_IMPULSE_SCALE,
  SWIPE_MAX_SPEED,
  SWIPE_MIN_DISTANCE,
  SWIPE_STOP_SPEED,
} from './constants';

/**
 * Дракон игрока: движение стрелками или WASD с нормализацией диагонали
 * и удержание в границах экрана. На тач-устройствах движение задаёт жест:
 * свайп-импульс (горизонтальный профиль) или следование за пальцем
 * (вертикальный профиль). Сцена только вызывает update().
 */
export class Player {
  /** Картинка дракона — используется подсистемой препятствий для проверок столкновений. */
  readonly image: Phaser.GameObjects.Image;

  private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly wasd: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  /** Текущая скорость импульса от свайпа (пикселей в секунду). */
  private vx = 0;
  private vy = 0;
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

    this.applySwipeMotion(seconds, dx !== 0 || dy !== 0);
    this.keepOnScreen();
  }

  /** Задаёт импульс скорости по свайпу (направление и длина жеста). */
  applySwipeImpulse(dx: number, dy: number): void {
    const length = Math.hypot(dx, dy);
    if (length < SWIPE_MIN_DISTANCE) {
      return;
    }
    const speed = Math.min(length * SWIPE_IMPULSE_SCALE, SWIPE_MAX_SPEED);
    this.vx = (dx / length) * speed;
    this.vy = (dy / length) * speed;
  }

  /**
   * Смещает дракона на величину перемещения пальца (управление «за пальцем»
   * в вертикальном профиле). Импульс свайпа при этом гаснет.
   */
  moveBy(dx: number, dy: number): void {
    this.vx = 0;
    this.vy = 0;
    this.image.x += dx;
    this.image.y += dy;
    this.keepOnScreen();
  }

  /** Возвращает дракона на стартовую позицию (новый уровень). */
  resetPosition(): void {
    this.image.setPosition(START_X, START_Y);
    this.vx = 0;
    this.vy = 0;
  }

  /** Задаёт множитель скорости дракона (усиление из магазина). */
  setSpeedMultiplier(value: number): void {
    this.speedMultiplier = value;
  }

  /** Смещает дракона по импульсу свайпа и гасит его со временем. */
  private applySwipeMotion(seconds: number, keyboardActive: boolean): void {
    if (this.vx === 0 && this.vy === 0) {
      return;
    }
    // Клавиатурное управление перехватывает движение — импульс гаснет.
    if (keyboardActive) {
      this.vx = 0;
      this.vy = 0;
      return;
    }

    const prevX = this.image.x;
    const prevY = this.image.y;
    this.image.x += this.vx * seconds;
    this.image.y += this.vy * seconds;
    this.keepOnScreen();
    // Достиг границы — гасим соответствующую компоненту, чтобы дракон не «прилипал».
    if (this.image.x !== prevX + this.vx * seconds) this.vx = 0;
    if (this.image.y !== prevY + this.vy * seconds) this.vy = 0;

    const decay = Math.exp(-SWIPE_DAMPING * seconds);
    this.vx *= decay;
    this.vy *= decay;
    if (Math.hypot(this.vx, this.vy) < SWIPE_STOP_SPEED) {
      this.vx = 0;
      this.vy = 0;
    }
  }

  private keepOnScreen(): void {
    const halfW = this.image.displayWidth / 2;
    const halfH = this.image.displayHeight / 2;
    const { width, height } = this.image.scene.scale;
    this.image.x = Phaser.Math.Clamp(this.image.x, halfW, width - halfW);
    this.image.y = Phaser.Math.Clamp(this.image.y, halfH, height - halfH);
  }
}
