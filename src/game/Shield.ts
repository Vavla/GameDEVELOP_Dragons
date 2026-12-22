import Phaser from 'phaser';
import {
  PLAYER_TARGET_WIDTH,
  SHIELD_ALPHA,
  SHIELD_DEPTH,
  SHIELD_HEIGHT,
  SHIELD_TEXTURE_KEY,
} from './constants';

/**
 * Щит игрока: полупрозрачная выпуклая вверх поверхность по ширине дракона.
 *
 * Включается и выключается по клавише R. Пока щит активен, коснувшиеся его
 * препятствия не наносят урон, а враги-драконы наносят вдвое меньше урона.
 * Щит рисуется процедурно и следует за верхом дракона.
 */
export class Shield {
  private readonly scene: Phaser.Scene;
  private readonly image: Phaser.GameObjects.Image;
  private active = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.createTexture();
    this.image = scene.add
      .image(0, 0, SHIELD_TEXTURE_KEY)
      .setOrigin(0.5, 1)
      .setDepth(SHIELD_DEPTH)
      .setVisible(false);
  }

  /** Включён ли щит. */
  get isActive(): boolean {
    return this.active;
  }

  /** Включает/выключает щит (по клавише R). */
  toggle(): void {
    this.setActive(!this.active);
  }

  /** Держит щит прямо над верхом дракона. */
  follow(x: number, top: number): void {
    this.image.setPosition(x, top);
  }

  /** Пересекается ли объект с площадкой щита (по габаритам поверхности). */
  covers(object: Phaser.GameObjects.Image): boolean {
    if (!this.active) {
      return false;
    }
    const halfWidth = this.image.displayWidth / 2;
    const left = this.image.x - halfWidth;
    const right = this.image.x + halfWidth;
    const bottom = this.image.y;
    const top = this.image.y - this.image.displayHeight;

    const objectLeft = object.x - object.displayWidth / 2;
    const objectRight = object.x + object.displayWidth / 2;
    const objectTop = object.y - object.displayHeight / 2;
    const objectBottom = object.y + object.displayHeight / 2;

    return objectRight > left && objectLeft < right && objectBottom > top && objectTop < bottom;
  }

  /** Сброс перед новым уровнем: щит выключается. */
  reset(): void {
    this.setActive(false);
  }

  /** Гасит щит, когда его прочность исчерпана. */
  deactivate(): void {
    this.setActive(false);
  }

  private setActive(value: boolean): void {
    this.active = value;
    this.image.setVisible(value);
  }

  /**
   * Рисует процедурную выпуклую вверх поверхность: верхняя кромка — дуга
   * (в центре выше, у краёв ниже), снизу замкнута прямой. Ширина — как у дракона.
   */
  private createTexture(): void {
    if (this.scene.textures.exists(SHIELD_TEXTURE_KEY)) return;

    const w = PLAYER_TARGET_WIDTH;
    const h = SHIELD_HEIGHT;
    const steps = 24;
    const points: Phaser.Math.Vector2[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = (w * i) / steps;
      const y = h - (4 * h * x * (w - x)) / (w * w);
      points.push(new Phaser.Math.Vector2(x, y));
    }

    const graphics = this.scene.add.graphics();
    graphics.fillStyle(0x93c5fd, SHIELD_ALPHA);
    graphics.fillPoints(points, true);
    graphics.lineStyle(3, 0xbfdbfe, 0.9);
    graphics.strokePoints(points, true);
    graphics.generateTexture(SHIELD_TEXTURE_KEY, w, h);
    graphics.destroy();
  }
}
