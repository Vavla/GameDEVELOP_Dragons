import Phaser from 'phaser';
import {
  FIRE_PRICE,
  FIRE_SHOTS,
  SHIELD_HITS,
  SHIELD_PRICE,
  SHOP_UNLOCK_LEVEL,
  SPEED_BOOST_LEVELS,
  SPEED_BOOST_PRICE,
} from './constants';
import { track } from './analytics';

/** Данные, с которыми открывается магазин. */
interface ShopData {
  coins?: number;
  /** Текущий уровень: от него зависит доступность щита и огня. */
  level?: number;
  returnTo?: string;
  /** Колбэки покупки (из игры или из меню). Возвращают false, если монет не хватает. */
  onBuySpeedBoost?: () => boolean;
  onBuyShield?: () => boolean;
  onBuyFire?: () => boolean;
}

/** Идентификатор товара для метрик покупок. */
type ShopItemId = 'speed_boost' | 'shield' | 'fire';

/** Описание товара на витрине. */
interface ShopItem {
  id: ShopItemId;
  title: string;
  description: string;
  price: number;
  /** Уровень, с которого товар доступен (0 — доступен всегда). */
  unlockLevel: number;
  /** Колбэк покупки; null — товар нельзя купить (кнопка «Недоступно»). */
  onBuy: (() => boolean) | null;
}

/** Карточка слайдера: её контейнер и метод обновления состояния. */
interface ShopCard {
  container: Phaser.GameObjects.Container;
  refresh: (active: boolean) => void;
}

/** Цвета обычной и заблокированной карточки. */
const COLOR_TITLE = '#facc15';
const COLOR_DESC = '#e2e8f0';
const COLOR_PRICE = '#facc15';
const COLOR_BUTTON = '#ffffff';
const COLOR_BUTTON_BG = '#334155';
const COLOR_BUTTON_BG_HOVER = '#475569';
const COLOR_LOCKED = '#64748b';
const COLOR_LOCKED_BG = '#1e293b';

/** Размеры карточки и шаг между ними в горизонтальном слайдере (максимум). */
const CARD_WIDTH_MAX = 600;
const CARD_HEIGHT_MAX = 250;
/** Отступ между карточками в слайдере. */
const CARD_GAP = 40;
/** Прозрачность неактивной (подглядывающей) карточки. */
const CARD_INACTIVE_ALPHA = 0.5;
/** Длительность сдвига слайдера (мс). */
const SLIDE_DURATION_MS = 220;

/**
 * Магазин «Драконья лавка»: горизонтальный слайдер из трёх карточек — ускорение,
 * щит и огонь. Активная карточка в центре, соседние видны по краям (подсказка,
 * что дальше есть ещё). Щит и огонь закрыты до SHOP_UNLOCK_LEVEL. Покупки
 * приходят колбэками и из игры, и из меню.
 */
export class ShopScene extends Phaser.Scene {
  private coins = 0;
  private level = 1;
  /** Сцена, в которую нужно вернуться. Если не задана — возвращаемся в игру. */
  private returnTo: string | null = null;
  /** Источник открытия магазина — для метрик покупок. */
  private source: 'menu' | 'game' = 'game';
  private items: ShopItem[] = [];

  private coinsText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private slider!: Phaser.GameObjects.Container;
  private leftArrow!: Phaser.GameObjects.Text;
  private rightArrow!: Phaser.GameObjects.Text;
  private cards: ShopCard[] = [];
  /** Индекс карточки, стоящей сейчас в центре. */
  private activeIndex = 0;

  /** Геометрия слайдера, рассчитанная под текущее поле (create). */
  private cardWidth = CARD_WIDTH_MAX;
  private cardHeight = CARD_HEIGHT_MAX;
  private cardPitch = CARD_WIDTH_MAX + CARD_GAP;
  private sliderCenterX = 480;
  private sliderCenterY = 330;

  constructor() {
    super('ShopScene');
  }

  init(data: ShopData): void {
    this.coins = data.coins ?? 0;
    this.level = data.level ?? 1;
    this.returnTo = data.returnTo ?? null;
    // Из меню (returnTo задан) или из игры (сцена приостановлена, returnTo нет).
    this.source = this.returnTo ? 'menu' : 'game';

    this.items = [
      {
        id: 'speed_boost',
        title: 'Ускорение',
        description: `Свайп переносит дракона на линию поля\nв 1,5 раза быстрее на ${SPEED_BOOST_LEVELS} раунда`,
        price: SPEED_BOOST_PRICE,
        unlockLevel: 0,
        onBuy: data.onBuySpeedBoost ?? null,
      },
      {
        id: 'shield',
        title: 'Щит',
        description: `Щит перед драконом выдержит ${SHIELD_HITS} попаданий\n(клавиша R)`,
        price: SHIELD_PRICE,
        unlockLevel: SHOP_UNLOCK_LEVEL,
        onBuy: data.onBuyShield ?? null,
      },
      {
        id: 'fire',
        title: 'Огонь',
        description: `${FIRE_SHOTS} снарядов огня по клавише Q`,
        price: FIRE_PRICE,
        unlockLevel: SHOP_UNLOCK_LEVEL,
        onBuy: data.onBuyFire ?? null,
      },
    ];
  }

  create(): void {
    const { width, height } = this.scale;
    // Геометрия слайдера под текущее поле: на узком портрете карточка уже.
    this.cardWidth = Math.min(CARD_WIDTH_MAX, width - 40);
    this.cardHeight = Math.min(CARD_HEIGHT_MAX, Math.round(this.cardWidth * 0.42));
    this.cardPitch = this.cardWidth + CARD_GAP;
    this.sliderCenterX = width / 2;
    this.sliderCenterY = height * 0.46;

    const compact = width < 640;

    this.cameras.main.setBackgroundColor('#0f172a');
    this.activeIndex = 0;

    track('shop_open', { source: this.source, level: this.level, coins: this.coins });

    this.add
      .text(width / 2, compact ? 40 : 60, 'Драконья лавка', {
        fontFamily: 'Georgia, serif',
        fontSize: compact ? '34px' : '48px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);

    this.coinsText = this.add
      .text(width / 2, compact ? 78 : 108, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: compact ? '18px' : '22px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    // Слайдер: карточки стоят в ряд, сдвигом контейнера нужная встаёт в центр.
    this.slider = this.add.container(0, 0);
    this.cards = this.items.map((item, index) => {
      const card = this.createItemCard(index, item);
      this.slider.add(card.container);
      return card;
    });

    const arrowInset = compact ? 24 : 40;
    this.leftArrow = this.createArrow(arrowInset, this.sliderCenterY, '◀', () =>
      this.slideTo(this.activeIndex - 1),
    );
    this.rightArrow = this.createArrow(width - arrowInset, this.sliderCenterY, '▶', () =>
      this.slideTo(this.activeIndex + 1),
    );

    this.statusText = this.add
      .text(width / 2, this.sliderCenterY + this.cardHeight / 2 + 40, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: compact ? '16px' : '18px',
        color: '#93c5fd',
      })
      .setOrigin(0.5);

    this.createBackButton(width / 2, height - (compact ? 40 : 52));
    this.registerKeyNavigation();
    this.refreshAll();
  }

  /** Карточка товара: заголовок, описание, цена и кнопка покупки. */
  private createItemCard(index: number, item: ShopItem): ShopCard {
    const card = this.add
      .rectangle(0, 0, this.cardWidth, this.cardHeight, 0x1e293b, 0.98)
      .setStrokeStyle(2, 0xfacc15);
    // Клик по карточке (в том числе по её подглядывающему краю) ставит её в центр.
    card.setInteractive({ useHandCursor: true });
    card.on('pointerdown', () => this.slideTo(index));

    const titleText = this.add
      .text(0, -this.cardHeight * 0.28, item.title, {
        fontFamily: 'Georgia, serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: COLOR_TITLE,
      })
      .setOrigin(0.5);

    const descText = this.add
      .text(0, 0, item.description, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '15px',
        color: COLOR_DESC,
        align: 'center',
        lineSpacing: 4,
        wordWrap: { width: this.cardWidth - 40, useAdvancedWrap: true },
      })
      .setOrigin(0.5);

    const priceText = this.add
      .text(0, this.cardHeight * 0.22, `Цена: ${item.price} монет`, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        color: COLOR_PRICE,
      })
      .setOrigin(0.5);

    const button = this.add
      .text(0, this.cardHeight * 0.36, 'Купить', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        color: COLOR_BUTTON,
        padding: { x: 20, y: 6 },
        backgroundColor: COLOR_BUTTON_BG,
      })
      .setOrigin(0.5);

    const container = this.add.container(
      this.sliderCenterX + index * this.cardPitch,
      this.sliderCenterY,
      [card, titleText, descText, priceText, button],
    );

    const refresh = (active: boolean): void => {
      container.setAlpha(active ? 1 : CARD_INACTIVE_ALPHA);
      const unlocked = this.isUnlocked(item);
      // Купить можно, если уровень дорос, есть колбэк и хватает монет.
      const purchasable = unlocked && item.onBuy !== null && this.coins >= item.price;

      card.setStrokeStyle(2, unlocked && active ? 0xfacc15 : 0x475569);
      titleText.setColor(unlocked ? COLOR_TITLE : COLOR_LOCKED);
      descText.setColor(unlocked ? COLOR_DESC : COLOR_LOCKED);
      priceText.setColor(unlocked ? COLOR_PRICE : COLOR_LOCKED);

      if (!purchasable) {
        button.disableInteractive();
        button.setStyle({ color: COLOR_LOCKED, backgroundColor: COLOR_LOCKED_BG });
        button.setText('Недоступно');
        return;
      }

      button.setStyle({ color: COLOR_BUTTON, backgroundColor: COLOR_BUTTON_BG });
      button.setText('Купить');
      button.setAlpha(1);
      // Покупать можно только с активной карточки — у соседних кнопка «спит».
      if (active) {
        button.setInteractive({ useHandCursor: true });
      } else {
        button.disableInteractive();
      }
    };

    button.on('pointerover', () => {
      if (this.canBuy(item)) button.setStyle({ backgroundColor: COLOR_BUTTON_BG_HOVER });
    });
    button.on('pointerout', () => button.setStyle({ backgroundColor: COLOR_BUTTON_BG }));
    button.on('pointerdown', () => this.buy(item));

    return { container, refresh };
  }

  /** Стрелка навигации по слайдеру. */
  private createArrow(x: number, y: number, glyph: string, onClick: () => void): Phaser.GameObjects.Text {
    const arrow = this.add
      .text(x, y, glyph, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '44px',
        color: '#facc15',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    arrow.on('pointerover', () => arrow.setScale(1.15));
    arrow.on('pointerout', () => arrow.setScale(1));
    arrow.on('pointerdown', onClick);
    return arrow;
  }

  private registerKeyNavigation(): void {
    this.input.keyboard?.on('keydown-LEFT', () => this.slideTo(this.activeIndex - 1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.slideTo(this.activeIndex + 1));
  }

  /** Сдвигает слайдер так, чтобы карточка index встала в центр. */
  private slideTo(index: number): void {
    const clamped = Phaser.Math.Clamp(index, 0, this.items.length - 1);
    if (clamped === this.activeIndex) return;

    this.activeIndex = clamped;
    this.tweens.add({
      targets: this.slider,
      x: -clamped * this.cardPitch,
      duration: SLIDE_DURATION_MS,
      ease: 'Cubic.easeOut',
    });
    this.refreshAll();
  }

  /** Доступен ли товар на текущем уровне. */
  private isUnlocked(item: ShopItem): boolean {
    return this.level >= item.unlockLevel;
  }

  private canBuy(item: ShopItem): boolean {
    return this.isUnlocked(item) && item.onBuy !== null && this.coins >= item.price;
  }

  /** Списывает монеты через игровую сцену и обновляет витрину. */
  private buy(item: ShopItem): void {
    if (!this.canBuy(item) || !item.onBuy) {
      this.trackPurchaseFailed(item);
      this.showStatus('Недостаточно монет');
      return;
    }
    if (!item.onBuy()) {
      this.trackPurchaseFailed(item);
      this.showStatus('Недостаточно монет');
      return;
    }
    const coinsBefore = this.coins;
    this.coins -= item.price;
    track('shop_purchase', {
      source: this.source,
      item: item.id,
      price: item.price,
      coins_before: coinsBefore,
      coins_after: this.coins,
      level: this.level,
    });
    this.showStatus(`Куплено: ${item.title}`);
    this.refreshAll();
  }

  /** Фиксирует неудачную попытку покупки в метрике. */
  private trackPurchaseFailed(item: ShopItem): void {
    track('shop_purchase_failed', {
      source: this.source,
      item: item.id,
      price: item.price,
      coins: this.coins,
    });
  }

  private showStatus(message: string): void {
    this.statusText.setText(message);
    this.time.delayedCall(2500, () => {
      if (this.statusText.text === message) this.statusText.setText('');
    });
  }

  /** Обновляет счётчик монет, состояние карточек и стрелки. */
  private refreshAll(): void {
    this.coinsText.setText(`Монет: ${this.coins}`);
    this.cards.forEach((card, index) => card.refresh(index === this.activeIndex));
    this.leftArrow.setVisible(this.activeIndex > 0);
    this.rightArrow.setVisible(this.activeIndex < this.items.length - 1);
  }

  private createBackButton(x: number, y: number): void {
    const back = this.add
      .text(x, y, 'Назад', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '24px',
        color: '#ffffff',
        padding: { x: 24, y: 6 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    back.on('pointerover', () => back.setStyle({ color: '#facc15' }));
    back.on('pointerout', () => back.setStyle({ color: '#ffffff' }));
    back.on('pointerdown', () => {
      track('shop_close', { source: this.source, coins: this.coins });
      if (this.returnTo) {
        this.scene.start(this.returnTo);
        return;
      }

      this.scene.stop();
      this.scene.resume('GameScene');
    });
  }
}
