import { ROUND_DURATION, SCROLL_SPEED } from './constants';

/** Тип летящего врага. Пока один: дракон летит по прямой. */
export type EnemyType = 'dragon-straight';

/** Описание врагов на уровне. */
export interface EnemySpawn {
  type: EnemyType;
  /** Сколько врагов появляется за раунд. */
  count: number;
  /** Множитель скорости относительно препятствий уровня (1.25 — на 25% быстрее). */
  speedMultiplier: number;
  /** Доля раунда (0..1), после которой выходит враг (0.5 — вторая половина). */
  spawnAfter: number;
  /** Дышит огнём вниз (с 20 уровня). */
  breathes?: boolean;
}

/** Параметры одного уровня: длительность, скорость мира и враги. */
export interface LevelConfig {
  id: number;
  name: string;
  /** Длительность раунда в секундах. */
  duration: number;
  /** Базовая скорость мира (препятствий) на уровне. */
  scrollSpeed: number;
  /** Враги уровня. */
  enemies: EnemySpawn[];
}

/**
 * Враги-драконы уровня: count драконов выходят по одному, равномерно
 * распределённые от доли firstAt раунда до 0.9. Летят на 25% быстрее препятствий.
 * С 20 уровня драконы дышат огнём вниз (breathes = true).
 */
function dragonWave(
  count: number,
  firstAt: number,
  speedMultiplier = 1.25,
  breathes = false,
): EnemySpawn[] {
  const lastAt = 0.9;
  const step = count > 1 ? (lastAt - firstAt) / (count - 1) : 0;
  return Array.from({ length: count }, (_, index) => ({
    type: 'dragon-straight',
    count: 1,
    speedMultiplier,
    spawnAfter: firstAt + index * step,
    breathes,
  }));
}

/** Таблица 20 уровней кампании (см. docs/LEVELS_PLAN.md). */
export const LEVELS: readonly LevelConfig[] = [
  { id: 1, name: 'Тихая гавань', duration: 25, scrollSpeed: 220, enemies: [] },
  { id: 2, name: 'Вихревой перевал', duration: 27, scrollSpeed: 235, enemies: [] },
  { id: 3, name: 'Ледяной поток', duration: 29, scrollSpeed: 250, enemies: [] },
  { id: 4, name: 'Сердце бури', duration: 31, scrollSpeed: 265, enemies: [] },
  { id: 5, name: 'Первая тень', duration: 30, scrollSpeed: 260, enemies: dragonWave(1, 0.5) },
  { id: 6, name: 'Перекрёсток', duration: 31, scrollSpeed: 270, enemies: dragonWave(2, 0.35) },
  { id: 7, name: 'Гнездовье', duration: 32, scrollSpeed: 280, enemies: dragonWave(3, 0.3) },
  { id: 8, name: 'Зов крови', duration: 33, scrollSpeed: 285, enemies: dragonWave(3, 0.3) },
  { id: 9, name: 'Погоня втроём', duration: 34, scrollSpeed: 295, enemies: dragonWave(4, 0.3) },
  { id: 10, name: 'Первое пламя', duration: 32, scrollSpeed: 290, enemies: dragonWave(4, 0.3) },
  { id: 11, name: 'Огненный коридор', duration: 33, scrollSpeed: 300, enemies: dragonWave(5, 0.25) },
  { id: 12, name: 'Дыхание навстречу', duration: 34, scrollSpeed: 305, enemies: dragonWave(5, 0.25) },
  { id: 13, name: 'Пепельный шторм', duration: 35, scrollSpeed: 315, enemies: dragonWave(6, 0.25) },
  { id: 14, name: 'Пламя и лёд', duration: 36, scrollSpeed: 325, enemies: dragonWave(6, 0.25) },
  { id: 15, name: 'Всадники на горизонте', duration: 35, scrollSpeed: 320, enemies: dragonWave(6, 0.25) },
  { id: 16, name: 'Копейный дождь', duration: 36, scrollSpeed: 330, enemies: dragonWave(7, 0.2) },
  { id: 17, name: 'Прицельные копья', duration: 37, scrollSpeed: 340, enemies: dragonWave(7, 0.2) },
  { id: 18, name: 'Огненные всадники', duration: 38, scrollSpeed: 350, enemies: dragonWave(8, 0.2) },
  { id: 19, name: 'Небесная битва', duration: 40, scrollSpeed: 360, enemies: dragonWave(8, 0.2) },
  { id: 20, name: 'Гнездо', duration: 45, scrollSpeed: 370, enemies: dragonWave(9, 0.2, 1.25, true) },
];

/**
 * Параметры уровня. Для уровней 1–20 — из таблицы, для более высоких —
 * процедурный фолбэк на значения по умолчанию (бесконечный режим появится позже).
 */
export function getLevelConfig(level: number): LevelConfig {
  const config = LEVELS[level - 1];
  if (config) {
    return config;
  }
  return {
    id: level,
    name: `Уровень ${level}`,
    duration: ROUND_DURATION,
    scrollSpeed: SCROLL_SPEED,
    enemies: [],
  };
}
