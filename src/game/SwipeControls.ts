import Phaser from 'phaser';
import { SWIPE_MIN_DISTANCE } from './constants';

/**
 * Управление свайп-импульсом для тач-устройств.
 *
 * Палец ставится в точке старта, жест завершается отпусканием: по направлению
 * и длине свайпа дракон получает начальный импульс скорости (обработка — в
 * Player). Свайп, начатый на интерактивном элементе UI (кнопки действий,
 * иконка меню), игнорируется — так палец не управляет драконом случайно.
 */
export class SwipeControls {
  private pointerId: number | null = null;
  private startX = 0;
  private startY = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly canSwipe: () => boolean,
    private readonly onSwipe: (dx: number, dy: number) => void,
  ) {
    scene.input.on('pointerdown', this.onPointerDown, this);
    scene.input.on('pointerup', this.onPointerUp, this);
    scene.input.on('pointerupoutside', this.onPointerUp, this);
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    // Жест засчитываем только при активной игре и не на интерактивном UI.
    if (!this.canSwipe() || this.pointerId !== null) {
      return;
    }
    if (this.scene.input.hitTestPointer(pointer).length > 0) {
      return;
    }
    this.pointerId = pointer.id;
    this.startX = pointer.x;
    this.startY = pointer.y;
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.pointerId !== pointer.id) {
      return;
    }
    this.pointerId = null;

    const dx = pointer.x - this.startX;
    const dy = pointer.y - this.startY;
    if (Math.hypot(dx, dy) < SWIPE_MIN_DISTANCE) {
      return;
    }
    this.onSwipe(dx, dy);
  }
}