import Phaser from 'phaser';
import {
  HINT_WRAP_WIDTH,
  HUD_ICON_GAP,
  HUD_ICON_SIZE,
  HUD_ITEM_GAP,
  HUD_MARGIN,
  HUD_TOP_Y,
  RULES_TEXT,
} from './constants';
import { isPortrait } from './layout';
import { isTouchDevice } from './TouchControls';

/** Глубина отрисовки HUD: всегда поверх препятствий и фона. */
const HUD_DEPTH = 5;

/** Глубина оверлея правил: выше мини-меню. */
const RULES_DEPTH = 25;

/** Размеры и отступ всплывающего мини-меню. */
const MENU_POPUP_WIDTH = 260;
const MENU_POPUP_HEIGHT = 210;
const MENU_POPUP_GAP = 12;

/** Размеры панели с правилами. */
const RULES_PANEL_WIDTH = 640;
const RULES_PANEL_HEIGHT = 480;

/** Действия, которые HUD сообщает сцене. */
export interface HudCallbacks {
  onMenuOpen: () => void;
  onMenuClose: () => void;
  onExit: () => void;
  onShop: () => void;
  /** Обучающий хаб закрыт — сцена возвращает движение мира. */
  onHubClose: () => void;
}

/**
 * HUD: подсказка внизу экрана, строка в правом верхнем углу
 * (уровень, жизни, монеты, меню), мини-меню и таймер до финиша.
 * Сцена только вызывает методы обновления и передаёт колбэки.
 */
export class Hud {
  private readonly scene: Phaser.Scene;
  private readonly callbacks: HudCallbacks;
  private readonly levelIcon: Phaser.GameObjects.Image;
  private readonly levelText: Phaser.GameObjects.Text;
  private readonly livesIcon: Phaser.GameObjects.Image;
  private readonly livesText: Phaser.GameObjects.Text;
  private readonly coinsIcon: Phaser.GameObjects.Image;
  private readonly coinsText: Phaser.GameObjects.Text;
  private readonly menuIcon: Phaser.GameObjects.Image;
  private readonly menuPopup: Phaser.GameObjects.Container;
  private readonly overlay: Phaser.GameObjects.Container;
  private readonly overlayTitle: Phaser.GameObjects.Text;
  private readonly overlayBody: Phaser.GameObjects.Text;
  /** Чем открыт оверлей: вкладкой «Правила» из меню или хабом из игры. */
  private overlayMode: 'rules' | 'hub' | null = null;
  private readonly hintText: Phaser.GameObjects.Text;
  private readonly timerText: Phaser.GameObjects.Text;
  private readonly phaseText: Phaser.GameObjects.Text;
  private readonly inventoryText: Phaser.GameObjects.Text;
  /** Последний показанный список остатков — чтобы не переписывать текст каждый кадр. */
  private lastInventoryLabel = '';

  constructor(scene: Phaser.Scene, callbacks: HudCallbacks) {
    this.scene = scene;
    this.callbacks = callbacks;
    const { width, height } = scene.scale;
    // В вертикальном профиле и на тач-устройствах нижняя подсказка про клавиши
    // не нужна, а таймер, фаза и список снаряжения уезжают влево вверху — там
    // свободно от экранных кнопок.
    const isTouch = isTouchDevice(scene) || isPortrait();

    this.hintText = scene.add
      .text(
        width / 2,
        height - 20,
        'Свайп влево/вправо — на одну линию поля, WASD или стрелки — свободное движение, Q - дыхание огня, R - щит. Уклоняйся от летящих навстречу препятствий и получай монеты за каждый успешный полёт',
        {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '17px',
          color: '#ffffff',
          align: 'center',
          wordWrap: { width: HINT_WRAP_WIDTH, useAdvancedWrap: true },
        },
      )
      .setOrigin(0.5, 1)
      .setVisible(!isTouch);

    // Уровень: цифра по центру иконки.
    this.levelIcon = scene.add.image(0, HUD_TOP_Y, 'icon-level').setOrigin(1, 0.5);
    this.levelIcon.setScale(HUD_ICON_SIZE / this.levelIcon.height);
    this.levelText = scene.add
      .text(0, HUD_TOP_Y, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.livesIcon = scene.add.image(0, HUD_TOP_Y, 'icon-lifes').setOrigin(1, 0.5);
    this.livesIcon.setScale(HUD_ICON_SIZE / this.livesIcon.height);
    this.livesText = scene.add
      .text(0, HUD_TOP_Y, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#f87171',
      })
      .setOrigin(1, 0.5);

    this.coinsIcon = scene.add.image(0, HUD_TOP_Y, 'icon-money').setOrigin(1, 0.5);
    this.coinsIcon.setScale(HUD_ICON_SIZE / this.coinsIcon.height);
    this.coinsText = scene.add
      .text(0, HUD_TOP_Y, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#facc15',
      })
      .setOrigin(1, 0.5);

    // Иконка меню открывает мини-меню с выходом и магазином.
    this.menuIcon = scene.add.image(0, HUD_TOP_Y, 'icon-menu').setOrigin(1, 0.5);
    this.menuIcon.setScale(HUD_ICON_SIZE / this.menuIcon.height);
    this.menuIcon.setInteractive({ useHandCursor: true });
    this.menuIcon.on('pointerover', () => this.menuIcon.setAlpha(0.8));
    this.menuIcon.on('pointerout', () => this.menuIcon.setAlpha(1));
    this.menuIcon.on('pointerdown', () => this.toggleMenu());

    this.menuPopup = this.createMenuPopup(scene);
    const overlay = this.createOverlay(scene);
    this.overlay = overlay.container;
    this.overlayTitle = overlay.title;
    this.overlayBody = overlay.body;

    // На тач таймер и фаза встают столбиком влево вверху, список снаряжения —
    // под ними; на десктопе остаются в правом нижнем углу.
    const infoX = isTouch ? HUD_MARGIN : width - HUD_MARGIN;
    const infoY = isTouch ? HUD_TOP_Y : height - 44;
    const infoOrigin: [number, number] = isTouch ? [0, 0.5] : [1, 0];

    this.timerText = scene.add.text(infoX, infoY, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '20px',
      color: '#93c5fd',
    }).setOrigin(infoOrigin[0], infoOrigin[1]);

    this.phaseText = scene.add
      .text(infoX, isTouch ? HUD_TOP_Y + 26 : height - 72, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#93c5fd',
      })
      .setOrigin(infoOrigin[0], infoOrigin[1]);

    // Список остатков снаряжения: на десктопе растёт вверх от нижнего левого
    // края, на тач — столбиком под фазой.
    this.inventoryText = scene.add
      .text(HUD_MARGIN, isTouch ? HUD_TOP_Y + 52 : height - 44, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#fdba74',
        lineSpacing: 4,
      })
      .setOrigin(0, isTouch ? 0 : 1);

    this.applyDepth();
    this.layout();
  }

  /** HUD рисуется поверх препятствий, мини-меню — поверх HUD. */
  private applyDepth(): void {
    [
      this.hintText,
      this.levelIcon,
      this.levelText,
      this.livesIcon,
      this.livesText,
      this.coinsIcon,
      this.coinsText,
      this.menuIcon,
      this.timerText,
      this.phaseText,
      this.inventoryText,
    ].forEach((item) => item.setDepth(HUD_DEPTH));
  }

  /** Открыто ли мини-меню (сцена при этом не обновляет игру). */
  get isMenuOpen(): boolean {
    return this.menuPopup.visible;
  }

  /** Открыт ли обучающий хаб (мир замирает, пока игрок читает памятку). */
  get isHubOpen(): boolean {
    return this.overlayMode === 'hub';
  }

  /** Показывает обучающий хаб: заголовок и текст памятки. */
  showHub(title: string, text: string): void {
    this.showOverlay(title, text, 'hub');
  }

  openMenu(): void {
    if (this.menuPopup.visible) return;
    this.menuPopup.setVisible(true);
    this.callbacks.onMenuOpen();
  }

  closeMenu(): void {
    if (!this.menuPopup.visible) return;
    this.closeOverlay();
    this.menuPopup.setVisible(false);
    this.callbacks.onMenuClose();
  }

  /** Полное обновление после старта уровня. */
  refresh(level: number, lives: number, coins: number, phase: number): void {
    this.levelText.setText(`${level}`);
    this.livesText.setText(`${lives}`);
    this.coinsText.setText(`${coins}`);
    this.phaseText.setText(`Фаза ${phase}`);
    this.timerText.setText('');
    this.layout();
  }

  setLives(lives: number): void {
    this.livesText.setText(`${lives}`);
    this.layout();
  }

  setCoins(coins: number): void {
    this.coinsText.setText(`${coins}`);
    this.layout();
  }

  /** Скрывает нижнюю подсказку об управлении (после раунда обучения). */
  hideHint(): void {
    this.hintText.setVisible(false);
  }

  /**
   * Обновляет список купленного снаряжения и его остатка. Виды с нулевым
   * остатком не показываются; если не осталось ничего — список пуст.
   */
  setInventory(speedBoost: number, shield: number, fire: number): void {
    const lines: string[] = [];
    if (speedBoost > 0) lines.push(`Ускорение: ${speedBoost}`);
    if (shield > 0) lines.push(`Щит (R): ${shield}`);
    if (fire > 0) lines.push(`Огонь (Q): ${fire}`);

    const label = lines.join('\n');
    if (label === this.lastInventoryLabel) return;
    this.lastInventoryLabel = label;
    this.inventoryText.setText(label);
  }

  /** Ежекадровое обновление таймера и фазы. */
  updateTimer(elapsed: number, phase: number, duration: number): void {
    this.timerText.setText(`До финиша: ${Math.max(0, duration - Math.floor(elapsed))}`);
    this.phaseText.setText(`Фаза ${phase}`);
  }

  /**
   * Раскладывает строку HUD справа налево под текущую ширину чисел,
   * чтобы значения не наезжали друг на друга при росте количества.
   */
  private layout(): void {
    const right = this.scene.scale.width - HUD_MARGIN;
    const y = HUD_TOP_Y;

    this.menuIcon.setPosition(right, y);
    let cursor = right - this.menuIcon.displayWidth - HUD_ITEM_GAP;

    this.coinsText.setPosition(cursor, y);
    cursor -= this.coinsText.width + HUD_ICON_GAP;
    this.coinsIcon.setPosition(cursor, y);
    cursor -= this.coinsIcon.displayWidth + HUD_ITEM_GAP;

    this.livesText.setPosition(cursor, y);
    cursor -= this.livesText.width + HUD_ICON_GAP;
    this.livesIcon.setPosition(cursor, y);
    cursor -= this.livesIcon.displayWidth + HUD_ITEM_GAP;

    this.levelIcon.setPosition(cursor, y);
    this.levelText.setPosition(cursor - this.levelIcon.displayWidth / 2, y);
  }

  private toggleMenu(): void {
    if (this.menuPopup.visible) {
      this.closeMenu();
    } else {
      this.openMenu();
    }
  }

  /** Мини-меню: затемнение, панель, «Драконья лавка», «Правила» и «Выход». */
  private createMenuPopup(scene: Phaser.Scene): Phaser.GameObjects.Container {
    const { width, height } = scene.scale;
    // На узком поле меню не должно вылезать за левый край.
    const popupWidth = Math.min(MENU_POPUP_WIDTH, width - 2 * HUD_MARGIN);
    const centerX = width - HUD_MARGIN - popupWidth / 2;
    const centerY = HUD_TOP_Y + HUD_ICON_SIZE / 2 + MENU_POPUP_GAP + MENU_POPUP_HEIGHT / 2;

    const dim = scene.add
      .rectangle(width / 2, height / 2, width, height, 0x000000, 0.35)
      .setInteractive();
    dim.on('pointerdown', () => this.closeMenu());

    const panel = scene.add
      .rectangle(centerX, centerY, popupWidth, MENU_POPUP_HEIGHT, 0x1e293b, 0.98)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive();

    const title = scene.add
      .text(centerX, centerY - 80, 'Меню', {
        fontFamily: 'Georgia, serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);

    const shopButton = this.createPopupButton(
      scene,
      centerX,
      centerY - 30,
      'Драконья лавка',
      () => this.callbacks.onShop(),
      popupWidth,
    );
    const rulesButton = this.createPopupButton(
      scene,
      centerX,
      centerY + 18,
      'Правила',
      () => this.showOverlay('Правила', RULES_TEXT, 'rules'),
      popupWidth,
    );
    const exitButton = this.createPopupButton(
      scene,
      centerX,
      centerY + 66,
      'Выход',
      () => this.callbacks.onExit(),
      popupWidth,
    );

    return scene.add
      .container(0, 0, [dim, panel, title, shopButton, rulesButton, exitButton])
      .setDepth(20)
      .setVisible(false);
  }

  /**
   * Общий оверлей с заголовком, текстом и кнопкой «Закрыть». Используется и для
   * вкладки «Правила», и для обучающих хабов — без дублирования разметки.
   */
  private createOverlay(scene: Phaser.Scene): {
    container: Phaser.GameObjects.Container;
    title: Phaser.GameObjects.Text;
    body: Phaser.GameObjects.Text;
  } {
    const { width, height } = scene.scale;
    // Панель не должна вылезать за узкое поле; на портрете она уже и ниже.
    const panelWidth = Math.min(RULES_PANEL_WIDTH, width - 40);
    const panelHeight = Math.min(RULES_PANEL_HEIGHT, height - 80);
    const compact = panelWidth < RULES_PANEL_WIDTH;

    const dim = scene.add
      .rectangle(width / 2, height / 2, width, height, 0x000000, 0.55)
      .setInteractive();
    dim.on('pointerdown', () => this.closeOverlay());

    const panel = scene.add
      .rectangle(width / 2, height / 2, panelWidth, panelHeight, 0x1e293b, 0.98)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive();

    const title = scene.add
      .text(width / 2, height / 2 - panelHeight / 2 + 42, '', {
        fontFamily: 'Georgia, serif',
        fontSize: compact ? '24px' : '32px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);

    const body = scene.add
      .text(width / 2, height / 2, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: compact ? '15px' : '18px',
        color: '#ffffff',
        align: 'center',
        lineSpacing: compact ? 4 : 6,
        wordWrap: { width: panelWidth - 60, useAdvancedWrap: true },
      })
      .setOrigin(0.5);

    const closeButton = this.createPopupButton(
      scene,
      width / 2,
      height / 2 + panelHeight / 2 - 36,
      'Закрыть',
      () => this.closeOverlay(),
      panelWidth,
    );

    const container = scene.add
      .container(0, 0, [dim, panel, title, body, closeButton])
      .setDepth(RULES_DEPTH)
      .setVisible(false);

    return { container, title, body };
  }

  /** Открывает оверлей с заданным содержимым в выбранном режиме. */
  private showOverlay(title: string, text: string, mode: 'rules' | 'hub'): void {
    this.overlayTitle.setText(title);
    this.overlayBody.setText(text);
    this.overlayMode = mode;
    this.overlay.setVisible(true);
  }

  /** Закрывает оверлей; если это был хаб — сообщает сцене о завершении. */
  private closeOverlay(): void {
    if (!this.overlay.visible) return;
    const wasHub = this.overlayMode === 'hub';
    this.overlay.setVisible(false);
    this.overlayMode = null;
    if (wasHub) this.callbacks.onHubClose();
  }

  private createPopupButton(
    scene: Phaser.Scene,
    x: number,
    y: number,
    label: string,
    onClick: () => void,
    popupWidth = MENU_POPUP_WIDTH,
  ): Phaser.GameObjects.Text {
    const button = scene.add
      .text(x, y, label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#ffffff',
        align: 'center',
        fixedWidth: popupWidth - 40,
        padding: { x: 0, y: 6 },
        backgroundColor: '#334155',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    button.on('pointerover', () => button.setStyle({ backgroundColor: '#475569' }));
    button.on('pointerout', () => button.setStyle({ backgroundColor: '#334155' }));
    button.on('pointerdown', onClick);

    return button;
  }
}
