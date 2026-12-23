import {
  FIRE_PRICE,
  FIRE_SHOTS,
  SHIELD_HITS,
  SHIELD_PRICE,
  SPEED_BOOST_LEVELS,
  SPEED_BOOST_PRICE,
} from './constants';

/** Ключ localStorage с прогрессом игрока. */
const STORAGE_KEY = 'dragons.progress';

/** Старый ключ: в нём хранился только уровень (оставлен для миграции). */
const LEGACY_LEVEL_KEY = 'dragons.progress.level';

/** Прогресс, который сохраняется между сессиями. */
export interface ProgressState {
  /** Достигнутый уровень. */
  level: number;
  /** Заработанные и ещё не потраченные монеты. */
  coins: number;
  /** Сколько раундов ещё действует купленное в магазине ускорение. */
  speedBoostLevelsLeft: number;
  /** Сколько попаданий ещё выдержит купленный щит. */
  shieldHitsLeft: number;
  /** Сколько купленных снарядов огня осталось. */
  fireShotsLeft: number;
  /** Просмотрена ли вступительная сцена. */
  introSeen: boolean;
}

const DEFAULT_PROGRESS: ProgressState = {
  level: 1,
  coins: 0,
  speedBoostLevelsLeft: 0,
  shieldHitsLeft: 0,
  fireShotsLeft: 0,
  introSeen: false,
};

/** Приводит значение из хранилища к целому числу не меньше min. */
function toCount(value: unknown, min: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return min;
  }
  return Math.max(min, Math.floor(parsed));
}

/**
 * Читает прогресс. Если данных нет или они повреждены — возвращает значения
 * по умолчанию. Старый ключ с одним уровнем поддерживается для миграции.
 */
export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const data: unknown = JSON.parse(raw);
      if (typeof data === 'object' && data !== null) {
        const record = data as Record<string, unknown>;
        return {
          level: toCount(record.level, 1),
          coins: toCount(record.coins, 0),
          speedBoostLevelsLeft: toCount(record.speedBoostLevelsLeft, 0),
          shieldHitsLeft: toCount(record.shieldHitsLeft, 0),
          fireShotsLeft: toCount(record.fireShotsLeft, 0),
          introSeen: record.introSeen === true,
        };
      }
    }
    const legacyLevel = localStorage.getItem(LEGACY_LEVEL_KEY);
    if (legacyLevel !== null) {
      return { ...DEFAULT_PROGRESS, level: toCount(legacyLevel, 1) };
    }
  } catch {
    // Хранилище недоступно или JSON битый — начинаем с чистого прогресса.
  }
  return { ...DEFAULT_PROGRESS };
}

/**
 * Есть ли осмысленный сохранённый прогресс. Нужно меню, чтобы отличить самый
 * первый запуск (одна кнопка «Начать полёт») от последующих (кнопки
 * «Начать заново» и «Продолжить полёт»).
 *
 * Просто наличие ключа в localStorage не подходит: игровая сцена сохраняет
 * состояние сразу при старте уровня, поэтому после первого захода в игру
 * в хранилище уже лежит уровень 1 с нулём монет. Считаем прогрессом только
 * пройденный уровень, накопленные монеты или купленное ускорение.
 */
export function hasProgress(): boolean {
  const progress = loadProgress();
  return (
    progress.level > 1 ||
    progress.coins > 0 ||
    progress.speedBoostLevelsLeft > 0 ||
    progress.shieldHitsLeft > 0 ||
    progress.fireShotsLeft > 0
  );
}

/**
 * Сбрасывает сохранённый прогресс. После вызова `hasProgress()` вернёт false,
 * а `loadProgress()` — значения по умолчанию.
 */
export function resetProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_LEVEL_KEY);
  } catch {
    // Хранилище недоступно — сбрасывать нечего.
  }
}

/** Сохраняет прогресс. При недоступном хранилище молча пропускает запись. */
export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level: toCount(state.level, 1),
        coins: toCount(state.coins, 0),
        speedBoostLevelsLeft: toCount(state.speedBoostLevelsLeft, 0),
        shieldHitsLeft: toCount(state.shieldHitsLeft, 0),
        fireShotsLeft: toCount(state.fireShotsLeft, 0),
        introSeen: state.introSeen === true,
      }),
    );
  } catch {
    // Приватный режим или запрет cookies: игра продолжит работать без сохранения.
  }
}

/**
 * Списывает монеты и применяет покупку к сохранённому прогрессу.
 * Используется покупками из меню, где нет игровой сцены.
 */
function purchase(price: number, apply: (progress: ProgressState) => void): boolean {
  const progress = loadProgress();
  if (progress.coins < price) {
    return false;
  }
  progress.coins -= price;
  apply(progress);
  saveProgress(progress);
  return true;
}

/** Покупка «Ускорение 1,5x» из меню. Возвращает false, если монет не хватает. */
export function purchaseSpeedBoost(): boolean {
  return purchase(SPEED_BOOST_PRICE, (progress) => {
    progress.speedBoostLevelsLeft += SPEED_BOOST_LEVELS;
  });
}

/** Покупка щита из меню. Возвращает false, если монет не хватает. */
export function purchaseShield(): boolean {
  return purchase(SHIELD_PRICE, (progress) => {
    progress.shieldHitsLeft += SHIELD_HITS;
  });
}

/** Покупка огня из меню. Возвращает false, если монет не хватает. */
export function purchaseFire(): boolean {
  return purchase(FIRE_PRICE, (progress) => {
    progress.fireShotsLeft += FIRE_SHOTS;
  });
}

/** Помечает вступительную сцену просмотренной, чтобы не показывать её снова. */
export function markIntroSeen(): void {
  const progress = loadProgress();
  progress.introSeen = true;
  saveProgress(progress);
}
