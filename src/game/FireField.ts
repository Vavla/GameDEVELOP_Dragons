import Phaser from 'phaser';
import { FIRE_SCALE, FIRE_SPEED, FIRE_TEXTURE_KEY, GAMEPLAY_DEPTH } from './constants';

/** Цель, которую может поразить снаряд огня (враг или препятствие). */
export interface FireTarget {
  hitByProjectile(projectile: Phaser.GameObjects.Image): boolean;
}

/**
 * Подсистема «дыхание дракона»: летящие вверх снаряды огня.
 *
 * Снаряды покупаются в «Драконьей лавке»; сколько их осталось, хранит сцена.
 * Сцена сама решает, когда стрелять, и вызывает spawn(). Снаряд (картинка
 * `pictures/fire.webp`) летит вверх; при попадании в цель (враг или препятствие)
 * снаряд исчезает, а цель получает урон.
 */
export class FireField {
  private readonly scene: Phaser.Scene;
  private readonly group: Phaser.Physics.Arcade.Group;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
  }

  /**
   * Создаёт снаряд огня в точке (x, y). Возвращает false, если текстура
   * ещё не загружена (тогда выстрел не состоялся).
   */
  spawn(x: number, y: number): boolean {
    if (!this.scene.textures.exists(FIRE_TEXTURE_KEY)) {
      return false;
    }

    const fire = this.group.create(x, y, FIRE_TEXTURE_KEY) as Phaser.Physics.Arcade.Image;
    fire.setScale(FIRE_SCALE);
    fire.setVelocityY(-FIRE_SPEED);
    fire.setDepth(GAMEPLAY_DEPTH);
    return true;
  }

  /** Убирает снаряды, улетевшие за верхний край экрана. */
  update(): void {
    const children = this.group.getChildren();
    // Обход в обратном порядке: удаление не сдвигает ещё не просмотренные элементы.
    for (let i = children.length - 1; i >= 0; i -= 1) {
      const fire = children[i] as Phaser.Physics.Arcade.Image;
      if (fire.y < -fire.displayHeight) {
        fire.destroy();
      }
    }
  }

  /**
   * Снаряд исчезает при столкновении с любой целью (враг или препятствие),
   * нанося ей урон. Каждая цель сама решает, что означает урон.
   */
  hitTargets(targets: FireTarget[]): void {
    const children = this.group.getChildren();
    for (let i = children.length - 1; i >= 0; i -= 1) {
      const fire = children[i] as Phaser.Physics.Arcade.Image;
      for (const target of targets) {
        if (target.hitByProjectile(fire)) {
          fire.destroy();
          break;
        }
      }
    }
  }

  /** Полная очистка перед новым уровнем: убирает все летящие снаряды. */
  reset(): void {
    this.group.clear(true, true);
  }
}
