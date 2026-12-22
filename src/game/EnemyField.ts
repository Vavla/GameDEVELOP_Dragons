import Phaser from 'phaser';
import { HitMask, masksOverlap } from './HitMask';
import {
  ANGRY_DRAGON_TEXTURE_KEY,
  ENEMY_BREATH_DELAY,
  ENEMY_BREATH_EXTRA_SPEED,
  ENEMY_BREATH_INTERVAL,
  ENEMY_BREATH_MAX_Y,
  ENEMY_BREATH_SCALE,
  ENEMY_BREATH_TINT,
  ENEMY_DEPTH,
  ENEMY_DRAGON_WIDTH,
  FIRE_TEXTURE_KEY,
} from './constants';
import type { FireTarget } from './FireField';
import type { EnemySpawn } from './levels';

/**
 * Подсистема летящих врагов. Драконы летят по прямой вниз; с 20 уровня они
 * дышат огнём — снаряд вражеского дыхания летит вниз и наносит игроку крупный
 * урон. Спавн задаётся таблицей уровня: сколько врагов, насколько они быстрее
 * препятствий и в какой момент раунда (доля длительности) они выходят.
 */
export class EnemyField implements FireTarget {
  private readonly scene: Phaser.Scene;
  private readonly group: Phaser.Physics.Arcade.Group;
  /** Снаряды вражеского дыхания (летят вниз). */
  private readonly breathGroup: Phaser.Physics.Arcade.Group;
  private readonly masks = new Map<string, HitMask>();
  private specs: EnemySpawn[] = [];
  private spawned: boolean[] = [];
  private baseSpeed = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
    this.breathGroup = scene.physics.add.group();
  }

  /** Задаёт врагов уровня и скорость препятствий, от которой считается скорость врага. */
  generate(specs: EnemySpawn[], baseSpeed: number): void {
    this.specs = specs;
    this.spawned = specs.map(() => false);
    this.baseSpeed = baseSpeed;
  }

  /**
   * Спавнит врагов, чьё время наступило, двигает их дыхание и убирает всё,
   * что улетело за нижний край. Враги выходят напротив дракона игрока (по его X).
   */
  update(elapsed: number, duration: number, playerX: number): void {
    this.specs.forEach((spec, index) => {
      if (this.spawned[index] || elapsed < spec.spawnAfter * duration) return;
      this.spawned[index] = true;
      this.spawn(spec, playerX, elapsed);
    });

    this.group.getChildren().forEach((child) => {
      const enemy = child as Phaser.Physics.Arcade.Image;
      if (enemy.y > this.scene.scale.height + enemy.displayHeight) {
        enemy.destroy();
        return;
      }
      if (enemy.getData('breathes') === true) {
        this.tryBreathe(enemy, elapsed);
      }
    });

    this.breathGroup.getChildren().forEach((child) => {
      const breath = child as Phaser.Physics.Arcade.Image;
      if (breath.y > this.scene.scale.height + breath.displayHeight) {
        breath.destroy();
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

  /**
   * Попало ли вражеское дыхание в игрока. Коснувшийся снаряд уничтожается.
   * Возвращает true, если игрок получил урон дыхания.
   */
  breathHitPlayer(player: Phaser.GameObjects.Image): boolean {
    const playerMask = this.getMask(player.texture.key);
    for (const child of this.breathGroup.getChildren()) {
      const breath = child as Phaser.Physics.Arcade.Image;
      const breathMask = this.getMask(breath.texture.key);
      if (masksOverlap(player, playerMask, breath, breathMask)) {
        breath.destroy();
        return true;
      }
    }
    return false;
  }

  /** Убирает конкретного дракона (например, после столкновения). */
  remove(enemy: Phaser.Physics.Arcade.Image): void {
    enemy.destroy();
  }

  /**
   * Сбивает первого врага, чья видимая часть (голова, крыло и т. д.) задета
   * снарядом. Проверка идёт по маскам видимых пикселей, поэтому попадание
   * засчитывается при касании любой части дракона, а не только центра.
   */
  hitByProjectile(projectile: Phaser.GameObjects.Image): boolean {
    const projectileMask = this.getMask(projectile.texture.key);
    for (const child of this.group.getChildren()) {
      const enemy = child as Phaser.Physics.Arcade.Image;
      const enemyMask = this.getMask(enemy.texture.key);
      if (masksOverlap(projectile, projectileMask, enemy, enemyMask)) {
        enemy.destroy();
        return true;
      }
    }
    return false;
  }

  /**
   * Возвращает врага, попавшего в зону щита (без уничтожения), чтобы сцена
   * нанесла ему уменьшенный урон. Возвращает null, если такого врага нет.
   */
  takeCovered(
    isCovered: (enemy: Phaser.GameObjects.Image) => boolean,
  ): Phaser.Physics.Arcade.Image | null {
    for (const child of this.group.getChildren()) {
      const enemy = child as Phaser.Physics.Arcade.Image;
      if (isCovered(enemy)) {
        return enemy;
      }
    }
    return null;
  }

  /**
   * Убирает снаряды вражеского дыхания, попавшие в зону щита (без урона игроку).
   * Возвращает число убранных снарядов — столько попаданий сдержал щит.
   */
  clearCoveredBreath(isCovered: (breath: Phaser.GameObjects.Image) => boolean): number {
    let removed = 0;
    for (const child of [...this.breathGroup.getChildren()]) {
      const breath = child as Phaser.Physics.Arcade.Image;
      if (isCovered(breath)) {
        breath.destroy();
        removed += 1;
      }
    }
    return removed;
  }

  /**
   * Гасит снаряды дыхания, для которых predicate вернул true (например, попавшие
   * в препятствие). Разрушение самого препятствия выполняет predicate.
   */
  removeBreathsWhere(predicate: (breath: Phaser.GameObjects.Image) => boolean): void {
    for (const child of [...this.breathGroup.getChildren()]) {
      const breath = child as Phaser.Physics.Arcade.Image;
      if (predicate(breath)) {
        breath.destroy();
      }
    }
  }

  /** Полная очистка перед новым уровнем. */
  reset(): void {
    this.group.clear(true, true);
    this.breathGroup.clear(true, true);
    this.specs = [];
    this.spawned = [];
  }

  /** Создаёт драконов одного задания сверху экрана, напротив дракона игрока. */
  private spawn(spec: EnemySpawn, playerX: number, elapsed: number): void {
    const speed = this.baseSpeed * spec.speedMultiplier;
    for (let i = 0; i < spec.count; i += 1) {
      const enemy = this.group.create(
        playerX,
        -ENEMY_DRAGON_WIDTH,
        ANGRY_DRAGON_TEXTURE_KEY,
      ) as Phaser.Physics.Arcade.Image;
      enemy.setScale(ENEMY_DRAGON_WIDTH / Math.max(enemy.width, enemy.height));
      enemy.setVelocityY(speed);
      enemy.setDepth(ENEMY_DEPTH);
      if (spec.breathes) {
        enemy.setData('breathes', true);
        enemy.setData('speed', speed);
        enemy.setData('nextBreath', elapsed + ENEMY_BREATH_DELAY);
      }
    }
  }

  /** Выдыхает огонь вниз, если враг вошёл на экран и пауза истекла. */
  private tryBreathe(enemy: Phaser.Physics.Arcade.Image, elapsed: number): void {
    // Дышим только из верхней части поля, чтобы струю было видно заранее
    // и она не появлялась вплотную к игроку.
    if (enemy.y < 0 || enemy.y > ENEMY_BREATH_MAX_Y) return;
    const nextBreath = (enemy.getData('nextBreath') as number | undefined) ?? 0;
    if (elapsed < nextBreath) return;

    enemy.setData('nextBreath', elapsed + ENEMY_BREATH_INTERVAL);
    this.spawnBreath(enemy);
  }

  /** Создаёт снаряд дыхания под врагом; летит вниз, отличается оттенком. */
  private spawnBreath(enemy: Phaser.Physics.Arcade.Image): void {
    if (!this.scene.textures.exists(FIRE_TEXTURE_KEY)) return;

    const breath = this.breathGroup.create(
      enemy.x,
      enemy.y,
      FIRE_TEXTURE_KEY,
    ) as Phaser.Physics.Arcade.Image;
    breath.setScale(ENEMY_BREATH_SCALE);
    breath.setTint(ENEMY_BREATH_TINT);
    breath.setDepth(ENEMY_DEPTH);

    // Снаряд выходит из-под врага и летит вниз быстрее него, чтобы не пересекаться.
    const enemySpeed = (enemy.getData('speed') as number | undefined) ?? 0;
    breath.setVelocityY(enemySpeed + ENEMY_BREATH_EXTRA_SPEED);
    breath.setPosition(enemy.x, enemy.y + enemy.displayHeight / 2 + breath.displayHeight / 2);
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
