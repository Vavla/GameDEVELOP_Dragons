import Phaser from 'phaser';
import { HINT_WRAP_WIDTH, HUD_ICON_GAP, HUD_ICON_SIZE, ROUND_DURATION } from './constants';

/**
 * HUD: подсказка внизу экрана, уровень, жизни, монеты, таймер до финиша
 * и индикатор фазы. Сцена только вызывает методы обновления.
 */
export class Hud {
  private readonly levelText: Phaser.GameObjects.Text;
  private readonly livesIcon: Phaser.GameObjects.Image;
  private readonly coinsIcon: Phaser.GameObjects.Image;
  private readonly livesText: Phaser.GameObjects.Text;
  private readonly coinsText: Phaser.GameObjects.Text;
  private readonly timerText: Phaser.GameObjects.Text;
  private readonly phaseText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    const { width, height } = scene.scale;

    scene.add
      .text(
        width / 2,
        height - 20,
        'Стрелки - твоя уздечка. Двигай ими, чтобы не попасть в летящие навстречу припятствия, и получай монеты за каждый успешный полет',
        {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '17px',
          color: '#ffffff',
          align: 'center',
          // Перенос в несколько строк по центру, чтобы не задевать угловой HUD.
          wordWrap: { width: HINT_WRAP_WIDTH, useAdvancedWrap: true },
        },
      )
      .setOrigin(0.5, 1);

    this.levelText = scene.add.text(24, height - 100, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '20px',
      color: '#ffffff',
    });
    this.livesIcon = scene.add.image(24, height - 62, 'icon-lifes').setOrigin(0, 0.5);
    this.livesIcon.setScale(HUD_ICON_SIZE / this.livesIcon.height);
    this.livesText = scene.add
      .text(24 + HUD_ICON_SIZE + HUD_ICON_GAP, height - 62, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#f87171',
      })
      .setOrigin(0, 0.5);

    this.coinsIcon = scene.add.image(24, height - 34, 'icon-money').setOrigin(0, 0.5);
    this.coinsIcon.setScale(HUD_ICON_SIZE / this.coinsIcon.height);
    this.coinsText = scene.add
      .text(24 + HUD_ICON_SIZE + HUD_ICON_GAP, height - 34, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#facc15',
      })
      .setOrigin(0, 0.5);
    this.timerText = scene.add
      .text(width - 24, height - 44, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#93c5fd',
      })
      .setOrigin(1, 0);
    this.phaseText = scene.add
      .text(width - 24, height - 72, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#93c5fd',
      })
      .setOrigin(1, 0);
  }

  /** Полное обновление после старта уровня. */
  refresh(level: number, lives: number, coins: number, phase: number): void {
    this.levelText.setText(`Уровень: ${level}`);
    this.setLives(lives);
    this.setCoins(coins);
    this.phaseText.setText(`Фаза ${phase}`);
    this.timerText.setText('');
  }

  setLives(lives: number): void {
    this.livesText.setText(`${lives}`);
  }

  setCoins(coins: number): void {
    this.coinsText.setText(`${coins}`);
  }

  /** Ежекадровое обновление таймера и фазы. */
  updateTimer(elapsed: number, phase: number): void {
    this.timerText.setText(`До финиша: ${Math.max(0, ROUND_DURATION - Math.floor(elapsed))}`);
    this.phaseText.setText(`Фаза ${phase}`);
  }
}
