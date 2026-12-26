import Phaser from 'phaser';

/**
 * Управление «за пальцем» для вертикального режима на тач-устройствах.
 *
 * Палец касается поля в любой свободной точке и водится по экрану: дракон
 * повторяет перемещение пальца шаг за шагом и сохраняет начальный зазор до него,
 * поэтому скачка к точке касания нет. Касание, начатое на интерактивном
 * элементе UI (кнопки действий, иконка меню), управлением драконом игнорируется.
 */
export class FingerFollowControls {
  private pointerId: number | null = null;
  /** Последняя известная позиция пальца (пиксели). */
  private lastX = 0;
  private lastY = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly canFollow: () => boolean,
    private readonly onMove: (dx: number, dy: number) => void,
  ) {
    scene.input.on('pointerdown', this.onPointerDown, this);
    scene.input.on('pointermove', this.onPointerMove, this);
    scene.input.on('pointerup', this.onPointerUp, this);
    scene.input.on('pointerupoutside', this.onPointerUp, this);
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    // Жест засчитываем только при активной игре и не на интерактивном UI.
    if (!this.canFollow() || this.pointerId !== null) {
      return;
    }
    if (this.scene.input.hitTestPointer(pointer).length > 0) {
      return;
    }
    this.pointerId = pointer.id;
    this.lastX = pointer.x;
    this.lastY = pointer.y;
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.pointerId !== pointer.id) {
      return;
    }
    const dx = pointer.x - this.lastX;
    const dy = pointer.y - this.lastY;
    this.lastX = pointer.x;
    this.lastY = pointer.y;
    // Пока игра не активна (пауза, меню, конец раунда), дракон стоит на месте.
    if (!this.canFollow() || (dx === 0 && dy === 0)) {
      return;
    }
    this.onMove(dx, dy);
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.pointerId !== pointer.id) {
      return;
    }
    this.pointerId = null;
  }
}