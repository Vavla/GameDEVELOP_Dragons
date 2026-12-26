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

/**
 * Пересекаются ли видимые ячейки двух масок в общей области экрана.
 * Сначала сравниваются прямоугольники, затем — только их общая область.
 * Подход не зависит от формы спрайта: подходит и кристаллу, и дракону.
 */
export function masksOverlap(
  a: Phaser.GameObjects.Image,
  aMask: HitMask,
  b: Phaser.GameObjects.Image,
  bMask: HitMask,
): boolean {
  const aLeft = a.x - a.displayWidth / 2;
  const aTop = a.y - a.displayHeight / 2;
  const bLeft = b.x - b.displayWidth / 2;
  const bTop = b.y - b.displayHeight / 2;

  const left = Math.max(aLeft, bLeft);
  const right = Math.min(aLeft + a.displayWidth, bLeft + b.displayWidth);
  const top = Math.max(aTop, bTop);
  const bottom = Math.min(aTop + a.displayHeight, bTop + b.displayHeight);
  if (left >= right || top >= bottom) {
    return false;
  }

  const startColumn = Math.max(
    0,
    Math.floor(((left - aLeft) / a.displayWidth) * aMask.columns),
  );
  const endColumn = Math.min(
    aMask.columns,
    Math.ceil(((right - aLeft) / a.displayWidth) * aMask.columns),
  );
  const startRow = Math.max(0, Math.floor(((top - aTop) / a.displayHeight) * aMask.rows));
  const endRow = Math.min(
    aMask.rows,
    Math.ceil(((bottom - aTop) / a.displayHeight) * aMask.rows),
  );

  for (let row = startRow; row < endRow; row += 1) {
    for (let column = startColumn; column < endColumn; column += 1) {
      if (!aMask.isOpaque(column, row)) {
        continue;
      }

      const screenX = aLeft + ((column + 0.5) / aMask.columns) * a.displayWidth;
      const screenY = aTop + ((row + 0.5) / aMask.rows) * a.displayHeight;
      const bColumn = Math.floor(((screenX - bLeft) / b.displayWidth) * bMask.columns);
      const bRow = Math.floor(((screenY - bTop) / b.displayHeight) * bMask.rows);
      if (bMask.isOpaque(bColumn, bRow)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Кэш масок текстур: одна маска на текстуру, строится при первом обращении.
 * Избавляет подсистемы поля от повторяющегося приватного `getMask`.
 */
export class MaskCache {
  private readonly masks = new Map<string, HitMask>();

  constructor(private readonly scene: Phaser.Scene) {}

  /** Возвращает маску текстуры, строя её при первом обращении. */
  get(textureKey: string): HitMask {
    let mask = this.masks.get(textureKey);
    if (!mask) {
      mask = new HitMask(this.scene, textureKey);
      this.masks.set(textureKey, mask);
    }
    return mask;
  }
}

/**
 * Первый объект из списка, чьи видимые пиксели пересекаются с target.
 * Общий путь проверки столкновений по маскам для препятствий и врагов.
 */
export function findOverlapping<T extends Phaser.GameObjects.Image>(
  targets: T[],
  masks: MaskCache,
  target: Phaser.GameObjects.Image,
): T | null {
  const targetMask = masks.get(target.texture.key);
  for (const item of targets) {
    const itemMask = masks.get(item.texture.key);
    if (masksOverlap(target, targetMask, item, itemMask)) {
      return item;
    }
  }
  return null;
}
