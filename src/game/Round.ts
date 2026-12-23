import { FINISH_Y, ROUND_DURATION, START_LIVES } from './constants';

/** Событие раунда за кадр: показ полосы финиша или победа. */
export type RoundEvent = 'finishShown' | 'won' | null;

/**
 * Подсистема состояния раунда: жизни, монеты, время, момент появления финиша
 * и победы. Решения (что показать и какую скорость включить) принимает сцена.
 */
export class Round {
  private livesLeft = START_LIVES;
  private livesLost = 0;
  private coinCount = 0;
  /** Монеты, подобранные в текущем раунде; в кошелёк попадут только после победы. */
  private pendingCoins = 0;
  private secondsPassed = 0;
  private finished = false;
  private finishShown = false;
  /** Длительность текущего раунда (секунд); задаётся конфигом уровня. */
  private roundDuration = ROUND_DURATION;

  get lives(): number {
    return this.livesLeft;
  }

  /** Были ли потеряны жизни в текущем раунде (для награды за уровень). */
  get tookDamage(): boolean {
    return this.livesLost > 0;
  }

  /** Кошелёк: монеты за пройденные уровни (доступны для трат и сохраняются). */
  get coins(): number {
    return this.coinCount;
  }

  /** Кошелёк плюс подобранное в текущем раунде — для показа в HUD. */
  get totalCoins(): number {
    return this.coinCount + this.pendingCoins;
  }

  get elapsed(): number {
    return this.secondsPassed;
  }

  /** Длительность текущего раунда в секундах. */
  get duration(): number {
    return this.roundDuration;
  }

  /** Раунд окончен (победа или проигрыш) — кадры игры не выполняются. */
  get isFinished(): boolean {
    return this.finished;
  }

  /** Начинает новый раунд: жизни и время сбрасываются, кошелёк сохраняется. */
  start(duration = ROUND_DURATION): void {
    this.livesLeft = START_LIVES;
    this.livesLost = 0;
    this.secondsPassed = 0;
    this.finished = false;
    this.finishShown = false;
    this.roundDuration = duration;
    // Несобранные монеты прошлого захода не переносятся.
    this.pendingCoins = 0;
  }

  /** Начисляет монеты сразу в кошелёк (награда за пройденный уровень). */
  addCoins(count: number): void {
    this.coinCount += count;
  }

  /** Добавляет монеты, подобранные в полёте; в кошелёк попадут после победы. */
  addPendingCoins(count: number): void {
    this.pendingCoins += count;
  }

  /** Зачисляет подобранные за раунд монеты в кошелёк (после победы). */
  commitPendingCoins(): void {
    this.coinCount += this.pendingCoins;
    this.pendingCoins = 0;
  }

  /** Отбрасывает подобранные за раунд монеты (заход не пройден). */
  discardPendingCoins(): void {
    this.pendingCoins = 0;
  }

  /** Списывает монеты за покупку. Возвращает false, если монет не хватает. */
  spendCoins(count: number): boolean {
    if (this.coinCount < count) {
      return false;
    }
    this.coinCount -= count;
    return true;
  }

  /**
   * Продвигает время раунда и следит за финишем: сначала появляется полоса,
   * затем победа при её пересечении верхом дракона.
   */
  tick(seconds: number, playerTop: number): RoundEvent {
    if (this.finished) {
      return null;
    }
    this.secondsPassed += seconds;

    if (!this.finishShown && this.secondsPassed >= this.roundDuration) {
      this.finishShown = true;
    }
    if (this.finishShown && playerTop <= FINISH_Y) {
      this.finished = true;
      return 'won';
    }
    return this.finishShown ? 'finishShown' : null;
  }

  /**
   * Обрабатывает столкновение с препятствием. Возвращает true при проигрыше.
   * Урон может быть больше одного (например, злой дракон отнимает 3 жизни).
   */
  registerHit(damage = 1): boolean {
    const lost = Math.min(damage, this.livesLeft);
    this.livesLeft -= lost;
    this.livesLost += lost;
    if (this.livesLeft > 0) {
      return false;
    }
    this.finished = true;
    return true;
  }
}
