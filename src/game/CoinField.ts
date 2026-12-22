import Phaser from 'phaser';
import {
  COIN_PICKUPS_PER_LEVEL,
  COIN_PICKUPS_START_LEVEL,
  COIN_SIZE,
  COIN_TEXTURE_KEY,
  GAMEPLAY_DEPTH,
  OBSTACLE_MAX_X,
  OBSTACLE_MIN_X,
  OBSTACLE_SIZE,
  ROUND_DURATION,
  ROWS,
  rowSpacingFor,
} from './constants';

/**
 * Подсистема монет: с 4-го уровня раскидывает монеты в промежутках между
 * рядами препятствий, двигает их вместе с миром и отдаёт собранные сцене.
 */
export class CoinField {
  private readonly scene: Phaser.Scene;
  private readonly group: Phaser.Physics.Arcade.Group;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
  }

  /** Создаёт монеты уровня. До COIN_PICKUPS_START_LEVEL монет нет. */
  generate(level: number, speed: number, duration = ROUND_DURATION): void {
    this.reset();
    if (level < COIN_PICKUPS_START_LEVEL) {
      return;
    }

    const spacing = rowSpacingFor(speed, duration);
    this.pickGaps().forEach((gap) => {
      const x = Phaser.Math.Between(OBSTACLE_MIN_X, OBSTACLE_MAX_X);
      // Середина промежутка между рядами: монета не наезжает на препятствия.
      const y = -spacing * (gap + 1.5) - OBSTACLE_SIZE * 2;
      const coin = this.group.create(x, y, COIN_TEXTURE_KEY) as Phaser.Physics.Arcade.Image;
      coin.setScale(COIN_SIZE / Math.max(coin.width, coin.height));
      coin.setVelocityY(speed);
      coin.setDepth(GAMEPLAY_DEPTH);
    });
  }

  /** Удаляет монеты, улетевшие за нижний край экрана. */
  update(): void {
    this.group.getChildren().forEach((child) => {
      const coin = child as Phaser.Physics.Arcade.Image;
      if (coin.y > this.scene.scale.height + COIN_SIZE) {
        coin.destroy();
      }
    });
  }

  /** Собирает монеты, пересекающиеся с драконом; возвращает их количество. */
  collect(player: Phaser.GameObjects.Image): number {
    let collected = 0;
    this.group.getChildren().forEach((child) => {
      const coin = child as Phaser.Physics.Arcade.Image;
      if (this.overlaps(coin, player)) {
        coin.destroy();
        collected += 1;
      }
    });
    return collected;
  }

  /** Полная очистка перед новым уровнем. */
  reset(): void {
    this.group.clear(true, true);
  }

  /** Случайные промежутки между рядами для монет. */
  private pickGaps(): number[] {
    const gaps = Array.from({ length: ROWS }, (_, index) => index);
    Phaser.Utils.Array.Shuffle(gaps);
    return gaps.slice(0, Math.min(COIN_PICKUPS_PER_LEVEL, ROWS));
  }

  /** Пересечение прямоугольников картинок — простая и предсказуемая проверка. */
  private overlaps(a: Phaser.GameObjects.Image, b: Phaser.GameObjects.Image): boolean {
    return (
      Math.abs(a.x - b.x) < (a.displayWidth + b.displayWidth) / 2 &&
      Math.abs(a.y - b.y) < (a.displayHeight + b.displayHeight) / 2
    );
  }
}
