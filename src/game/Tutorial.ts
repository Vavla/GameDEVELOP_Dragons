import Phaser from 'phaser';
import { TUTORIAL_ARROW_MS, TUTORIAL_ARROW_OFFSET } from './constants';

/** Глубина обучения: выше HUD и мини-меню. */
const TUTORIAL_DEPTH = 30;

/** Прозрачность стрелок в спокойном и подсвеченном состоянии. */
const ARROW_ALPHA_MIN = 0.25;
const ARROW_ALPHA_MAX = 0.85;

/** Длительность одного мигания стрелки (мс). */
const ARROW_BLINK_MS = 450;

/**
 * Обучение первого уровня: сначала по очереди мигают стрелки слева и справа
 * от дракона, затем по центру появляется краткая памятка с правилами.
 * Пока обучение активно, сцена не обновляет игру.
 */
export class Tutorial {
  private readonly scene: Phaser.Scene;
  private readonly onComplete: () => void;
  private readonly arrows: Phaser.GameObjects.Text[] = [];
  private rulesPanel?: Phaser.GameObjects.Container;

  constructor(
    scene: Phaser.Scene,
    player: Phaser.GameObjects.Image,
    onComplete: () => void,
  ) {
    this.scene = scene;
    this.onComplete = onComplete;

    this.createArrows(player);
    scene.time.delayedCall(TUTORIAL_ARROW_MS, () => this.showRules());
  }

  /** Убирает обучение со сцены (например, при выходе в меню). */
  destroy(): void {
    this.destroyArrows();
    this.rulesPanel?.destroy(true);
    this.rulesPanel = undefined;
  }

  /** Полупрозрачные стрелки по бокам дракона, мигают по очереди. */
  private createArrows(player: Phaser.GameObjects.Image): void {
    const offset = player.displayWidth / 2 + TUTORIAL_ARROW_OFFSET;
    const left = this.createArrow(player.x - offset, player.y, '←');
    const right = this.createArrow(player.x + offset, player.y, '→');
    this.arrows.push(left, right);

    this.scene.tweens.add({
      targets: left,
      alpha: ARROW_ALPHA_MAX,
      duration: ARROW_BLINK_MS,
      yoyo: true,
      repeat: -1,
    });
    this.scene.tweens.add({
      targets: right,
      alpha: ARROW_ALPHA_MAX,
      duration: ARROW_BLINK_MS,
      yoyo: true,
      repeat: -1,
      delay: ARROW_BLINK_MS,
    });
  }

  private createArrow(x: number, y: number, glyph: string): Phaser.GameObjects.Text {
    return this.scene.add
      .text(x, y, glyph, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '72px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setAlpha(ARROW_ALPHA_MIN)
      .setDepth(TUTORIAL_DEPTH);
  }

  private destroyArrows(): void {
    this.arrows.forEach((arrow) => {
      this.scene.tweens.killTweensOf(arrow);
      arrow.destroy();
    });
    this.arrows.length = 0;
  }

  /** Центральная памятка с кратким описанием правил. */
  private showRules(): void {
    this.destroyArrows();
    if (this.rulesPanel) return;

    const { width, height } = this.scene.scale;
    // Панель не вылезает за узкое портретное поле; на компактном поле
    // уменьшаем шрифты и переносим текст по ширине панели.
    const panelWidth = Math.min(560, width - 40);
    const panelHeight = Math.min(260, Math.round(height * 0.4));
    const compact = panelWidth < 560;

    const dim = this.scene.add
      .rectangle(width / 2, height / 2, width, height, 0x000000, 0.55)
      .setInteractive();

    const panel = this.scene.add
      .rectangle(width / 2, height / 2, panelWidth, panelHeight, 0x1e293b, 0.98)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive();

    const title = this.scene.add
      .text(width / 2, height / 2 - panelHeight / 2 + 30, 'Как играть', {
        fontFamily: 'Georgia, serif',
        fontSize: compact ? '24px' : '32px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);

    const rules = this.scene.add
      .text(
        width / 2,
        height / 2 - 5,
        'Стрелки или WASD — двигать дракона\nУклоняйся от кристаллов\nДолети до финиша за 30 секунд',
        {
          fontFamily: 'system-ui, sans-serif',
          fontSize: compact ? '16px' : '20px',
          color: '#ffffff',
          align: 'center',
          lineSpacing: 8,
          wordWrap: { width: panelWidth - 40, useAdvancedWrap: true },
        },
      )
      .setOrigin(0.5);

    const button = this.scene.add
      .text(width / 2, height / 2 + panelHeight / 2 - 36, 'Полетели', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: compact ? '18px' : '22px',
        color: '#ffffff',
        backgroundColor: '#334155',
        padding: { x: 24, y: 6 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    button.on('pointerover', () => button.setStyle({ backgroundColor: '#475569' }));
    button.on('pointerout', () => button.setStyle({ backgroundColor: '#334155' }));
    button.on('pointerdown', () => {
      this.rulesPanel?.destroy(true);
      this.rulesPanel = undefined;
      this.onComplete();
    });

    this.rulesPanel = this.scene.add
      .container(0, 0, [dim, panel, title, rules, button])
      .setDepth(TUTORIAL_DEPTH);
  }
}
