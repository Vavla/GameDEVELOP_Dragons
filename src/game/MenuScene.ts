import Phaser from 'phaser';
import menuBackgroundUrl from './pictures/menu.webp';
import { MENU_TITLE_Y, MENU_TITLE_BUTTON_GAP, MENU_BUTTON_GAP } from './constants';
import { isPortrait } from './layout';
import { attachLoadingBar } from './LoadingBar';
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
    // Меню грузит только свой фон; тяжёлые ассеты игры догружаются в GameScene.
    attachLoadingBar(this);
    if (!this.textures.exists('menu-bg')) this.load.image('menu-bg', menuBackgroundUrl);
  }

  create(): void {
    const { width, height } = this.scale;
    // На узком портретном поле уменьшаем заголовок и кнопки, чтобы всё влезло.
    const compact = width < 640;

    this.addFullBackground(width, height);

    const title = this.add
      .text(width / 2, MENU_TITLE_Y, 'Драконьи погони', {
        fontFamily: 'Georgia, serif',
        fontSize: compact ? '40px' : '64px',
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

    // В вертикальной раскладке блок кнопок центрируется по экрану: при трёх
    // кнопках средняя оказывается ровно посередине. В горизонтальной —
    // кнопки идут от заголовка, как раньше.
    const firstButtonY = isPortrait()
      ? height / 2 - ((buttons.length - 1) * MENU_BUTTON_GAP) / 2
      : title.y + title.height / 2 + MENU_TITLE_BUTTON_GAP;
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
    const compact = this.scale.width < 640;
    const button = this.add
      .text(x, y, label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: compact ? '22px' : '26px',
        color: '#ffffff',
        padding: { x: compact ? 16 : 24, y: 6 },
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
