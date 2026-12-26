import Phaser from 'phaser';
import menuBackgroundUrl from './pictures/menu.webp';
import { INTRO_LORE } from './constants';
import { loadProgress, markIntroSeen } from './progress';
import { attachLoadingBar } from './LoadingBar';

/** Размер исходной картинки рамки menu.webp (пикселей). */
const FRAME_SOURCE_WIDTH = 1073;
const FRAME_SOURCE_HEIGHT = 496;

/**
 * Внутреннее «окно» рамки menu.webp в координатах исходной картинки:
 * границы прозрачной области с учётом выступов орнаментов.
 */
const FRAME_OPENING = { left: 138, right: 958, top: 113, bottom: 397 };

/** Отступ текста от внутреннего края рамки в вертикальной раскладке (пикселей). */
const PORTRAIT_FRAME_PADDING = 18;

/** Зазор между заголовком и растянутой рамкой в вертикальной раскладке (пикселей). */
const PORTRAIT_TITLE_FRAME_GAP = 12;

/** Запас внизу поля под кнопку «В путь» (пикселей). */
const PORTRAIT_BUTTON_RESERVE = 100;

/** Минимальный отступ рамки от верхнего края поля (пикселей). */
const PORTRAIT_FRAME_TOP_MARGIN = 16;

/** Ширина переноса текста вступления по внутреннему окну рамки (пикселей). */
function portraitTextWrapWidth(width: number): number {
  const openingWidthRatio = (FRAME_OPENING.right - FRAME_OPENING.left) / FRAME_SOURCE_WIDTH;
  return Math.round(width * openingWidthRatio - 2 * PORTRAIT_FRAME_PADDING);
}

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
    // На узком портретном поле уменьшаем шрифты и переносим текст по ширине.
    const compact = width < 640;
    const background = this.addFullBackground(width, height);

    const title = this.add
      .text(width / 2, compact ? height * 0.1 : 80, 'Драконьи погони', {
        fontFamily: 'Georgia, serif',
        fontSize: compact ? '38px' : '56px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setShadow(4, 4, '#2c3f58', 1, true);

    const lore = this.add
      .text(width / 2, height * (compact ? 0.45 : 0.49), INTRO_LORE, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: compact ? '17px' : '20px',
        color: '#ffffff',
        align: 'center',
        lineSpacing: compact ? 6 : 8,
        // В вертикальной раскладке текст переносится по ширине окна рамки.
        wordWrap: {
          width: portraitTextWrapWidth(width),
          useAdvancedWrap: true,
        },
      })
      .setOrigin(0.5)
      .setShadow(2, 2, '#0c4a6e', 1, true);

    // В вертикальной раскладке растягиваем рамку под текст вступления.
    if (compact) {
      this.stretchFrameAroundText(background, title, lore, width, height);
    }

    const button = this.add
      .text(width / 2, height - (compact ? 60 : 80), 'В путь', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: compact ? '22px' : '26px',
        color: '#ffffff',
        padding: { x: compact ? 20 : 28, y: 8 },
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
  private addFullBackground(width: number, height: number): Phaser.GameObjects.Image {
    this.cameras.main.setBackgroundColor('#2c3f58');

    const background = this.add.image(width / 2, height / 2, 'menu-bg');
    background.setScale(Math.min(width / background.width, height / background.height));
    return background;
  }

  /**
   * Вертикальная раскладка: рамка растягивается так, чтобы текст вступления
   * целиком помещался в её внутреннем окне. Окно центрируется по тексту, но
   * рамка не наезжает на заголовок сверху и не уходит под кнопку «В путь».
   */
  private stretchFrameAroundText(
    frame: Phaser.GameObjects.Image,
    title: Phaser.GameObjects.Text,
    lore: Phaser.GameObjects.Text,
    width: number,
    height: number,
  ): void {
    const openingHeight = FRAME_OPENING.bottom - FRAME_OPENING.top;
    const openingCenterXRatio =
      (FRAME_OPENING.left + FRAME_OPENING.right) / 2 / FRAME_SOURCE_WIDTH;
    const openingCenterYRatio =
      (FRAME_OPENING.top + FRAME_OPENING.bottom) / 2 / FRAME_SOURCE_HEIGHT;

    // Высота рамки: внутреннее окно = текст плюс отступы по краям.
    const frameHeight =
      ((lore.height + 2 * PORTRAIT_FRAME_PADDING) * FRAME_SOURCE_HEIGHT) / openingHeight;

    // Желаем совместить центр окна с центром текста, но не залезать на заголовок
    // сверху и не уходить под кнопку «В путь» снизу.
    const titleBottom = title.y + title.height / 2;
    const desiredTop = lore.y - openingCenterYRatio * frameHeight;
    const minTop = Math.max(PORTRAIT_FRAME_TOP_MARGIN, titleBottom + PORTRAIT_TITLE_FRAME_GAP);
    const maxTop = height - PORTRAIT_BUTTON_RESERVE - frameHeight;
    const frameTop = Math.max(minTop, Math.min(desiredTop, maxTop));

    frame.setDisplaySize(width, frameHeight);
    // Внутреннее окно рамки центрируем по ширине поля (картинка несимметрична).
    frame.setPosition(width / 2 - (openingCenterXRatio - 0.5) * width, frameTop + frameHeight / 2);
    // Текст ставим ровно в центр внутреннего окна рамки.
    lore.setY(frameTop + openingCenterYRatio * frameHeight);
  }
}
