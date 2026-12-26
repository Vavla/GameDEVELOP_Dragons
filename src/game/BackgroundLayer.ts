import Phaser from 'phaser';
import {
  BACKGROUND_DIM_ALPHA,
  BACKGROUND_SCROLL_FACTOR,
  BACKGROUND_TILES,
  SCROLL_SPEED,
} from './constants';

/**
 * Подсистема отрисовки игрового поля: зеркально прокручиваемый фон,
 * затемняющий слой и лёгкие перистые облака.
 * Игровая сцена только создаёт её и вызывает update().
 */
export class BackgroundLayer {
  private readonly scene: Phaser.Scene;
  private tiles: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.createTiles();
    this.createDimOverlay();
  }

  /** Прокручивает фон и облака строго вниз, без горизонтального покачивания. */
  update(seconds: number): void {
    this.scrollTiles(seconds);
  }

  /**
   * Две плитки фона в стек: нижняя — как есть, верхняя — отражённая по вертикали.
   * Зеркальная плитка стыкуется с обычной «цвет в цвет», поэтому шва не видно.
   */
  private createTiles(): void {
    const { width, height } = this.scene.scale;
    const source = this.scene.textures.get('background').getSourceImage();
    const sourceWidth = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    const sourceHeight = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    // Масштаб «cover»: плитка не меньше поля по обеим осям, поэтому фон
    // заполняет экран в любом профиле и не оставляет пустых полос при прокрутке.
    const scale = Math.max(width / sourceWidth, height / sourceHeight);
    const tileHeight = sourceHeight * scale;
    for (let i = 0; i < BACKGROUND_TILES; i++) {
      this.tiles.push(
        this.scene.add
          .image(width / 2, tileHeight / 2 - i * tileHeight, 'background')
          .setScale(scale)
          .setFlipY(i % 2 === 1)
          .setDepth(-1),
      );
    }
  }

  /** Затемняющий слой между фоном и игровыми объектами — приглушает яркость моря. */
  private createDimOverlay(): void {
    const { width, height } = this.scene.scale;
    this.scene.add
      .rectangle(width / 2, height / 2, width, height, 0x000000, BACKGROUND_DIM_ALPHA)
      .setDepth(0);
  }

  /** Фон движется только вниз с постоянной скоростью (не зависит от фазы). */
  private scrollTiles(seconds: number): void {
    const { height } = this.scene.scale;
    this.tiles.forEach((tile) => {
      tile.y += SCROLL_SPEED * BACKGROUND_SCROLL_FACTOR * seconds;
      if (tile.y - tile.displayHeight / 2 > height) {
        tile.y -= tile.displayHeight * BACKGROUND_TILES;
        // При переносе наверх плитка становится соседкой другой плитки, поэтому
        // ориентация берётся противоположной ЕЁ текущей ориентации — тогда низ
        // новой верхней плитки зеркально продолжит верх нижней.
        const other = this.tiles.find((t) => t !== tile);
        if (other) {
          tile.setFlipY(!other.flipY);
        }
      }
    });
  }

}
