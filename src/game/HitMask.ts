import Phaser from 'phaser';

/** Пиксели с меньшей непрозрачностью не считаются видимыми. */
const ALPHA_THRESHOLD = 16;

/**
 * Универсальная маска видимых пикселей текстуры.
 *
 * Текстура один раз уменьшается до сетки, где ячейка помечается непрозрачной,
 * если в ней есть видимые пиксели. Проверка столкновения сравнивает ячейки
 * двух масок, поэтому подход работает для любого спрайта — кристалла, дракона,
 * другого врага — без настройки формы под каждую картинку.
 */
export class HitMask {
  readonly columns: number;
  readonly rows: number;
  private readonly cells: Uint8Array;

  constructor(scene: Phaser.Scene, textureKey: string, columns = 64, rows = 64) {
    const source = scene.textures
      .get(textureKey)
      .getSourceImage() as CanvasImageSource & { width: number; height: number };

    this.columns = Math.max(1, Math.min(columns, source.width));
    this.rows = Math.max(1, Math.min(rows, source.height));

    const canvas = document.createElement('canvas');
    canvas.width = this.columns;
    canvas.height = this.rows;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('HitMask: 2D context is unavailable.');
    }

    context.imageSmoothingEnabled = true;
    context.drawImage(source, 0, 0, this.columns, this.rows);
    const pixels = context.getImageData(0, 0, this.columns, this.rows).data;

    this.cells = new Uint8Array(this.columns * this.rows);
    for (let i = 0; i < this.cells.length; i += 1) {
      this.cells[i] = pixels[i * 4 + 3] > ALPHA_THRESHOLD ? 1 : 0;
    }
  }

  /** Есть ли в ячейке видимые пиксели. */
  isOpaque(column: number, row: number): boolean {
    if (column < 0 || row < 0 || column >= this.columns || row >= this.rows) {
      return false;
    }
    return this.cells[row * this.columns + column] === 1;
  }
}
