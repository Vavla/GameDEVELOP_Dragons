import Phaser from 'phaser';
import menuBackgroundUrl from './pictures/menu.png';
import dragonUrl from './pictures/dracon2.png';
import bad1Url from './pictures/bad_1.png';
import iconLifesUrl from './pictures/icons_lifes.png';
import iconMoneyUrl from './pictures/icons_money.png';
import { MENU_TITLE_Y, MENU_TITLE_BUTTON_GAP, MENU_BUTTON_GAP } from './constants';
import {
  hasProgress,
  loadProgress,
  purchaseFire,
  purchaseShield,
  purchaseSpeedBoost,
  resetProgress,
} from './progress';

/**
 * Стартовый экран игры «Драконьи погони».
 *
 * Фоновая картинка menu.png вписывается в экран целиком и не обрезается.
 * По центру расположены заголовок и кнопки. При самом первом запуске
 * (сохранения нет) есть одна кнопка «Начать полёт». Если прогресс уже
 * сохранён — кнопки «Начать заново» и «Продолжить полёт». Ниже всегда
 * «Заглянуть в Драконью лавку» (магазин) и «Выйти».
 */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  preload(): void {
    // Меню + то, что понадобится игровой сцене сразу при старте.
    if (!this.textures.exists('menu-bg')) this.load.image('menu-bg', menuBackgroundUrl);
    if (!this.textures.exists('dragon')) this.load.image('dragon', dragonUrl);
    if (!this.textures.exists('bad_1')) this.load.image('bad_1', bad1Url);
    if (!this.textures.exists('icon-lifes')) this.load.image('icon-lifes', iconLifesUrl);
    if (!this.textures.exists('icon-money')) this.load.image('icon-money', iconMoneyUrl);
  }

  create(): void {
    const { width, height } = this.scale;

    this.addFullBackground(width, height);

    const title = this.add
      .text(width / 2, MENU_TITLE_Y, 'Драконьи погони', {
        fontFamily: 'Georgia, serif',
        fontSize: '64px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setShadow(4, 4, '#2c3f58', 1, true);

    const buttons: Array<{ label: string; onClick: () => void }> = [];

    if (hasProgress()) {
      buttons.push({
        label: 'Начать заново',
        onClick: () => {
          resetProgress();
          this.scene.start('GameScene', { showTutorial: true });
        },
      });
      buttons.push({
        label: 'Продолжить полёт',
        onClick: () => this.scene.start('GameScene', { showTutorial: false }),
      });
    } else {
      buttons.push({
        label: 'Начать полёт',
        onClick: () => this.scene.start('GameScene', { showTutorial: true }),
      });
    }

    buttons.push({
      label: 'Заглянуть в Драконью лавку',
      onClick: () => {
        const progress = loadProgress();
        this.scene.start('ShopScene', {
          coins: progress.coins,
          level: progress.level,
          returnTo: 'MenuScene',
          onBuySpeedBoost: purchaseSpeedBoost,
          onBuyShield: purchaseShield,
          onBuyFire: purchaseFire,
        });
      },
    });
    buttons.push({ label: 'Выйти', onClick: () => this.exitGame(width, height) });

    // Первая кнопка всегда на фиксированном отступе от нижнего края заголовка.
    const firstButtonY = title.y + title.height / 2 + MENU_TITLE_BUTTON_GAP;
    buttons.forEach((button, index) => {
      this.createMenuButton(
        width / 2,
        firstButtonY + index * MENU_BUTTON_GAP,
        button.label,
        button.onClick,
      );
    });
  }

  /**
   * Картинка вписывается в экран целиком («contain»), поэтому видна на любом
   * экране без обрезки. Поля по краям заливаются сплошным цветом #2c3f58.
   */
  private addFullBackground(width: number, height: number): void {
    this.cameras.main.setBackgroundColor('#2c3f58');

    const background = this.add.image(width / 2, height / 2, 'menu-bg');
    background.setScale(Math.min(width / background.width, height / background.height));
  }

  private createMenuButton(x: number, y: number, label: string, onClick: () => void): void {
    const button = this.add
      .text(x, y, label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        color: '#ffffff',
        padding: { x: 24, y: 6 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    button.on('pointerover', () => button.setStyle({ color: '#facc15' }));
    button.on('pointerout', () => button.setStyle({ color: '#ffffff' }));
    button.on('pointerdown', onClick);
  }

  /**
   * Браузер закрывает вкладку только если она была открыта скриптом.
   * Если закрыть не удалось, показываем пользователю подсказку.
   */
  private exitGame(width: number, height: number): void {
    window.close();

    this.time.delayedCall(200, () => {
      this.add
        .text(width / 2, height - 60, 'Закройте вкладку вручную', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '20px',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setShadow(2, 2, '#0c4a6e', 1, true);
    });
  }
}
