import Phaser from 'phaser';
import { HitMask } from './HitMask';
import {
  ANGRY_DRAGON_AFTER_LEVEL,
  ANGRY_DRAGON_TEXTURE_KEY,
  BASE_OBSTACLES,
  FINISH_QUIET_SECONDS,
  MAX_OBSTACLES_PER_ROW,
  MAX_PLACEMENT_ATTEMPTS,
  MAX_ROW_OCCUPANCY,
  MIN_ROW_FREE_WIDTH,
  OBSTACLE_DIAMETER,
  OBSTACLE_MAX_X,
  OBSTACLE_MIN_X,
  OBSTACLE_SIZE,
  PHASE_2_MULTIPLIER,
  ROUND_DURATION,
  ROWS,
} from './constants';

export type ObstacleType = 'bad_1' | 'bad_2' | 'bad_3' | typeof ANGRY_DRAGON_TEXTURE_KEY;

const OBSTACLE_TYPES: ObstacleType[] = [
  'bad_1',
  'bad_2',
  'bad_3',
  ANGRY_DRAGON_TEXTURE_KEY,
];

/** Задание на генерацию одного ряда препятствий. */
interface RowSpec {
  y: number;
  count: number;
}

/**
 * Подсистема препятствий: создаёт текстуры, генерирует ряды уровня,
 * удаляет улетевшие препятствия и проверяет столкновение с игроком.
 * Игровая сцена только вызывает методы и реагирует на результат.
 */
export class ObstacleField {
  private readonly scene: Phaser.Scene;
  private readonly group: Phaser.Physics.Arcade.Group;
  private readonly masks = new Map<string, HitMask>();
  /** Y самого верхнего (ближайшего к спавну) уже созданного ряда. */
  private topRowY = 0;
  /** Дополнительные ряды второй фазы создаются один раз за уровень. */
  private phase2Spawned = false;
  /** Индекс последнего доступного типа препятствия на текущем уровне. */
  private maxTypeIndex = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
  }

  /** Генерирует препятствия уровня: минимум 1 в ряду, остаток распределяется случайно. */
  generateLevel(level: number, speed: number, extraObstacles = 0): void {
    this.maxTypeIndex = this.maxTypeIndexForLevel(level);
    const { width } = this.scene.scale;
    const capacity = ROWS * MAX_OBSTACLES_PER_ROW;
    const requested = BASE_OBSTACLES + (level - 1) + extraObstacles;
    const count = Math.min(requested, capacity);
    if (requested > capacity) {
      console.warn(`generateLevel: уровень ${level} ограничен ${capacity} препятствиями.`);
    }
    const specs = this.buildRowSpecs(count, width, speed);
    const dragonRows = this.pickDragonRows(specs.length, this.dragonCountForLevel(level));
    specs.forEach((spec, index) =>
      this.spawnRow(spec.y, spec.count, speed, dragonRows.has(index) ? 1 : 0),
    );
  }

  /** Какие обычные типы доступны: bad_2 со 2-го, bad_3 с 3-го. Дракон добавляется отдельно. */
  private maxTypeIndexForLevel(level: number): number {
    return Math.min(level - 1, 2);
  }

  /**
   * Сколько злых драконов на уровне: 1 на 6-м, дальше на одного больше
   * за каждый уровень. Драконы не выходят за число рядов и препятствий.
   */
  private dragonCountForLevel(level: number): number {
    if (level <= ANGRY_DRAGON_AFTER_LEVEL) return 0;
    if (!this.scene.textures.exists(ANGRY_DRAGON_TEXTURE_KEY)) return 0;
    return level - ANGRY_DRAGON_AFTER_LEVEL;
  }

  /**
   * Случайно выбирает ряды для драконов: не больше одного дракона в ряду,
   * чтобы вместе с обычными препятствиями в ряду оставалось не больше двух.
   */
  private pickDragonRows(rowCount: number, dragonCount: number): Set<number> {
    const chosen = new Set<number>();
    const limit = Math.min(dragonCount, rowCount);
    while (chosen.size < limit) {
      chosen.add(Phaser.Math.Between(0, rowCount - 1));
    }
    return chosen;
  }

  /**
   * Дополнительные препятствия второй фазы (итого ×PHASE_2_MULTIPLIER).
   * Создаются один раз за уровень и выше уже сгенерированных рядов,
   * чтобы приходить после них, а не перед ними.
   */
  spawnExtraRows(level: number, speed: number): void {
    if (this.phase2Spawned) return;

    const capacity = ROWS * MAX_OBSTACLES_PER_ROW;
    const count = Math.min(BASE_OBSTACLES + (level - 1), capacity);
    const extra = Math.min(
      Math.round(count * (PHASE_2_MULTIPLIER - 1)),
      capacity - count,
    );
    if (extra <= 0) return;

    this.phase2Spawned = true;
    const rowSpacing = this.rowSpacing(speed);
    // Запоминаем верхнюю границу до спавна: spawnRow обновляет topRowY.
    const startY = this.topRowY;
    for (let i = 0; i < extra; i += MAX_OBSTACLES_PER_ROW) {
      const rowCount = Math.min(MAX_OBSTACLES_PER_ROW, extra - i);
      const rowIndex = i / MAX_OBSTACLES_PER_ROW;
      this.spawnRow(startY - rowSpacing * (rowIndex + 1), rowCount, speed);
    }
  }

  /** Ускоряет уже летящие препятствия. */
  setSpeed(speed: number): void {
    this.group.getChildren().forEach((child) => {
      (child as Phaser.Physics.Arcade.Image).setVelocityY(speed);
    });
  }

  /** Удаляет препятствия, улетевшие за нижний край экрана. */
  update(): void {
    this.group.getChildren().forEach((child) => {
      const obstacle = child as Phaser.Physics.Arcade.Image;
      if (obstacle.y > this.scene.scale.height + OBSTACLE_SIZE) {
        obstacle.destroy();
      }
    });
  }

  /**
   * Проверяет столкновение по маскам видимых пикселей. Сначала сравниваются
   * прямоугольники, затем — только их общая область. Подход не зависит от
   * формы спрайта: подходит и кристаллу, и дракону, и любому другому врагу.
   */
  hitPlayer(player: Phaser.GameObjects.Image): Phaser.Physics.Arcade.Image | null {
    const playerMask = this.getMask(player.texture.key);
    for (const child of this.group.getChildren()) {
      const obstacle = child as Phaser.Physics.Arcade.Image;
      const obstacleMask = this.getMask(obstacle.texture.key);
      if (this.masksOverlap(player, playerMask, obstacle, obstacleMask)) {
        return obstacle;
      }
    }
    return null;
  }

  /** Возвращает маску текстуры, строя её при первом обращении. */
  private getMask(textureKey: string): HitMask {
    let mask = this.masks.get(textureKey);
    if (!mask) {
      mask = new HitMask(this.scene, textureKey);
      this.masks.set(textureKey, mask);
    }
    return mask;
  }

  /** Пересекаются ли видимые ячейки двух масок в общей области экрана. */
  private masksOverlap(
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

  /** Убирает конкретное препятствие (например, после столкновения). */
  remove(obstacle: Phaser.Physics.Arcade.Image): void {
    obstacle.destroy();
  }

  /** Полная очистка перед новым уровнем. */
  reset(): void {
    this.group.clear(true, true);
    this.topRowY = 0;
    this.phase2Spawned = false;
  }

  /** Ряды уровня: по 1 препятствию в каждом + остаток, распределённый случайно. */
  private buildRowSpecs(count: number, width: number, speed: number): RowSpec[] {
    const rowSpacing = this.rowSpacing(speed);
    const specs: RowSpec[] = [];
    for (let r = 0; r < ROWS; r++) {
      specs.push({ y: -rowSpacing * (r + 1) - OBSTACLE_SIZE * 2, count: 1 });
    }
    this.distributeRemaining(count - ROWS, specs, width);
    return specs;
  }

  /**
   * Расстояние между рядами. Считается от фактической скорости, чтобы поток
   * препятствий покрывал раунд и заканчивался до появления финиша.
   */
  private rowSpacing(speed: number): number {
    return (speed * (ROUND_DURATION - FINISH_QUIET_SECONDS)) / ROWS;
  }

  /** Раскидывает оставшиеся препятствия по рядам в пределах лимитов ширины ряда. */
  private distributeRemaining(remaining: number, specs: RowSpec[], width: number): void {
    let left = remaining;
    while (left > 0) {
      const candidates = specs
        .map((spec, index) => ({ spec, index }))
        .filter(
          ({ spec }) =>
            spec.count < MAX_OBSTACLES_PER_ROW &&
            (spec.count + 1) * OBSTACLE_DIAMETER <= MAX_ROW_OCCUPANCY * width,
        );
      if (candidates.length === 0) {
        console.warn(`distributeRemaining: не размещено ${left} препятствий (лимит ряда).`);
        return;
      }
      const chosen = candidates[Phaser.Math.Between(0, candidates.length - 1)];
      chosen.spec.count += 1;
      left -= 1;
    }
  }

  /**
   * Создаёт один ряд препятствий (общий путь для фазы 1 и фазы 2).
   * dragons — сколько позиций ряда занимает злой дракон (0 или 1).
   */
  private spawnRow(y: number, count: number, speed: number, dragons = 0): void {
    this.topRowY = Math.min(this.topRowY, y);
    const types = this.availableTypes();
    this.randomRowPositions(count).forEach((x, index) => {
      const type: ObstacleType =
        index < dragons
          ? ANGRY_DRAGON_TEXTURE_KEY
          : types.length > 0
            ? types[Phaser.Math.Between(0, types.length - 1)]
            : 'bad_1';
      const obstacle = this.group.create(x, y, type) as Phaser.Physics.Arcade.Image;
      // Вписываем кристалл в габарит OBSTACLE_DIAMETER, сохраняя пропорции картинки.
      obstacle.setScale(OBSTACLE_DIAMETER / Math.max(obstacle.width, obstacle.height));
      obstacle.setVelocityY(speed);
    });
  }

  /**
   * Типы, доступные на текущем уровне и уже загруженные в кеш.
   * На 1-м уровне — только bad_1, на 2-м — bad_1/bad_2, дальше — все обычные.
   * Злой дракон в этот пул не входит: его количество задаётся отдельно.
   */
  private availableTypes(): ObstacleType[] {
    return OBSTACLE_TYPES.slice(0, this.maxTypeIndex + 1).filter((type) =>
      this.scene.textures.exists(type),
    );
  }

  /**
   * Случайные X для ряда препятствий: без наложений (пересечения устраняются
   * смещением) и с гарантированным проходом шириной с дракона.
   */
  private randomRowPositions(count: number): number[] {
    const positions: number[] = [];
    let attempts = 0;
    while (positions.length < count && attempts < MAX_PLACEMENT_ATTEMPTS) {
      attempts += 1;
      const x = this.resolveOverlap(
        Phaser.Math.Between(OBSTACLE_MIN_X, OBSTACLE_MAX_X),
        positions,
      );
      if (x !== null) {
        positions.push(x);
      }
    }
    this.ensureFreeGap(positions);
    if (positions.length < count) {
      console.warn(`randomRowPositions: размещено ${positions.length} из ${count} препятствий ряда.`);
    }
    return positions;
  }

  /**
   * Смещает X, устраняя пересечения с уже размещёнными препятствиями ряда.
   * Возвращает null, если смещением в пределах ряда пересечения устранить нельзя.
   */
  private resolveOverlap(x: number, positions: number[]): number | null {
    if (!positions.some((p) => Math.abs(p - x) < OBSTACLE_DIAMETER)) {
      return x;
    }
    for (const p of positions) {
      if (Math.abs(p - x) >= OBSTACLE_DIAMETER) continue;
      for (const candidate of [p - OBSTACLE_DIAMETER, p + OBSTACLE_DIAMETER]) {
        const shifted = Phaser.Math.Clamp(candidate, OBSTACLE_MIN_X, OBSTACLE_MAX_X);
        if (!positions.some((q) => Math.abs(q - shifted) < OBSTACLE_DIAMETER)) {
          return shifted;
        }
      }
    }
    return null;
  }

  /** Свободные сегменты ряда: от краёв ряда и между препятствиями. */
  private getFreeSegments(positions: number[]): number[] {
    const segments: number[] = [];
    let prevEdge = OBSTACLE_MIN_X;
    for (const p of [...positions].sort((a, b) => a - b)) {
      segments.push(p - OBSTACLE_SIZE - prevEdge);
      prevEdge = p + OBSTACLE_SIZE;
    }
    segments.push(OBSTACLE_MAX_X - prevEdge);
    return segments;
  }

  private hasFreeGap(positions: number[]): boolean {
    return Math.max(...this.getFreeSegments(positions)) >= MIN_ROW_FREE_WIDTH;
  }

  /**
   * Гарантирует непрерывный пустой отрезок шириной MIN_ROW_FREE_WIDTH:
   * смещает препятствие у самого широкого сегмента, при неудаче перевыбирает позицию.
   */
  private ensureFreeGap(positions: number[]): void {
    if (positions.length === 0) return;
    let attempts = 0;
    while (!this.hasFreeGap(positions) && attempts < MAX_PLACEMENT_ATTEMPTS) {
      attempts += 1;
      const segments = this.getFreeSegments(positions);
      let widest = 0;
      for (let i = 1; i < segments.length; i += 1) {
        if (segments[i] > segments[widest]) widest = i;
      }
      const missing = MIN_ROW_FREE_WIDTH - segments[widest];
      const isRightmost = widest === segments.length - 1;
      const sorted = [...positions].sort((a, b) => a - b);
      // Препятствие, ограничивающее самый широкий сегмент.
      const offender = isRightmost ? sorted[sorted.length - 1] : sorted[widest];
      const direction = isRightmost ? -1 : 1;
      const index = positions.indexOf(offender);
      const others = positions.filter((_, i) => i !== index);
      const shifted = this.resolveOverlap(
        Phaser.Math.Clamp(offender + direction * missing, OBSTACLE_MIN_X, OBSTACLE_MAX_X),
        others,
      );
      if (shifted !== null) {
        positions[index] = shifted;
        continue;
      }
      const rerolled = this.resolveOverlap(
        Phaser.Math.Between(OBSTACLE_MIN_X, OBSTACLE_MAX_X),
        others,
      );
      if (rerolled !== null) {
        positions[index] = rerolled;
      }
    }
    if (!this.hasFreeGap(positions)) {
      console.warn('randomRowPositions: не удалось гарантировать проход шириной с дракона.');
    }
  }

}
