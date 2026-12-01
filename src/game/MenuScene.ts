import Phaser from 'phaser';
import menuBackgroundUrl from './pictures/menu.png';
import dragonUrl from './pictures/dracon2.png';
import bad1Url from './pictures/bad_1.png';
import iconLifesUrl from './pictures/icons_lifes.png';
import iconMoneyUrl from './pictures/icons_money.png';
import { MENU_TITLE_Y, MENU_BUTTON_GAP } from './constants';

/**
 * Стартовый экран игры «Драконьи погони».
 *
 * Фоновая картинка menu.png вписывается в экран целиком и не обрезается.
 * По центру расположены заголовок и три кнопки: «Начать полёт» запускает
 * игровую сцену, «Заглянуть в Гнездо» открывает магазин, «Выйти» пытается
 * закрыть вкладку.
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

    this.add
      .text(width / 2, MENU_TITLE_Y, 'Драконьи погони', {
        fontFamily: 'Georgia, serif',
        fontSize: '64px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setShadow(4, 4, '#2c3f58', 1, true);

    const firstButtonY = height / 2;
    this.createMenuButton(width / 2, firstButtonY, 'Начать полёт', () => {
      this.scene.start('GameScene');
    });
    this.createMenuButton(width / 2, firstButtonY + MENU_BUTTON_GAP, 'Заглянуть в Гнездо', () => {
      this.scene.start('ShopScene', { coins: 0, returnTo: 'MenuScene' });
    });
    this.createMenuButton(width / 2, firstButtonY + MENU_BUTTON_GAP * 2, 'Выйти', () => {
      this.exitGame(width, height);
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
