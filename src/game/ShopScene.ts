import Phaser from 'phaser';

/**
 * Магазин «Гнездо». Пока это экран-заглушка: показывает монеты текущего
 * забега и возвращает в игру. Каталог усилений появится отдельным этапом.
 */
export class ShopScene extends Phaser.Scene {
  private coins = 0;
  /** Сцена, в которую нужно вернуться. Если не задана — возвращаемся в игру. */
  private returnTo: string | null = null;

  constructor() {
    super('ShopScene');
  }

  init(data: { coins?: number; returnTo?: string }): void {
    this.coins = data.coins ?? 0;
    this.returnTo = data.returnTo ?? null;
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0f172a');

    this.add
      .text(width / 2, height / 2 - 90, 'Гнездо', {
        fontFamily: 'Georgia, serif',
        fontSize: '56px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 - 20, `Монет: ${this.coins}`, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '24px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 + 30, 'Усиления появятся позже', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#93c5fd',
      })
      .setOrigin(0.5);

    const back = this.add
      .text(width / 2, height - 80, 'Назад', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        color: '#ffffff',
        padding: { x: 24, y: 6 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    back.on('pointerover', () => back.setStyle({ color: '#facc15' }));
    back.on('pointerout', () => back.setStyle({ color: '#ffffff' }));
    back.on('pointerdown', () => {
      if (this.returnTo) {
        this.scene.start(this.returnTo);
        return;
      }

      this.scene.stop();
      this.scene.resume('GameScene');
    });
  }
}
