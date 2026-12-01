import Phaser from 'phaser';
import { SPEED_BOOST_LEVELS, SPEED_BOOST_PRICE } from './constants';

/** Данные, с которыми открывается магазин. */
interface ShopData {
  coins?: number;
  returnTo?: string;
  /** Покупка ускорения в текущем забеге. Возвращает false, если монет не хватает. */
  onBuySpeedBoost?: () => boolean;
}

/**
 * Магазин «Гнездо»: показывает монеты забега и усиление «Ускорение 1,5x».
 * Из игровой сцены магазин получает колбэк покупки, из меню — только витрину.
 */
export class ShopScene extends Phaser.Scene {
  private coins = 0;
  /** Сцена, в которую нужно вернуться. Если не задана — возвращаемся в игру. */
  private returnTo: string | null = null;
  private onBuySpeedBoost: (() => boolean) | null = null;

  private coinsText!: Phaser.GameObjects.Text;
  private buyButton!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super('ShopScene');
  }

  init(data: ShopData): void {
    this.coins = data.coins ?? 0;
    this.returnTo = data.returnTo ?? null;
    this.onBuySpeedBoost = data.onBuySpeedBoost ?? null;
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0f172a');

    this.add
      .text(width / 2, 70, 'Гнездо', {
        fontFamily: 'Georgia, serif',
        fontSize: '56px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);

    this.coinsText = this.add
      .text(width / 2, 130, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '24px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.createSpeedBoostCard(width / 2, 320);

    this.statusText = this.add
      .text(width / 2, 470, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        color: '#93c5fd',
      })
      .setOrigin(0.5);

    this.createBackButton(width / 2, height - 60);
    this.refresh();
  }

  /** Карточка товара «Ускорение 1,5x» с описанием, ценой и кнопкой покупки. */
  private createSpeedBoostCard(x: number, y: number): void {
    this.add
      .rectangle(x, y, 600, 240, 0x1e293b, 0.98)
      .setStrokeStyle(2, 0xfacc15);

    this.add
      .text(x, y - 70, 'Ускорение 1,5x', {
        fontFamily: 'Georgia, serif',
        fontSize: '32px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);

    this.add
      .text(
        x,
        y - 15,
        `Скорость дракона выше в 1,5 раза\nна ${SPEED_BOOST_LEVELS} раунда`,
        {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '20px',
          color: '#e2e8f0',
          align: 'center',
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5);

    this.add
      .text(x, y + 45, `Цена: ${SPEED_BOOST_PRICE} монет`, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        color: '#facc15',
      })
      .setOrigin(0.5);

    this.buyButton = this.add
      .text(x, y + 90, 'Купить', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '24px',
        color: '#ffffff',
        padding: { x: 24, y: 6 },
        backgroundColor: '#334155',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.buyButton.on('pointerover', () => {
      if (this.canBuy()) this.buyButton.setStyle({ backgroundColor: '#475569' });
    });
    this.buyButton.on('pointerout', () => {
      this.buyButton.setStyle({ backgroundColor: '#334155' });
    });
    this.buyButton.on('pointerdown', () => this.buySpeedBoost());
  }

  private canBuy(): boolean {
    return this.onBuySpeedBoost !== null && this.coins >= SPEED_BOOST_PRICE;
  }

  /** Списывает монеты через игровую сцену и обновляет витрину. */
  private buySpeedBoost(): void {
    if (!this.canBuy() || !this.onBuySpeedBoost) {
      this.showStatus('Недостаточно монет');
      return;
    }
    if (!this.onBuySpeedBoost()) {
      this.showStatus('Недостаточно монет');
      return;
    }
    this.coins -= SPEED_BOOST_PRICE;
    this.showStatus(`Куплено! Ускорение на ${SPEED_BOOST_LEVELS} раунда`);
    this.refresh();
  }

  private showStatus(message: string): void {
    this.statusText.setText(message);
    this.time.delayedCall(2500, () => {
      if (this.statusText.text === message) this.statusText.setText('');
    });
  }

  /** Обновляет счётчик монет и доступность кнопки покупки. */
  private refresh(): void {
    this.coinsText.setText(`Монет: ${this.coins}`);

    if (this.onBuySpeedBoost === null) {
      this.buyButton.setText('Доступно в полёте').setAlpha(0.5);
      return;
    }
    this.buyButton.setText('Купить').setAlpha(this.canBuy() ? 1 : 0.5);
  }

  private createBackButton(x: number, y: number): void {
    const back = this.add
      .text(x, y, 'Назад', {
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
