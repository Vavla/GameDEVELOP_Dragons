import Phaser from 'phaser';
import {
  BREATH_MAX_CHARGES,
  BREATH_RECHARGE_MS,
  FIRE_SCALE,
  FIRE_SPEED,
  FIRE_TEXTURE_KEY,
  GAMEPLAY_DEPTH,
} from './constants';

/** Цель, которую может поразить снаряд огня (враг или препятствие). */
export interface FireTarget {
  hitByProjectile(projectile: Phaser.GameObjects.Image): boolean;
}

/**
 * Подсистема «дыхание дракона»: заряды и летящие вверх снаряды огня.
 *
 * Игрок стреляет по кнопке Q; выстрел возможен только при наличии заряда.
 * Заряды восстанавливаются по одному за BREATH_RECHARGE_MS. Снаряд
 * (картинка `pictures/fire.png`) летит вверх; при попадании в цель (враг или
 * препятствие) снаряд исчезает, а цель получает урон.
 */
export class FireField {
  private readonly scene: Phaser.Scene;
  private readonly group: Phaser.Physics.Arcade.Group;
  private chargesLeft = BREATH_MAX_CHARGES;
  /** Накопленное время к восстановлению следующего заряда (секунды). */
  private rechargeTimer = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
  }

  /** Сколько зарядов дыхания осталось. */
  get charges(): number {
    return this.chargesLeft;
  }

  /** Максимальное число зарядов (для индикатора HUD). */
  get maxCharges(): number {
    return BREATH_MAX_CHARGES;
  }

  /**
   * Стреляет огнём из точки (x, y), если есть заряд и загружена текстура.
   * Возвращает true, если выстрел состоялся.
   */
  tryFire(x: number, y: number): boolean {
    if (this.chargesLeft <= 0 || !this.scene.textures.exists(FIRE_TEXTURE_KEY)) {
      return false;
    }
    this.chargesLeft -= 1;

    const fire = this.group.create(x, y, FIRE_TEXTURE_KEY) as Phaser.Physics.Arcade.Image;
    fire.setScale(FIRE_SCALE);
    fire.setVelocityY(-FIRE_SPEED);
    fire.setDepth(GAMEPLAY_DEPTH);
    return true;
  }

  /** Восстанавливает заряды и убирает снаряды, улетевшие за верхний край. */
  update(seconds: number): void {
    this.recharge(seconds);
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

  /** Полная очистка перед новым уровнем: снаряды убраны, заряды полные. */
  reset(): void {
    this.group.clear(true, true);
    this.chargesLeft = BREATH_MAX_CHARGES;
    this.rechargeTimer = 0;
  }

  /** Копит время и восстанавливает заряды по одному, но не выше максимума. */
  private recharge(seconds: number): void {
    const rechargeSeconds = BREATH_RECHARGE_MS / 1000;
    if (this.chargesLeft >= BREATH_MAX_CHARGES) {
      this.rechargeTimer = 0;
      return;
    }
    this.rechargeTimer += seconds;
    while (this.rechargeTimer >= rechargeSeconds && this.chargesLeft < BREATH_MAX_CHARGES) {
      this.rechargeTimer -= rechargeSeconds;
      this.chargesLeft += 1;
    }
  }
}
