import Phaser from 'phaser';
import angryDragonUrl from './pictures/angry_dragon.png';
import iconLevelUrl from './pictures/icons_level.png';
import iconMenuUrl from './pictures/icons_menu.png';
import shieldUrl from './pictures/shield.png';
import backgroundUrl from './pictures/fon1.png';
import bad2Url from './pictures/bad_2.png';
import bad3Url from './pictures/bad_3.png';
import { BackgroundLayer } from './BackgroundLayer';
import { Hud } from './Hud';
import { ObstacleField } from './ObstacleField';
import { Phase } from './Phase';
import { Player } from './Player';
import { Round } from './Round';
import { Tutorial } from './Tutorial';
import {
  ANGRY_DRAGON_AFTER_LEVEL,
  ANGRY_DRAGON_DAMAGE,
  ANGRY_DRAGON_HINT_MS,
  ANGRY_DRAGON_TEXTURE_KEY,
  COINS_PER_LEVEL,
  DIFFICULTY_EXTRA_OBSTACLES,
  DIFFICULTY_SPEED_MULTIPLIER,
  FINISH_Y,
  HIT_FREEZE_MS,
  LEVEL_DIFFICULTY_PATTERN,
  LEVEL_DIFFICULTY_START,
  SPEED_BOOST_LEVELS,
  SPEED_BOOST_MULTIPLIER,
  SPEED_BOOST_PRICE,
  TUTORIAL_LEVEL,
} from './constants';
import type { LevelDifficulty } from './constants';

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
  private round!: Round;
  private gamePhase!: Phase;
  private player!: Player;
  private hud!: Hud;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private finishBand!: Phaser.GameObjects.Rectangle;
  private shieldImage!: Phaser.GameObjects.Image;
  private messageText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private continueButton!: Phaser.GameObjects.Text;
  private exitButton!: Phaser.GameObjects.Text;
  private pauseOverlay!: Phaser.GameObjects.Container;
  private hitText!: Phaser.GameObjects.Text;
  private level = 1;
  private isPaused = false;
  private tutorialActive = false;
  private isWaitingRetry = false;
  private isFrozen = false;
  private angryDragonHintShown = false;
  /** Сколько раундов ещё действует купленное ускорение дракона. */
  private speedBoostLevelsLeft = 0;
  /** Ключи текстур, которые уже запрошены в фоне (чтобы не грузить дважды). */
  private readonly requestedTextures = new Set<string>();

  constructor() {
    super('GameScene');
  }

  preload(): void {
    // Ассеты, которые не грузит меню. Дракон и bad_1 уже загружены в MenuScene.
    if (!this.textures.exists('icon-level')) this.load.image('icon-level', iconLevelUrl);
    if (!this.textures.exists('icon-menu')) this.load.image('icon-menu', iconMenuUrl);
    if (!this.textures.exists('shield')) this.load.image('shield', shieldUrl);
    if (!this.textures.exists('background')) this.load.image('background', backgroundUrl);
  }

  create(): void {
    this.angryDragonHintShown = false;
    this.cameras.main.setBackgroundColor('#1e3a8a');

    this.background = new BackgroundLayer(this);
    this.obstacles = new ObstacleField(this);
    this.round = new Round();
    this.gamePhase = new Phase();
    this.registerKeys();
    this.player = new Player(this, this.wasd, this.cursors);
    this.createFinishBand();
    this.hud = new Hud(this, {
      onMenuOpen: () => this.handleMenuOpen(),
      onMenuClose: () => this.handleMenuClose(),
      onExit: () => this.exitToMenu(),
      onShop: () => this.openShop(),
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
      this.tutorialActive
    ) {
      return;
    }

    const seconds = delta / 1000;
    this.player.update(seconds);
    this.background.update(seconds);
    this.obstacles.update();

    const hit = this.obstacles.hitPlayer(this.player.image);
    if (hit) {
      this.onObstacleHit(hit);
    }

    const event = this.round.tick(seconds, this.player.top);
    this.updatePhase();
    this.hud.updateTimer(this.round.elapsed, this.gamePhase.number);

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
  }

  /** Синхронизирует фазу с монетами; вход в фазу 2 ускоряет препятствия и добавляет ряды. */
  private updatePhase(): void {
    if (!this.gamePhase.syncWithCoins(this.round.coins)) return;

    const speed = this.levelSpeed();
    this.obstacles.setSpeed(speed);
    this.obstacles.spawnExtraRows(this.level, speed);
  }

  private startLevel(): void {
    this.round.start();
    this.gamePhase.reset();
    this.finishBand.setVisible(false);
    this.setPaused(false);
    this.isWaitingRetry = false;
    this.isFrozen = false;
    this.hideOverlays();

    this.obstacles.reset();
    this.player.resetPosition();
    this.consumeSpeedBoostRound();
    this.hud.refresh(this.level, this.round.lives, this.round.coins, this.gamePhase.number);

    const missing = this.missingLevelTextures();
    if (missing.length === 0) {
      this.beginLevel();
      return;
    }

    // bad_2/bad_3 грузятся именно на переходе между уровнями. Ждём загрузку
    // и только потом генерируем препятствия, чтобы не получить битые текстуры.
    this.physics.world.pause();
    missing.forEach(([key, url]) => this.load.image(key, url));
    this.load.once(Phaser.Loader.Events.COMPLETE, () => this.beginLevel());
    this.load.start();
  }

  /** Генерирует препятствия и запускает уровень после загрузки его ассетов. */
  private beginLevel(): void {
    const difficulty = this.currentDifficulty();
    this.obstacles.generateLevel(
      this.level,
      this.levelSpeed(),
      DIFFICULTY_EXTRA_OBSTACLES[difficulty],
    );

    this.tutorialActive = false;
    if (this.level === TUTORIAL_LEVEL) {
      this.startTutorial();
      return;
    }
    if (!this.isPaused && !this.hud.isMenuOpen) {
      this.physics.world.resume();
    }
  }

  /** Чего не хватает текущему уровню: bad_2 — со 2-го, bad_3 — с 3-го, дракон — после 5-го. */
  private missingLevelTextures(): Array<[string, string]> {
    const required: Array<[string, string]> = [];
    if (this.level >= 2) required.push(['bad_2', bad2Url]);
    if (this.level >= 3) required.push(['bad_3', bad3Url]);
    if (this.level > ANGRY_DRAGON_AFTER_LEVEL) {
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

  /** Скорость препятствий с учётом фазы и сложности уровня. */
  private levelSpeed(): number {
    return this.gamePhase.speed * DIFFICULTY_SPEED_MULTIPLIER[this.currentDifficulty()];
  }

  /** Одноразовая подсказка после первого столкновения со злым драконом. */
  private showAngryDragonHint(): void {
    const hint = this.add
      .text(
        this.scale.width / 2,
        this.scale.height - 110,
        `Злой дракон отнимает сразу ${ANGRY_DRAGON_DAMAGE} жизни!`,
        {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '20px',
          color: '#fca5a5',
          align: 'center',
          wordWrap: { width: this.scale.width - 80 },
        },
      )
      .setOrigin(0.5)
      .setDepth(15)
      .setShadow(2, 2, '#000000', 0.8, true);

    this.tweens.add({
      targets: hint,
      alpha: 0,
      delay: ANGRY_DRAGON_HINT_MS,
      duration: 600,
      onComplete: () => hint.destroy(),
    });
  }

  /** Первый уровень начинается с обучения: стрелки движения и правила. */
  private startTutorial(): void {
    this.tutorialActive = true;
    this.physics.world.pause();
    new Tutorial(this, this.player.image, () => this.finishTutorial());
  }

  /** Обучение завершено — возвращаем управление и движение мира. */
  private finishTutorial(): void {
    this.tutorialActive = false;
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
  }

  /** Показывает щит с сообщением и (опционально) подсказкой. */
  private showMessage(message: string, hint = ''): void {
    this.shieldImage.setVisible(true);
    this.messageText.setText(message).setVisible(true);
    this.hintText.setText(hint).setVisible(true);
  }

  private onObstacleHit(obstacle: Phaser.Physics.Arcade.Image): void {
    const isAngryDragon = obstacle.texture.key === ANGRY_DRAGON_TEXTURE_KEY;

    this.obstacles.remove(obstacle);
    const lost = this.round.registerHit(isAngryDragon ? ANGRY_DRAGON_DAMAGE : 1);
    this.hud.setLives(this.round.lives);

    if (isAngryDragon && !this.angryDragonHintShown) {
      this.angryDragonHintShown = true;
      this.showAngryDragonHint();
    }

    this.microPause();
    if (lost) {
      this.isWaitingRetry = true;
      this.showMessage('Попробовать снова?', 'Нажми Enter');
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
    this.round.addCoins(COINS_PER_LEVEL);
    this.hud.setCoins(this.round.coins);
    this.physics.world.pause();

    this.showMessage('С победой, викинг!\nЛетим дальше');
    this.continueButton.setVisible(true);
    this.exitButton.setVisible(true);

    // После 5-го уровня заранее подгружаем «злого дракона», пока игрок
    // читает сообщение о победе. Загрузка фоновая и не блокирует сцену.
    if (this.level >= ANGRY_DRAGON_AFTER_LEVEL) {
      this.loadAngryDragon();
    }
  }

  /** Фоновая загрузка «злого дракона» после 5-го уровня. */
  private loadAngryDragon(): void {
    this.loadTextureInBackground(ANGRY_DRAGON_TEXTURE_KEY, angryDragonUrl);
  }

  /** Кладёт текстуру в общий кеш, не блокируя сцену. */
  private loadTextureInBackground(key: string, url: string): void {
    if (this.textures.exists(key) || this.requestedTextures.has(key)) return;

    this.requestedTextures.add(key);
    const image = new Image();
    image.onload = () => {
      if (!this.textures.exists(key)) {
        this.textures.addImage(key, image);
      }
    };
    image.onerror = () => {
      this.requestedTextures.delete(key);
      console.warn(`Не удалось загрузить текстуру «${key}».`);
    };
    image.src = url;
  }

  /** Возврат в меню с полным сбросом прогресса текущей сессии. */
  private exitToMenu(): void {
    this.level = 1;
    this.speedBoostLevelsLeft = 0;
    this.player.setSpeedMultiplier(1);
    this.round.resetCoins();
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

  /** Применяет к дракону множитель скорости, пока ускорение активно. */
  private applySpeedBoost(): void {
    this.player.setSpeedMultiplier(
      this.speedBoostLevelsLeft > 0 ? SPEED_BOOST_MULTIPLIER : 1,
    );
  }

  /**
   * Покупка «Ускорение 1,5x» в магазине «Гнездо».
   * Возвращает false, если монет не хватает.
   */
  private buySpeedBoost(): boolean {
    if (!this.round.spendCoins(SPEED_BOOST_PRICE)) {
      return false;
    }
    this.speedBoostLevelsLeft = SPEED_BOOST_LEVELS;
    this.applySpeedBoost();
    this.hud.setCoins(this.round.coins);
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
      onBuySpeedBoost: () => this.buySpeedBoost(),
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

    // Щит для сообщений об успехе и провале (увеличен в 2 раза).
    this.shieldImage = this.add
      .image(width / 2, height / 2 - 30, 'shield')
      .setScale(1.8)
      .setVisible(false);

    // Текст «будто высеченный на дереве»: тёмно-коричневый с светлой тенью снизу.
    this.messageText = this.add
      .text(width / 2, height / 2 - 30, '', {
        fontFamily: 'Georgia, serif',
        fontSize: '32px',
        color: '#3d2b1a',
        align: 'center',
      })
      .setOrigin(0.5)
      .setShadow(1, 1, '#9b6500', 0.9, true)
      .setVisible(false);

    this.hintText = this.add
      .text(width / 2, height / 2 + 30, '', {
        fontFamily: 'Georgia, serif',
        fontSize: '16px',
        color: '#3d2b1a',
      })
      .setOrigin(0.5)
      .setShadow(1, 1, '#9b6500', 0.9, true)
      .setVisible(false);

    this.continueButton = this.createButton(width / 2, height / 2 + 40, 'Продолжить', () => {
      this.level += 1;
      this.startLevel();
    });
    this.exitButton = this.createButton(width / 2, height / 2 + 100, 'Выйти', () =>
      this.exitToMenu(),
    );
  }

  /** Крупная красная надпись «УДАР» на время микро-паузы. */
  private createHitText(): void {
    const { width, height } = this.scale;
    this.hitText = this.add
      .text(width / 2, height / 2, 'УДАР', {
        fontFamily: 'Georgia, serif',
        fontSize: '96px',
        fontStyle: 'bold',
        color: '#ff0000',
      })
      .setOrigin(0.5)
      .setDepth(9)
      .setVisible(false);
  }

  private createPauseOverlay(): void {
    const { width, height } = this.scale;

    // Оверлей паузы: затемнение, заголовок и подсказка.
    const dim = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5);
    const pauseTitle = this.add
      .text(width / 2, height / 2 - 20, 'Пауза', {
        fontFamily: 'Georgia, serif',
        fontSize: '48px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    const pauseHint = this.add
      .text(width / 2, height / 2 + 40, 'P — продолжить', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    this.pauseOverlay = this.add
      .container(0, 0, [dim, pauseTitle, pauseHint])
      .setDepth(10)
      .setVisible(false);
  }

  private createButton(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.Text {
    const button = this.add
      .text(x, y, label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '25px',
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
    this.input.keyboard.on('keydown-ENTER', () => {
      if (!this.round.isFinished) return;
      if (this.continueButton.visible) {
        this.level += 1;
      }
      this.startLevel();
    });

    this.input.keyboard.on('keydown-P', () => this.togglePause());
    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
  }
}
