import { PHASE_2_COINS, PHASE_2_MULTIPLIER, SCROLL_SPEED } from './constants';

/** Номер первой фазы. */
export const PHASE_1 = 1;

/** Номер второй фазы. */
export const PHASE_2 = 2;

/** Длина цикла уровней, в котором есть слоты второй фазы. */
const CYCLE_LENGTH = 5;

/** Номера раундов внутри пятёрки, где запланирована вторая фаза. */
const PHASE_2_SLOTS: readonly number[] = [3, 4];

/**
 * Подсистема фаз игры. Вторая фаза запланирована на 3-й и 4-й раунды каждой
 * пятёрки, но включается только при наличии PHASE_2_COINS монет. Если монет
 * не хватило, фаза откладывается и включается на первом следующем уровне,
 * где монет достаточно.
 */
export class Phase {
  private current = PHASE_1;
  /** Фаза 2 была назначена, но монет не хватило — ждём накопления. */
  private pending = false;
  /** Базовая скорость мира; задаётся конфигом уровня. */
  private baseSpeed = SCROLL_SPEED;

  /** Сбрасывает активную фазу к началу уровня. Отложенная фаза сохраняется. */
  reset(): void {
    this.current = PHASE_1;
  }

  /** Номер текущей фазы (для HUD). */
  get number(): number {
    return this.current;
  }

  /** Скорость мира, соответствующая текущей фазе. */
  get speed(): number {
    return this.current === PHASE_2 ? this.baseSpeed * PHASE_2_MULTIPLIER : this.baseSpeed;
  }

  /**
   * Определяет фазу на старте уровня. Возвращает true, если уровень идёт
   * во второй фазе.
   */
  beginLevel(level: number, coins: number, baseSpeed = SCROLL_SPEED): boolean {
    this.current = PHASE_1;
    this.baseSpeed = baseSpeed;
    const slot = ((level - 1) % CYCLE_LENGTH) + 1;
    if (PHASE_2_SLOTS.includes(slot)) {
      this.pending = true;
    }
    if (!this.pending || coins < PHASE_2_COINS) {
      return false;
    }
    this.pending = false;
    this.current = PHASE_2;
    return true;
  }
}
