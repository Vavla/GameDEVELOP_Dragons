import Phaser from 'phaser';
import angryDragonUrl from './pictures/angry_dragon.webp';
import iconLevelUrl from './pictures/icons_level.webp';
import iconMenuUrl from './pictures/icons_menu.webp';
import iconLifesUrl from './pictures/icons_lifes.webp';
import iconMoneyUrl from './pictures/icons_money.webp';
import shieldUrl from './pictures/shield.webp';
import backgroundUrl from './pictures/fon1.webp';
import dragonUrl from './pictures/dracon2.webp';
import bad1Url from './pictures/bad_1.webp';
import bad2Url from './pictures/bad_2.webp';
import bad3Url from './pictures/bad_3.webp';
import coinUrl from './pictures/one_money.webp';
import fireUrl from './pictures/fire.webp';
import { BackgroundLayer } from './BackgroundLayer';
import { CoinField } from './CoinField';
import { EnemyField } from './EnemyField';
import { FireField } from './FireField';
import { Hud } from './Hud';
import { attachLoadingBar } from './LoadingBar';
import { ObstacleField } from './ObstacleField';
import { Phase, PHASE_2 } from './Phase';
import { Player } from './Player';
import { Round } from './Round';
import { Shield } from './Shield';
import { isPortrait } from './layout';
import { isTouchDevice, TouchControls } from './TouchControls';
import { JoystickControls } from './JoystickControls';
import { Tutorial } from './Tutorial';
import { getLevelConfig } from './levels';
import type { LevelConfig } from './levels';
import { loadProgress, saveProgress } from './progress';
import { track } from './analytics';
import {
  ANGRY_DRAGON_TEXTURE_KEY,
  COIN_PICKUPS_START_LEVEL,
  COIN_TEXTURE_KEY,
  COIN_VALUE,
  COINS_PER_LEVEL,
  COINS_PER_LEVEL_DAMAGED,
  DIFFICULTY_EXTRA_OBSTACLES,
  ENEMY_BREATH_DAMAGE,
  ENEMY_DRAGON_DAMAGE,
  FINISH_Y,
  FIRE_PRICE,
  FIRE_SHOTS,
  FIRE_TEXTURE_KEY,
  HIT_FREEZE_MS,
  LEVEL_DIFFICULTY_PATTERN,
  LEVEL_DIFFICULTY_START,
  LEVEL_HUBS,
  MESSAGE_DEPTH,
  MESSAGE_SHIELD_HEIGHT_FRACTION,
  SHIELD_HITS,
  SHIELD_PRICE,
  SHOP_UNLOCK_LEVEL,
  SPEED_BOOST_LEVELS,
  SPEED_BOOST_MULTIPLIER,
  SPEED_BOOST_PRICE,
  TUTORIAL_LEVEL,
} from './constants';
import type { LevelDifficulty } from './constants';

/** Радиус кнопки снятия с паузы на оверлее паузы (пикселей). */
const RESUME_BUTTON_RADIUS = 34;

/** Значок «продолжить полёт» на кнопке снятия с паузы. */
const RESUME_ICON = '▶';

/**
 * Игра «Драконьи погони».
 *
 * Дракон летит вверх, мир (фон и препятствия) движется навстречу. Игрок
 * стрелками уворачивается от кристаллов. Раунд длится 30 секунд,
 * после чего сверху появляется финиш. За прохождение уровня начисляются
 * золотые монеты викингов. Сообщения об успехе и провале выводятся на щите.
 *
 * Сцена только координирует подсистемы: BackgroundLayer рисует игровое поле,
 * ObstacleField управляет препятствиями, Round хранит состояние раунда,
 * Player двигает дракона, Hud показывает индикаторы, Phase — правила фаз.
 */
export class GameScene extends Phaser.Scene {
  private background!: BackgroundLayer;
  private obstacles!: ObstacleField;
  private coins!: CoinField;
  private enemies!: EnemyField;
  private fire!: FireField;
  private shield!: Shield;
  private round!: Round;
  private gamePhase!: Phase;
  private player!: Player;
  private hud!: Hud;
  /** Экранные кнопки движения и действий (только на тач-устройствах). */
  private touchControls?: TouchControls;
  /** Крутящийся джойстик движения внизу экрана (только на тач-устройствах). */
  private joystick?: JoystickControls;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private finishBand!: Phaser.GameObjects.Rectangle;
  private shieldImage!: Phaser.GameObjects.Image;
  private messageText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private continueButton!: Phaser.GameObjects.Text;
  private exitButton!: Phaser.GameObjects.Text;
  /** Кнопка повтора уровня на вертикальном экране (замена подсказки «Нажми Enter»). */
  private retryButton!: Phaser.GameObjects.Text;
  private pauseOverlay!: Phaser.GameObjects.Container;
  private hitText!: Phaser.GameObjects.Text;
  private level = 1;
  /** Параметры текущего уровня из таблицы. */
  private levelConfig!: LevelConfig;
  private isPaused = false;
  private tutorialActive = false;
  /** Нужно ли показать обучение при старте этого забега (решает меню). */
  private showTutorialOnStart = true;
  private isWaitingRetry = false;
  private isFrozen = false;
  /** Сколько раундов ещё действует купленное ускорение дракона. */
  private speedBoostLevelsLeft = 0;
  /** Сколько попаданий ещё выдержит купленный щит. */
  private shieldHitsLeft = 0;
  /** Сколько купленных снарядов огня осталось. */
  private fireShotsLeft = 0;
  /** Просмотрена ли вступительная сцена (переносится в сохранение). */
  private introSeen = false;
  /** Причина последнего попадания — для метрики провала уровня. */
  private lastHitCause: 'obstacle' | 'enemy' | 'breath' = 'obstacle';
  /** Момент старта обучения (для длительности в метрике). */
  private tutorialStartedAt = 0;
  /** Сколько раз текущий уровень уже запускался (для метрики повторов). */
  private attempt = 0;
  /** Уровень, к которому относится счётчик попыток. */
  private attemptLevel = 0;

  constructor() {
    super('GameScene');
  }

  init(data: { showTutorial?: boolean }): void {
    this.showTutorialOnStart = data.showTutorial ?? true;
  }

  preload(): void {
    attachLoadingBar(this);
    // Базовые ассеты старта игры. Монеты и огонь догружаются по уровням
    // (см. missingLevelTextures), чтобы не тянуть их в самом начале.
    if (!this.textures.exists('dragon')) this.load.image('dragon', dragonUrl);
    if (!this.textures.exists('bad_1')) this.load.image('bad_1', bad1Url);
    if (!this.textures.exists('icon-lifes')) this.load.image('icon-lifes', iconLifesUrl);
    if (!this.textures.exists('icon-money')) this.load.image('icon-money', iconMoneyUrl);
    if (!this.textures.exists('icon-level')) this.load.image('icon-level', iconLevelUrl);
    if (!this.textures.exists('icon-menu')) this.load.image('icon-menu', iconMenuUrl);
    if (!this.textures.exists('shield')) this.load.image('shield', shieldUrl);
    if (!this.textures.exists('background')) this.load.image('background', backgroundUrl);
  }

  create(): void {
    const progress = loadProgress();
    this.level = progress.level;
    this.speedBoostLevelsLeft = progress.speedBoostLevelsLeft;
    this.shieldHitsLeft = progress.shieldHitsLeft;
    this.fireShotsLeft = progress.fireShotsLeft;
    this.introSeen = progress.introSeen;
    this.cameras.main.setBackgroundColor('#1e3a8a');

    this.background = new BackgroundLayer(this);
    this.obstacles = new ObstacleField(this);
    this.coins = new CoinField(this);
    this.enemies = new EnemyField(this);
    this.fire = new FireField(this);
    this.shield = new Shield(this);
    this.round = new Round();
    this.round.addCoins(progress.coins);
    this.gamePhase = new Phase();
    this.registerKeys();
    if (isTouchDevice(this)) {
      this.touchControls = new TouchControls(this, {
        onFire: () => this.tryFire('button'),
        onShield: () => this.toggleShield(),
        onPause: () => this.togglePause(),
      });
    }
    this.player = new Player(this, this.wasd, this.cursors);
    // Джойстик внизу экрана по центру (тач-устройства, обе раскладки):
    // отклонение ручки двигает дракона со скоростью клавиатуры/WASD.
    if (isTouchDevice(this)) {
      this.joystick = new JoystickControls(this, () => this.isGameplayActive());
    }
    this.createFinishBand();
    this.hud = new Hud(this, {
      onMenuOpen: () => this.handleMenuOpen(),
      onMenuClose: () => this.handleMenuClose(),
      onExit: () => this.exitToMenu(),
      onShop: () => this.openShop(),
      onHubClose: () => this.finishHub(),
    });
    this.events.off(Phaser.Scenes.Events.RESUME, this.onSceneResume, this);
    this.events.on(Phaser.Scenes.Events.RESUME, this.onSceneResume, this);
    this.createMessageShield();
    this.createHitText();
    this.createPauseOverlay();

    this.startLevel();
  }

  update(_time: number, delta: number): void {
    if (
      this.isPaused ||
      this.isFrozen ||
      this.round.isFinished ||
      this.hud.isMenuOpen ||
      this.hud.isHubOpen ||
      this.tutorialActive
    ) {
      return;
    }

    const seconds = delta / 1000;
    // Отклонение джойстика двигает дракона непрерывно, как клавиатура.
    if (this.joystick) {
      this.player.moveByDirection(this.joystick.direction, seconds);
    }
    this.player.update(seconds);
    this.background.update(seconds);
    this.obstacles.update();
    this.coins.update();
    // Враги выходят напротив дракона игрока (рисуются поверх препятствий и игрока).
    this.enemies.update(this.round.elapsed, this.round.duration, this.player.image.x);
    // Вражеский огонь гаснет о препятствие, разрушая и его, и сам снаряд.
    this.enemies.removeBreathsWhere((breath) => this.obstacles.hitByProjectile(breath));

    this.fire.update();
    // Огонь бьёт и по врагам, и по препятствиям: снаряд исчезает при попадании.
    const enemiesBefore = this.enemies.count;
    const obstaclesBefore = this.obstacles.count;
    this.fire.hitTargets([this.enemies, this.obstacles]);
    const killedEnemies = enemiesBefore - this.enemies.count;
    if (killedEnemies > 0) {
      track('enemy_killed', { level: this.level, count: killedEnemies });
    }
    const destroyedObstacles = obstaclesBefore - this.obstacles.count;
    if (destroyedObstacles > 0) {
      track('obstacle_destroyed', { level: this.level, count: destroyedObstacles });
    }

    // Щит держится перед драконом; включается/выключается клавишей R (registerKeys).
    this.shield.follow(this.player.image.x, this.player.top);
    // Щит: коснувшиеся препятствия не наносят урон, враги — вдвое меньше.
    // Каждое принятое попадание тратит прочность щита.
    if (this.shield.isActive) {
      const blocked = this.obstacles.clearCovered((obstacle) => this.shield.covers(obstacle));
      if (blocked > 0) {
        this.consumeShieldHits(blocked);
      }
      const shieldedEnemy = this.enemies.takeCovered((enemy) => this.shield.covers(enemy));
      if (shieldedEnemy) {
        this.onEnemyHit(shieldedEnemy, ENEMY_DRAGON_DAMAGE / 2);
        this.consumeShieldHits(1);
      }
      // Дыхание врагов щит тоже сдерживает: снаряд гаснет, прочность тратится.
      const blockedBreath = this.enemies.clearCoveredBreath((breath) => this.shield.covers(breath));
      if (blockedBreath > 0) {
        this.consumeShieldHits(blockedBreath);
      }
    }

    const hit = this.obstacles.hitPlayer(this.player.image);
    if (hit) {
      this.onObstacleHit(hit);
    }

    const enemyHit = this.enemies.hitPlayer(this.player.image);
    if (enemyHit) {
      this.onEnemyHit(enemyHit);
    }

    // Вражеское дыхание: попадание сразу отнимает несколько жизней.
    if (this.enemies.breathHitPlayer(this.player.image)) {
      this.onBreathHit();
    }

    this.collectCoins();

    const event = this.round.tick(seconds, this.player.top);
    this.hud.updateTimer(this.round.elapsed, this.gamePhase.number, this.round.duration);

    if (event === 'won') {
      this.finishBand.setVisible(true);
      this.onFinish();
    } else if (event === 'finishShown') {
      this.finishBand.setVisible(true);
    }
  }

  /** Единственное место, где меняется состояние пользовательской паузы. */
  private setPaused(value: boolean): void {
    this.isPaused = value;
    this.pauseOverlay.setVisible(value);
    if (value) {
      this.physics.world.pause();
    } else {
      this.physics.world.resume();
    }
  }

  private togglePause(): void {
    if (this.round.isFinished || this.hud.isMenuOpen || this.tutorialActive) return;
    this.setPaused(!this.isPaused);
    track('pause', {
      level: this.level,
      elapsed_s: Math.round(this.round.elapsed),
      paused: this.isPaused,
    });
  }

  /**
   * Собирает монеты, пересечённые драконом. Они копятся в раунде и попадут
   * в кошелёк только после победы — за непройденный заход не сохраняются.
   */
  private collectCoins(): void {
    const collected = this.coins.collect(this.player.image);
    if (collected === 0) return;

    this.round.addPendingCoins(collected * COIN_VALUE);
    this.hud.setCoins(this.round.totalCoins);
    track('coin_collected', {
      level: this.level,
      count: collected,
      pending_total: this.round.totalCoins,
      wallet_total: this.round.coins,
    });
  }

  /** Выстрел «дыханием дракона» по кнопке Q — тратит один купленный снаряд. */
  private tryFire(input: 'key' | 'button' = 'key'): void {
    if (!this.isGameplayActive()) {
      track('shot_denied', { level: this.level, reason: 'inactive' });
      return;
    }
    // Пока поднят щит, дышать огнём нельзя.
    if (this.shield.isActive) {
      track('shot_denied', { level: this.level, reason: 'shield_active' });
      return;
    }
    if (this.fireShotsLeft <= 0) {
      track('shot_denied', { level: this.level, reason: 'no_shots' });
      return;
    }
    if (!this.fire.spawn(this.player.image.x, this.player.top)) return;

    this.fireShotsLeft -= 1;
    track('shot_fired', {
      level: this.level,
      x: Math.round(this.player.image.x),
      y: Math.round(this.player.top),
      shots_left: this.fireShotsLeft,
      input,
    });
    this.refreshInventory();
    this.persistProgress();
  }

  /** Включает/выключает щит по клавише R (только если щит ещё цел). */
  private toggleShield(): void {
    if (!this.isGameplayActive() || this.shieldHitsLeft <= 0) {
      return;
    }
    this.shield.toggle();
    track('shield_toggle', {
      level: this.level,
      active: this.shield.isActive,
      hits_left: this.shieldHitsLeft,
    });
  }

  /** Идёт ли активная игра (не пауза, не обучение, не конец раунда, меню закрыто). */
  private isGameplayActive(): boolean {
    return (
      !this.isPaused &&
      !this.isFrozen &&
      !this.round.isFinished &&
      !this.hud.isMenuOpen &&
      !this.hud.isHubOpen &&
      !this.tutorialActive
    );
  }

  /** Тратит прочность щита на принятые попадания; когда она кончилась — гасит щит. */
  private consumeShieldHits(hits: number): void {
    this.shieldHitsLeft = Math.max(0, this.shieldHitsLeft - hits);
    if (this.shieldHitsLeft === 0) {
      this.shield.deactivate();
      track('shield_broken', { level: this.level });
    }
    this.refreshInventory();
    this.persistProgress();
  }

  /** Обновляет список остатков снаряжения в HUD и видимость экранных кнопок. */
  private refreshInventory(): void {
    this.hud.setInventory(this.speedBoostLevelsLeft, this.shieldHitsLeft, this.fireShotsLeft);
    this.touchControls?.setInventory(this.shieldHitsLeft, this.fireShotsLeft);
  }

  /** Пишет уровень, монеты и остаток купленного улучшения в localStorage. */
  private persistProgress(): void {
    saveProgress({
      level: this.level,
      coins: this.round.coins,
      speedBoostLevelsLeft: this.speedBoostLevelsLeft,
      shieldHitsLeft: this.shieldHitsLeft,
      fireShotsLeft: this.fireShotsLeft,
      introSeen: this.introSeen,
    });
  }

  private startLevel(): void {
    const isRetry = this.isWaitingRetry;
    if (this.attemptLevel !== this.level) {
      this.attemptLevel = this.level;
      this.attempt = 0;
    }
    this.attempt += 1;
    if (isRetry) {
      track('level_retry', { level: this.level, attempt: this.attempt });
    }
    this.levelConfig = getLevelConfig(this.level);
    this.round.start(this.levelConfig.duration);
    this.gamePhase.reset();
    this.finishBand.setVisible(false);
    this.setPaused(false);
    this.isWaitingRetry = false;
    this.isFrozen = false;
    this.hideOverlays();

    this.obstacles.reset();
    this.coins.reset();
    this.enemies.reset();
    this.fire.reset();
    this.shield.reset();
    this.player.resetPosition();
    this.consumeSpeedBoostRound();
    this.gamePhase.beginLevel(this.level, this.round.coins, this.levelConfig.scrollSpeed);
    this.persistProgress();
    this.hud.refresh(this.level, this.round.lives, this.round.totalCoins, this.gamePhase.number);
    this.refreshInventory();

    // Подсказку об управлении показываем только в раунде обучения.
    if (this.level > TUTORIAL_LEVEL) {
      this.hud.hideHint();
    }

    const missing = this.missingLevelTextures();
    if (missing.length === 0) {
      this.beginLevel();
      return;
    }

    // Ассеты новых уровней (bad_2/bad_3, враг, монеты, огонь) грузятся именно
    // на переходе между уровнями. Ждём загрузку и только потом генерируем
    // препятствия, чтобы не получить битые текстуры; прогресс-бар здесь не
    // показываем — он остаётся только для первой загрузки игры.
    this.physics.world.pause();
    missing.forEach(([key, url]) => this.load.image(key, url));
    this.load.once(Phaser.Loader.Events.COMPLETE, () => this.beginLevel());
    this.load.start();
  }

  /** Генерирует препятствия и запускает уровень после загрузки его ассетов. */
  private beginLevel(): void {
    const difficulty = this.currentDifficulty();
    const speed = this.levelSpeed();
    this.obstacles.generateLevel(
      this.level,
      speed,
      DIFFICULTY_EXTRA_OBSTACLES[difficulty],
      this.levelConfig.duration,
    );
    if (this.gamePhase.number === PHASE_2) {
      this.obstacles.spawnExtraRows(this.level, speed);
    }
    this.coins.generate(this.level, speed, this.levelConfig.duration);
    this.enemies.generate(this.levelConfig.enemies, speed);

    track('level_start', {
      level: this.level,
      duration_s: this.levelConfig.duration,
      difficulty,
      phase: this.gamePhase.number,
      enemies: this.levelConfig.enemies.reduce((total, enemy) => total + enemy.count, 0),
      lives: this.round.lives,
      coin_pickups: this.level >= COIN_PICKUPS_START_LEVEL,
      boost_active: this.speedBoostLevelsLeft > 0,
      shield_hits: this.shieldHitsLeft,
      fire_shots: this.fireShotsLeft,
    });
    if (this.gamePhase.number === PHASE_2) {
      track('phase_change', { level: this.level, phase: PHASE_2, coins: this.round.coins });
    }

    this.tutorialActive = false;
    if (this.showTutorialOnStart && this.level === TUTORIAL_LEVEL) {
      // Обучение показываем один раз за забег: при повторе уровня не навязываем.
      this.showTutorialOnStart = false;
      this.startTutorial();
      return;
    }
    // Хаб уровня (памятка об уроне, врагах или снаряжении) замирает мир.
    const hub = LEVEL_HUBS[this.level];
    if (hub) {
      this.physics.world.pause();
      this.hud.showHub(hub.title, hub.text);
      track('hub_view', { level: this.level, hub_title: hub.title });
      return;
    }
    if (!this.isPaused && !this.hud.isMenuOpen) {
      this.physics.world.resume();
    }
  }

  /**
   * Чего не хватает текущему уровню: bad_2 — со 2-го, bad_3 — с 3-го,
   * дракон — когда нужен, монеты — с COIN_PICKUPS_START_LEVEL, огонь — с
   * открытия магазина (SHOP_UNLOCK_LEVEL).
   */
  private missingLevelTextures(): Array<[string, string]> {
    const required: Array<[string, string]> = [];
    if (this.level >= 2) required.push(['bad_2', bad2Url]);
    if (this.level >= 3) required.push(['bad_3', bad3Url]);
    if (this.level >= COIN_PICKUPS_START_LEVEL) required.push([COIN_TEXTURE_KEY, coinUrl]);
    if (this.level >= SHOP_UNLOCK_LEVEL) required.push([FIRE_TEXTURE_KEY, fireUrl]);
    const hasDragonEnemy = this.levelConfig.enemies.some(
      (enemy) => enemy.type === 'dragon-straight',
    );
    if (hasDragonEnemy) {
      required.push([ANGRY_DRAGON_TEXTURE_KEY, angryDragonUrl]);
    }
    return required.filter(([key]) => !this.textures.exists(key));
  }

  /** Сложность уровня: 1–3 обычные, дальше цикл простой/сложный/2 средних. */
  private currentDifficulty(): LevelDifficulty {
    if (this.level < LEVEL_DIFFICULTY_START) return 'easy';

    const index = (this.level - LEVEL_DIFFICULTY_START) % LEVEL_DIFFICULTY_PATTERN.length;
    return LEVEL_DIFFICULTY_PATTERN[index];
  }

  /** Скорость препятствий с учётом фазы; база задаётся конфигом уровня. */
  private levelSpeed(): number {
    return this.gamePhase.speed;
  }

  /** Первый уровень начинается с обучения: стрелки движения и правила. */
  private startTutorial(): void {
    this.tutorialActive = true;
    this.tutorialStartedAt = Date.now();
    this.physics.world.pause();
    track('tutorial_start', { level: this.level });
    new Tutorial(this, this.player.image, () => this.finishTutorial());
  }

  /** Обучение завершено — возвращаем управление и движение мира. */
  private finishTutorial(): void {
    this.tutorialActive = false;
    track('tutorial_complete', {
      level: this.level,
      duration_ms: this.tutorialStartedAt > 0 ? Date.now() - this.tutorialStartedAt : 0,
    });
    this.resumeWorldAfterOverlay();
  }

  /** Хаб закрыт — возвращаем движение мира. */
  private finishHub(): void {
    this.resumeWorldAfterOverlay();
  }

  /** Возобновляет движение мира после закрытия оверлея, если ничто не блокирует игру. */
  private resumeWorldAfterOverlay(): void {
    if (!this.round.isFinished && !this.isPaused && !this.isFrozen && !this.hud.isMenuOpen) {
      this.physics.world.resume();
    }
  }

  /** Скрывает щит с сообщением и кнопки (перед новым уровнем). */
  private hideOverlays(): void {
    this.shieldImage.setVisible(false);
    this.messageText.setVisible(false);
    this.hintText.setVisible(false);
    this.continueButton.setVisible(false);
    this.exitButton.setVisible(false);
    this.retryButton.setVisible(false);
  }

  /** Показывает щит с сообщением и (опционально) подсказкой. */
  private showMessage(message: string, hint = ''): void {
    this.shieldImage.setVisible(true);
    this.messageText.setText(message).setVisible(true);
    this.hintText.setText(hint).setVisible(true);
  }

  private onObstacleHit(obstacle: Phaser.Physics.Arcade.Image): void {
    this.obstacles.remove(obstacle);
    this.lastHitCause = 'obstacle';
    const lost = this.round.registerHit(1);
    this.hud.setLives(this.round.lives);
    track('obstacle_hit', {
      level: this.level,
      elapsed_s: Math.round(this.round.elapsed),
      lives_left: this.round.lives,
    });

    this.microPause();
    if (lost) {
      this.onRoundLost();
    }
  }

  /** Столкновение с летящим драконом: урон и общая реакция на попадание. */
  private onEnemyHit(enemy: Phaser.Physics.Arcade.Image, damage = ENEMY_DRAGON_DAMAGE): void {
    this.enemies.remove(enemy);
    this.lastHitCause = 'enemy';
    const lost = this.round.registerHit(damage);
    this.hud.setLives(this.round.lives);
    track('enemy_hit', {
      level: this.level,
      elapsed_s: Math.round(this.round.elapsed),
      damage,
      lives_left: this.round.lives,
      shielded: damage < ENEMY_DRAGON_DAMAGE,
    });

    this.microPause();
    if (lost) {
      this.onRoundLost();
    }
  }

  /** Попадание вражеского дыхания: крупный урон и общая реакция на удар. */
  private onBreathHit(): void {
    this.lastHitCause = 'breath';
    const lost = this.round.registerHit(ENEMY_BREATH_DAMAGE);
    this.hud.setLives(this.round.lives);
    track('breath_hit', {
      level: this.level,
      elapsed_s: Math.round(this.round.elapsed),
      damage: ENEMY_BREATH_DAMAGE,
      lives_left: this.round.lives,
    });

    this.microPause();
    if (lost) {
      this.onRoundLost();
    }
  }

  /**
   * Заход проигран: подобранные за раунд монеты отбрасываются — они не
   * зачисляются в кошелёк и не сохраняются.
   */
  private onRoundLost(): void {
    const pendingLost = this.round.totalCoins - this.round.coins;
    this.round.discardPendingCoins();
    this.hud.setCoins(this.round.totalCoins);
    this.isWaitingRetry = true;
    track('level_fail', {
      level: this.level,
      elapsed_s: Math.round(this.round.elapsed),
      cause: this.lastHitCause,
      phase: this.gamePhase.number,
      coins_collected_lost: pendingLost,
    });
    // На вертикальном экране показываем кнопку повтора, на десктопе — подсказку.
    if (isPortrait()) {
      this.showMessage('Попробовать\nснова?');
      this.retryButton.setVisible(true);
    } else {
      this.showMessage('Попробовать\nснова?', 'Нажми Enter');
    }
  }

  /** Микро-пауза после удара: мир замирает, крупно показывается «УДАР». */
  private microPause(): void {
    this.isFrozen = true;
    this.physics.world.pause();
    this.hitText.setVisible(true);
    this.time.delayedCall(HIT_FREEZE_MS, () => {
      this.isFrozen = false;
      this.hitText.setVisible(false);
      if (
        !this.isPaused &&
        !this.isWaitingRetry &&
        !this.round.isFinished &&
        !this.hud.isMenuOpen
      ) {
        this.physics.world.resume();
      }
    });
  }

  private onFinish(): void {
    // Уровень пройден — подобранные за раунд монеты зачисляются в кошелёк.
    const collected = this.round.totalCoins - this.round.coins;
    this.round.commitPendingCoins();
    const reward = this.round.tookDamage ? COINS_PER_LEVEL_DAMAGED : COINS_PER_LEVEL;
    this.round.addCoins(reward);
    this.hud.setCoins(this.round.totalCoins);
    this.physics.world.pause();

    track('level_complete', {
      level: this.level,
      elapsed_s: Math.round(this.round.elapsed),
      lives_left: this.round.lives,
      coins_collected: collected,
      coins_reward: reward,
      took_damage: this.round.tookDamage,
      phase: this.gamePhase.number,
      boost_active: this.speedBoostLevelsLeft > 0,
      shield_hits_left: this.shieldHitsLeft,
      fire_shots_left: this.fireShotsLeft,
    });

    this.showMessage('С победой!\nЛетим дальше', `+${reward} монет`);
    this.continueButton.setVisible(true);
    this.exitButton.setVisible(true);

    // Победа сразу засчитывает следующий уровень в сохранение, чтобы выход
    // в меню после победы не терял прогресс, даже если не нажать «Продолжить».
    this.level += 1;
    this.persistProgress();
  }

  /** Возврат в меню: уровень, монеты и купленное улучшение остаются в сохранении. */
  private exitToMenu(): void {
    track('level_quit', {
      level: this.level,
      from: this.round.isFinished ? 'win' : 'menu',
    });
    this.scene.start('MenuScene');
  }

  /**
   * Новый раунд: если ускорение ещё действует, тратим один его раунд
   * и обновляем множитель скорости дракона.
   */
  private consumeSpeedBoostRound(): void {
    if (this.speedBoostLevelsLeft > 0) {
      this.speedBoostLevelsLeft -= 1;
    }
    this.applySpeedBoost();
  }

  /** Применяет к дракону ускорение: дракон движется быстрее. */
  private applySpeedBoost(): void {
    this.player.setSpeedMultiplier(
      this.speedBoostLevelsLeft > 0 ? SPEED_BOOST_MULTIPLIER : 1,
    );
  }

  /**
   * Покупка «Ускорение» в «Драконьей лавке».
   * Возвращает false, если монет не хватает.
   */
  private buySpeedBoost(): boolean {
    return this.applyPurchase(SPEED_BOOST_PRICE, () => {
      this.speedBoostLevelsLeft = SPEED_BOOST_LEVELS;
      this.applySpeedBoost();
    });
  }

  /** Покупка щита: добавляет прочность. Возвращает false, если монет не хватает. */
  private buyShield(): boolean {
    return this.applyPurchase(SHIELD_PRICE, () => {
      this.shieldHitsLeft += SHIELD_HITS;
    });
  }

  /** Покупка огня: добавляет снаряды. Возвращает false, если монет не хватает. */
  private buyFire(): boolean {
    return this.applyPurchase(FIRE_PRICE, () => {
      this.fireShotsLeft += FIRE_SHOTS;
    });
  }

  /**
   * Общий путь покупки в «Драконьей лавке»: списывает монеты, применяет
   * улучшение и сохраняет состояние. Возвращает false, если монет не хватает.
   */
  private applyPurchase(price: number, apply: () => void): boolean {
    if (!this.round.spendCoins(price)) {
      return false;
    }
    apply();
    this.hud.setCoins(this.round.totalCoins);
    this.refreshInventory();
    this.persistProgress();
    return true;
  }

  /** Мини-меню открыто: игра замирает, пока игрок выбирает действие. */
  private handleMenuOpen(): void {
    if (!this.round.isFinished) {
      this.physics.world.pause();
    }
  }

  /** Мини-меню закрыто: возвращаем движение, если раунд ещё идёт. */
  private handleMenuClose(): void {
    if (!this.round.isFinished && !this.isPaused && !this.isFrozen && !this.tutorialActive) {
      this.physics.world.resume();
    }
  }

  /** Магазин запускается поверх замороженной игровой сцены. */
  private openShop(): void {
    this.scene.launch('ShopScene', {
      coins: this.round.coins,
      level: this.level,
      onBuySpeedBoost: () => this.buySpeedBoost(),
      onBuyShield: () => this.buyShield(),
      onBuyFire: () => this.buyFire(),
    });
    this.scene.pause();
  }

  /** После возврата из магазина закрываем мини-меню и продолжаем полёт. */
  private onSceneResume(): void {
    this.hud.closeMenu();
  }

  // --- Создание объектов -------------------------------------------------

  /** Зелёная полоса финиша: скрыта до истечения времени раунда. */
  private createFinishBand(): void {
    this.finishBand = this.add
      .rectangle(this.scale.width / 2, FINISH_Y, this.scale.width, 40, 0x22c55e)
      .setAlpha(0.5)
      .setVisible(false);
  }

  private createMessageShield(): void {
    const { width, height } = this.scale;
    // Относительный масштаб: щит и шрифты подстраиваются под ширину поля
    // (на узком портрете поле уже, поэтому текст не должен вылезать).
    const scale = width / 960;

    // Щит для сообщений об успехе и провале. В вертикали масштаб идёт от
    // ширины поля; в горизонтальной раскладке картинка берётся по высоте —
    // около MESSAGE_SHIELD_HEIGHT_FRACTION поля (иначе она выше экрана).
    // Оверлей сообщений рисуется поверх препятствий, врагов и монет.
    this.shieldImage = this.add
      .image(width / 2, height / 2 - 30, 'shield')
      .setDepth(MESSAGE_DEPTH)
      .setVisible(false);
    this.shieldImage.setScale(
      isPortrait()
        ? 1.2 * scale
        : (height * MESSAGE_SHIELD_HEIGHT_FRACTION) / this.shieldImage.height,
    );

    // Текст «будто высеченный на дереве»: тёмно-коричневый с светлой тенью снизу.
    this.messageText = this.add
      .text(width / 2, height / 2 - 30, '', {
        fontFamily: 'Georgia, serif',
        fontSize: `${Math.round(40 * scale)}px`,
        color: '#3d2b1a',
        align: 'center',
        wordWrap: { width: width * 0.8 },
      })
      .setOrigin(0.5)
      .setShadow(1, 1, '#9b6500', 0.9, true)
      .setDepth(MESSAGE_DEPTH)
      .setVisible(false);

    this.hintText = this.add
      .text(width / 2, height / 2 + 30, '', {
        fontFamily: 'Georgia, serif',
        fontSize: `${Math.round(30 * scale)}px`,
        color: '#3d2b1a',
        wordWrap: { width: width * 0.8 },
      })
      .setOrigin(0.5)
      .setShadow(1, 1, '#9b6500', 0.9, true)
      .setDepth(MESSAGE_DEPTH)
      .setVisible(false);

    this.continueButton = this.createButton(width / 2, height / 2 + 60, 'Продолжить', () =>
      this.startLevel(),
    ).setDepth(MESSAGE_DEPTH);
    this.exitButton = this.createButton(width / 2, height / 2 + 100, 'Выйти', () =>
      this.exitToMenu(),
    ).setDepth(MESSAGE_DEPTH);

    // На вертикальном экране вместо подсказки «Нажми Enter» показываем
    // кнопку повтора уровня (Enter на телефоне недоступен).
    this.retryButton = this.createButton(width / 2, height / 2 + 60, 'Попробовать снова', () =>
      this.startLevel(),
    ).setDepth(MESSAGE_DEPTH);
    this.retryButton.setVisible(false);
  }

  /** Крупная красная надпись «УДАР» на время микро-паузы. */
  private createHitText(): void {
    const { width, height } = this.scale;
    this.hitText = this.add
      .text(width / 2, height / 2, 'УДАР', {
        fontFamily: 'Georgia, serif',
        fontSize: `${Math.round(96 * (width / 960))}px`,
        fontStyle: 'bold',
        color: '#310080',
      })
      .setOrigin(0.5)
      .setDepth(7)
      .setVisible(false);
  }

  private createPauseOverlay(): void {
    const { width, height } = this.scale;
    const scale = width / 960;

    // Оверлей паузы: затемнение, заголовок и кнопка снятия с паузы.
    const dim = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5);
    const pauseTitle = this.add
      .text(width / 2, height / 2 - 20, 'Пауза', {
        fontFamily: 'Georgia, serif',
        fontSize: `${Math.round(48 * scale)}px`,
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    // Вместо подсказки «P — продолжить» — кнопка со значком: на телефоне
    // клавиатура недоступна, а мышью и пальцем нажимают именно по кнопке.
    const resumeButton = this.createResumeButton(width / 2, height / 2 + 60, () =>
      this.setPaused(false),
    );
    this.pauseOverlay = this.add
      .container(0, 0, [dim, pauseTitle, resumeButton])
      .setDepth(10)
      .setVisible(false);
  }

  /** Круглая кнопка снятия с паузы: тёмный круг с золотым значком «продолжить». */
  private createResumeButton(
    x: number,
    y: number,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const radius = RESUME_BUTTON_RADIUS;
    const circle = this.add
      .circle(0, 0, radius, 0x1e293b, 0.95)
      .setStrokeStyle(3, 0xfacc15);
    // Локальные координаты Shape: центр круга в (radius, radius).
    circle.setInteractive(
      new Phaser.Geom.Circle(radius, radius, radius),
      Phaser.Geom.Circle.Contains,
    );
    circle.on('pointerdown', onClick);

    const icon = this.add
      .text(0, 0, RESUME_ICON, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: `${Math.round(radius * 0.9)}px`,
        color: '#facc15',
      })
      .setOrigin(0.5);

    return this.add.container(x, y, [circle, icon]);
  }

  private createButton(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.Text {
    const scale = this.scale.width / 960;
    const button = this.add
      .text(x, y, label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: `${Math.round(25 * scale)}px`,
        color: '#3d2b1a',
        padding: { x: 16, y: 5 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);

    button.on('pointerover', () => button.setStyle({ color: '#facc15' }));
    button.on('pointerout', () => button.setStyle({ color: '#3d2b1a' }));
    button.on('pointerdown', onClick);

    return button;
  }

  private registerKeys(): void {
    if (!this.input.keyboard) {
      throw new Error('Keyboard input is unavailable.');
    }

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys('W,A,S,D') as Record<
      'W' | 'A' | 'S' | 'D',
      Phaser.Input.Keyboard.Key
    >;
    // Огонь (Q) и щит (R) работают во время активной игры. Автоповтор при
    // удержании клавиши игнорируем, чтобы выстрел/щит не срабатывали подряд.
    this.input.keyboard.on('keydown-Q', (event: KeyboardEvent) => {
      if (event.repeat) return;
      this.tryFire('key');
    });
    this.input.keyboard.on('keydown-R', (event: KeyboardEvent) => {
      if (event.repeat) return;
      this.toggleShield();
    });
    this.input.keyboard.on('keydown-ENTER', () => {
      if (!this.round.isFinished) return;
      this.startLevel();
    });

    this.input.keyboard.on('keydown-P', () => this.togglePause());
    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
  }
}
