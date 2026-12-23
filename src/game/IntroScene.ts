import Phaser from 'phaser';
import menuBackgroundUrl from './pictures/menu.webp';
import { INTRO_LORE } from './constants';
import { loadProgress, markIntroSeen } from './progress';
import { attachLoadingBar } from './LoadingBar';

/**
 * Вступительная сцена: короткий рассказ о мире и правилах. Показывается только
 * при первом запуске (пока прогресс не отмечен как просмотренный), затем уступает
 * место меню. Оформление совпадает с остальными экранами игры.
 */
export class IntroScene extends Phaser.Scene {
  constructor() {
    super('IntroScene');
  }

  preload(): void {
    attachLoadingBar(this);
    if (!this.textures.exists('menu-bg')) this.load.image('menu-bg', menuBackgroundUrl);
  }

  create(): void {
    // Уже видел вступление — сразу в меню.
    if (loadProgress().introSeen) {
      this.scene.start('MenuScene');
      return;
    }

    const { width, height } = this.scale;
    this.addFullBackground(width, height);

    this.add
      .text(width / 2, 80, 'Драконьи погони', {
        fontFamily: 'Georgia, serif',
        fontSize: '56px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setShadow(4, 4, '#2c3f58', 1, true);

    this.add
      .text(width / 2, 300, INTRO_LORE, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#ffffff',
        align: 'center',
        lineSpacing: 8,
        wordWrap: { width: 640, useAdvancedWrap: true },
      })
      .setOrigin(0.5)
      .setShadow(2, 2, '#0c4a6e', 1, true);

    const button = this.add
      .text(width / 2, height - 80, 'В путь', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        color: '#ffffff',
        padding: { x: 28, y: 8 },
        backgroundColor: '#334155',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    button.on('pointerover', () => button.setStyle({ backgroundColor: '#475569' }));
    button.on('pointerout', () => button.setStyle({ backgroundColor: '#334155' }));
    button.on('pointerdown', () => {
      markIntroSeen();
      this.scene.start('MenuScene');
    });
  }

  /** Фон вписывается целиком («contain»), поля заливаются цветом #2c3f58. */
  private addFullBackground(width: number, height: number): void {
    this.cameras.main.setBackgroundColor('#2c3f58');

    const background = this.add.image(width / 2, height / 2, 'menu-bg');
    background.setScale(Math.min(width / background.width, height / background.height));
  }
}
