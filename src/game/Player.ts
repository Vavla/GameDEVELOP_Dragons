import Phaser from 'phaser';
import {
  LINE_COUNT,
  PLAYER_SPEED,
  PLAYER_TARGET_WIDTH,
  SPEED_BOOST_MULTIPLIER,
  START_X,
  START_Y,
  SWIPE_MOVE_SPEED,
  SWIPE_STEP_FRACTION,
} from './constants';

/**
 * Дракон игрока. Движение: клавиатура/WASD — свободное; свайпы — дискретные
 * смещения по вертикальным линиям поля (шаг — доля линии, см. SWIPE_STEP_FRACTION;
 * с ускорением перелёт между позициями быстрее). Сцена только вызывает
 * update() и moveByLines().
 */
export class Player {
  /** Картинка дракона — используется подсистемой препятствий для проверок столкновений. */
  readonly image: Phaser.GameObjects.Image;

  private readonly scene: Phaser.Scene;
  private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly wasd: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  /** Позиция дракона на шкале линий в дробных линиях (0 — левый край). */
  private linePos = 0;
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

  /** Ширина одной вертикальной линии поля (пикселей). */
  private get lineWidth(): number {
    return this.scene.scale.width / LINE_COUNT;
  }

  /** X-центры границ соседних линий: от левого края до правого. */
  private lineCenterX(line: number): number {
    return this.lineWidth * (line + 0.5);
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
      // Клавиатура двигает дракона свободно: позиция на шкале линий
      // следует за X (дробная — шаг свайпа коря линии).
      this.linePos = this.clampLinePos(this.image.x / this.lineWidth - 0.5);
    }

    this.keepOnScreen();
  }

  /**
   * Сдвигает дракон свайпом на шаг линии (направление: +1 вправо, -1 влево).
   * Шаг — доля линии (SWIPE_STEP_FRACTION), чтобы дракон шириной в две линии
   * мог проходить между препятствиями. С ускорением перелёт быстрее.
   */
  moveByLines(direction: number): void {
    this.moveToLinePos(this.linePos + direction * SWIPE_STEP_FRACTION);
  }

  /** Смещает дракона вверх или вниз на четверть поля (вертикальный свайп). */
  moveVertically(up: boolean): void {
    const dy = this.scene.scale.height * 0.25;
    this.image.y += up ? -dy : dy;
    this.keepOnScreen();
  }

  /** Плавно перемещает дракона к целевой позиции на шкале линий. */
  private moveToLinePos(linePos: number): void {
    this.linePos = this.clampLinePos(linePos);
    const targetX = this.lineCenterX(this.linePos);
    // Ускорение увеличивает скорость перелёта между позициями.
    const speed = SWIPE_MOVE_SPEED * this.speedMultiplier;
    this.scene.tweens.killTweensOf(this.image);
    this.scene.tweens.add({
      targets: this.image,
      x: targetX,
      duration: (Math.abs(targetX - this.image.x) / speed) * 1000,
      ease: 'Quad.out',
      onUpdate: () => this.keepOnScreen(),
    });
  }

  private clampLinePos(linePos: number): number {
    return Phaser.Math.Clamp(linePos, 0, LINE_COUNT - 1);
  }

  /** Возвращает дракона на стартовую позицию (новый уровень). */
  resetPosition(): void {
    this.scene.tweens.killTweensOf(this.image);
    this.image.setPosition(START_X, START_Y);
    this.linePos = this.clampLinePos(START_X / this.lineWidth - 0.5);
  }

  /** Задаёт множитель скорости дракона (усиление из магазина). */
  setSpeedMultiplier(value: number): void {
    this.speedMultiplier = value;
  }

  private keepOnScreen(): void {
    const halfW = this.image.displayWidth / 2;
    const halfH = this.image.displayHeight / 2;
    const { width, height } = this.scene.scale;
    this.image.x = Phaser.Math.Clamp(this.image.x, halfW, width - halfW);
    this.image.y = Phaser.Math.Clamp(this.image.y, halfH, height - halfH);
  }
}
