import Phaser from 'phaser';
import { HitMask, masksOverlap } from './HitMask';
import {
  ANGRY_DRAGON_TEXTURE_KEY,
  ENEMY_DRAGON_WIDTH,
  GAMEPLAY_DEPTH,
  OBSTACLE_MAX_X,
  OBSTACLE_MIN_X,
} from './constants';
import type { EnemySpawn } from './levels';

/**
 * Подсистема летящих врагов. Пока один тип: дракон летит по прямой вниз.
 * Спавн задаётся таблицей уровня: сколько врагов, насколько они быстрее
 * препятствий и в какой момент раунда (доля длительности) они выходят.
 */
export class EnemyField {
  private readonly scene: Phaser.Scene;
  private readonly group: Phaser.Physics.Arcade.Group;
  private readonly masks = new Map<string, HitMask>();
  private specs: EnemySpawn[] = [];
  private spawned: boolean[] = [];
  private baseSpeed = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
  }

  /** Задаёт врагов уровня и скорость препятствий, от которой считается скорость врага. */
  generate(specs: EnemySpawn[], baseSpeed: number): void {
    this.specs = specs;
    this.spawned = specs.map(() => false);
    this.baseSpeed = baseSpeed;
  }

  /** Спавнит врагов, чьё время наступило, и убирает улетевших за нижний край. */
  update(elapsed: number, duration: number): void {
    this.specs.forEach((spec, index) => {
      if (this.spawned[index] || elapsed < spec.spawnAfter * duration) return;
      this.spawned[index] = true;
      this.spawn(spec);
    });

    this.group.getChildren().forEach((child) => {
      const enemy = child as Phaser.Physics.Arcade.Image;
      if (enemy.y > this.scene.scale.height + enemy.displayHeight) {
        enemy.destroy();
      }
    });
  }

  /** Проверяет столкновение драконов с игроком по маскам видимых пикселей. */
  hitPlayer(player: Phaser.GameObjects.Image): Phaser.Physics.Arcade.Image | null {
    const playerMask = this.getMask(player.texture.key);
    for (const child of this.group.getChildren()) {
      const enemy = child as Phaser.Physics.Arcade.Image;
      const enemyMask = this.getMask(enemy.texture.key);
      if (masksOverlap(player, playerMask, enemy, enemyMask)) {
        return enemy;
      }
    }
    return null;
  }

  /** Убирает конкретного дракона (например, после столкновения). */
  remove(enemy: Phaser.Physics.Arcade.Image): void {
    enemy.destroy();
  }

  /** Полная очистка перед новым уровнем. */
  reset(): void {
    this.group.clear(true, true);
    this.specs = [];
    this.spawned = [];
  }

  /** Создаёт драконов одного задания сверху экрана. */
  private spawn(spec: EnemySpawn): void {
    const speed = this.baseSpeed * spec.speedMultiplier;
    for (let i = 0; i < spec.count; i += 1) {
      const x = Phaser.Math.Between(OBSTACLE_MIN_X, OBSTACLE_MAX_X);
      const enemy = this.group.create(
        x,
        -ENEMY_DRAGON_WIDTH,
        ANGRY_DRAGON_TEXTURE_KEY,
      ) as Phaser.Physics.Arcade.Image;
      enemy.setScale(ENEMY_DRAGON_WIDTH / Math.max(enemy.width, enemy.height));
      enemy.setVelocityY(speed);
      enemy.setDepth(GAMEPLAY_DEPTH);
    }
  }

  /** Возвращает маску текстуры, строя её при первом обращении. */
  private getMask(textureKey: string): HitMask {
    let mask = this.masks.get(textureKey);
    if (!mask) {
      mask = new HitMask(this.scene, textureKey);
      this.masks.set(textureKey, mask);
    }
    return mask;
  }
}
