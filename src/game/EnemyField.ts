import Phaser from 'phaser';
import { findOverlapping, MaskCache } from './HitMask';
import { destroyWhere } from './groupUtils';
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
  LINE_COUNT,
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
  private readonly masks: MaskCache;
  private specs: EnemySpawn[] = [];
  private spawned: boolean[] = [];
  private baseSpeed = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
    this.breathGroup = scene.physics.add.group();
    this.masks = new MaskCache(scene);
  }

  /** Задаёт врагов уровня и скорость препятствий, от которой считается скорость врага. */
  generate(specs: EnemySpawn[], baseSpeed: number): void {
    this.specs = specs;
    this.spawned = specs.map(() => false);
    this.baseSpeed = baseSpeed;
  }

  /**
   * Спавнит врагов, чьё время наступило, двигает их дыхание и убирает всё,
   * что улетело за нижний край. Враги выходят на одной из вертикальных
   * линий поля (случайная линия вблизи X дракона игрока).
   */
  update(elapsed: number, duration: number, playerX: number): void {
    this.specs.forEach((spec, index) => {
      if (this.spawned[index] || elapsed < spec.spawnAfter * duration) return;
      this.spawned[index] = true;
      this.spawn(spec, playerX, elapsed);
    });

    // Сначала убираем улетевших вниз, затем дышащие враги делают выдох.
    destroyWhere(this.group, (enemy) => enemy.y > this.scene.scale.height + enemy.displayHeight);
    this.group.getChildren().forEach((child) => {
      const enemy = child as Phaser.Physics.Arcade.Image;
      if (enemy.getData('breathes') === true) {
        this.tryBreathe(enemy, elapsed);
      }
    });

    destroyWhere(
      this.breathGroup,
      (breath) => breath.y > this.scene.scale.height + breath.displayHeight,
    );
  }

  /** Проверяет столкновение драконов с игроком по маскам видимых пикселей. */
  hitPlayer(player: Phaser.GameObjects.Image): Phaser.Physics.Arcade.Image | null {
    return findOverlapping(
      this.group.getChildren() as Phaser.Physics.Arcade.Image[],
      this.masks,
      player,
    );
  }

  /**
   * Попало ли вражеское дыхание в игрока. Коснувшийся снаряд уничтожается.
   * Возвращает true, если игрок получил урон дыхания.
   */
  breathHitPlayer(player: Phaser.GameObjects.Image): boolean {
    const breath = findOverlapping(
      this.breathGroup.getChildren() as Phaser.Physics.Arcade.Image[],
      this.masks,
      player,
    );
    if (!breath) {
      return false;
    }
    breath.destroy();
    return true;
  }

  /** Убирает конкретного дракона (например, после столкновения). */
  remove(enemy: Phaser.Physics.Arcade.Image): void {
    enemy.destroy();
  }

  /** Сколько врагов сейчас на поле (для метрик). */
  get count(): number {
    return this.group.getChildren().length;
  }

  /**
   * Сбивает первого врага, чья видимая часть (голова, крыло и т. д.) задета
   * снарядом. Проверка идёт по маскам видимых пикселей, поэтому попадание
   * засчитывается при касании любой части дракона, а не только центра.
   */
  hitByProjectile(projectile: Phaser.GameObjects.Image): boolean {
    const enemy = findOverlapping(
      this.group.getChildren() as Phaser.Physics.Arcade.Image[],
      this.masks,
      projectile,
    );
    if (!enemy) {
      return false;
    }
    enemy.destroy();
    return true;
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
    return destroyWhere(this.breathGroup, isCovered);
  }

  /**
   * Гасит снаряды дыхания, для которых predicate вернул true (например, попавшие
   * в препятствие). Разрушение самого препятствия выполняет predicate.
   */
  removeBreathsWhere(predicate: (breath: Phaser.GameObjects.Image) => boolean): void {
    destroyWhere(this.breathGroup, predicate);
  }

  /** Полная очистка перед новым уровнем. */
  reset(): void {
    this.group.clear(true, true);
    this.breathGroup.clear(true, true);
    this.specs = [];
    this.spawned = [];
  }

  /**
   * X-центр случайной линии поля рядом с X дракона игрока: враг выходит
   * на одной из вертикальных линий (линия — ширина поля / LINE_COUNT).
   */
  private lineXNear(playerX: number): number {
    const lineWidth = this.scene.scale.width / LINE_COUNT;
    const line = Phaser.Math.Clamp(Math.round(playerX / lineWidth - 0.5), 0, LINE_COUNT - 1);
    return lineWidth * (line + 0.5);
  }

  /** Создаёт драконов одного задания сверху экрана на случайной линии поля. */
  private spawn(spec: EnemySpawn, playerX: number, elapsed: number): void {
    const speed = this.baseSpeed * spec.speedMultiplier;
    for (let i = 0; i < spec.count; i += 1) {
      const enemy = this.group.create(
        this.lineXNear(playerX),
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

}
