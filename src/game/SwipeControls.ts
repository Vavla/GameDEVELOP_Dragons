import Phaser from 'phaser';
import { SWIPE_MIN_DISTANCE } from './constants';

/**
 * Управление свайпами: экран условно поделён на вертикальные линии,
 * и после отпускания пальца дракон смещается на столько линий,
 * сколько прошёл палец (расстояние жеста пересчитывает Player).
 *
 * Жест засчитывается по доминирующей оси: горизонтальный свайп — сдвиг
 * по линиям, вертикальный — сдвиг вверх/вниз на четверть экрана. Свайп,
 * начатый на интерактивном элементе UI (кнопки действий, иконка меню),
 * игнорируется.
 */
export class SwipeControls {
  private pointerId: number | null = null;
  private startX = 0;
  private startY = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly canSwipe: () => boolean,
    /** Горизонтальное расстояние жеста в пикселях: + вправо, − влево. */
    private readonly onSwipeHorizontal: (distanceX: number) => void,
    private readonly onSwipeVertical: (up: boolean) => void,
  ) {
    scene.input.on('pointerdown', this.onPointerDown, this);
    scene.input.on('pointerup', this.onPointerUp, this);
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    // Жест засчитываем только при активной игре, не на интерактивном UI
    // и не вторым пальцем, пока первый жест ещё не завершён.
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
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN_DISTANCE) {
      return;
    }

    // Направление выбирает доминирующая ось жеста.
    if (Math.abs(dx) >= Math.abs(dy)) {
      this.onSwipeHorizontal(dx);
    } else {
      this.onSwipeVertical(dy < 0);
    }
  }
}