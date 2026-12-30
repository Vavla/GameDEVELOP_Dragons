import Phaser from 'phaser';
import { JOYSTICK_ZONE_HEIGHT } from './constants';

/** Радиус основания джойстика (пикселей). */
const BASE_RADIUS = 60;

/** Радиус ручки джойстика (пикселей). */
const KNOB_RADIUS = 26;

/** Запас зоны нажатия вокруг основания, чтобы палец не «промахивался» (пикселей). */
const GRAB_PADDING = 20;

/** Доля отклонения ручки, ниже которой движение не включается (мёртвая зона). */
const DEAD_ZONE = 0.25;

/** Глубина джойстика: выше HUD и кнопок действий, ниже сообщений и мини-меню. */
const JOYSTICK_DEPTH = 6;

/** Ключи процедурных текстур джойстика (рисуются один раз, см. createTextures). */
const BASE_TEXTURE_KEY = 'joystick-base';
const KNOB_TEXTURE_KEY = 'joystick-knob';

/**
 * Цвета в стиле интерфейса игры: тёмный фон и золотая обводка — как у экранных
 * кнопок (TouchControls), морозно-голубое свечение — как кромка щита (Shield).
 */
const FILL_COLOR = 0x1e293b;
const STROKE_COLOR = 0xfacc15;
const GLOW_COLOR = 0x93c5fd;

/** Нормализованное направление отклонения ручки (длина ≤ 1). */
export interface JoystickDirection {
  x: number;
  y: number;
}

/**
 * Крутящийся джойстик внизу экрана по центру (тач-устройства, обе раскладки):
 * замена свайпам. Оформлен в стиле интерфейса игры: тёмный диск с золотой
 * обводкой и рунами-ромбами, ручка с морозным свечением. Текстуры рисуются
 * процедурно один раз (как щит в Shield.ts), поэтому на кадр тратится только
 * отрисовка двух картинок.
 *
 * Ручка следует за пальцем в пределах основания; пока ручка отклонена дальше
 * мёртвой зоны, direction возвращает нормализованный вектор направления,
 * а сцена двигает дракона с той же скоростью, что и клавиатура. Отпустили —
 * ручка встаёт в центр, направление обнуляется.
 */
export class JoystickControls {
  private readonly knob: Phaser.GameObjects.Image;
  private readonly centerX: number;
  private readonly centerY: number;
  /** Максимальное смещение ручки от центра основания (пикселей). */
  private readonly maxTravel: number;
  /** Идентификатор пальца, удерживающего ручку (null — джойстик в покое). */
  private pointerId: number | null = null;
  private readonly directionValue: JoystickDirection = { x: 0, y: 0 };

  constructor(
    scene: Phaser.Scene,
    /** Джойстик активен только во время активной игры (не пауза, не меню). */
    private readonly canControl: () => boolean,
  ) {
    const { width, height } = scene.scale;
    this.centerX = width / 2;
    this.centerY = height - JOYSTICK_ZONE_HEIGHT / 2;
    this.maxTravel = BASE_RADIUS - KNOB_RADIUS;

    this.createTextures(scene);

    const base = scene.add
      .image(this.centerX, this.centerY, BASE_TEXTURE_KEY)
      .setDepth(JOYSTICK_DEPTH);
    // Зона нажатия чуть больше основания. У картинки локальные координаты
    // отсчитываются от левого верхнего угла текстуры, поэтому центр —
    // ровно её середина.
    const baseSize = scene.textures.get(BASE_TEXTURE_KEY).getSourceImage().width;
    base.setInteractive(
      new Phaser.Geom.Circle(baseSize / 2, baseSize / 2, BASE_RADIUS + GRAB_PADDING),
      Phaser.Geom.Circle.Contains,
    );

    this.knob = scene.add
      .image(this.centerX, this.centerY, KNOB_TEXTURE_KEY)
      .setDepth(JOYSTICK_DEPTH + 1);

    scene.input.on('pointerdown', this.onPointerDown, this);
    scene.input.on('pointermove', this.onPointerMove, this);
    scene.input.on('pointerup', this.onPointerUp, this);
    scene.input.on('pointerupoutside', this.onPointerUp, this);
  }

  /** Нормализованное направление отклонения ручки; в покое — {x: 0, y: 0}. */
  get direction(): JoystickDirection {
    return this.directionValue;
  }

  /**
   * Рисует текстуры джойстика в стиле интерфейса игры: тёмный полупрозрачный
   * диск с золотой обводкой, внутренним морозным кольцом и четырьмя золотыми
   * рунами-ромбами; ручка — диск с голубым свечением в центре. Генерируется
   * один раз за сессию (проверка exists, как в Shield.ts).
   */
  private createTextures(scene: Phaser.Scene): void {
    if (scene.textures.exists(BASE_TEXTURE_KEY)) return;

    const graphics = scene.add.graphics();

    // Основание: тёмный диск, золотая обводка, морозное кольцо, руны-ромбы.
    const baseSize = (BASE_RADIUS + 4) * 2;
    const baseCenter = baseSize / 2;
    graphics.fillStyle(FILL_COLOR, 0.45);
    graphics.fillCircle(baseCenter, baseCenter, BASE_RADIUS);
    graphics.lineStyle(2, STROKE_COLOR, 0.9);
    graphics.strokeCircle(baseCenter, baseCenter, BASE_RADIUS - 1);
    graphics.lineStyle(1, GLOW_COLOR, 0.5);
    graphics.strokeCircle(baseCenter, baseCenter, BASE_RADIUS - 9);
    graphics.fillStyle(STROKE_COLOR, 0.9);
    const runes: Array<[number, number]> = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
    runes.forEach(([dx, dy]) => {
      const rx = baseCenter + dx * (BASE_RADIUS - 18);
      const ry = baseCenter + dy * (BASE_RADIUS - 18);
      graphics.fillPoints(
        [
          new Phaser.Math.Vector2(rx, ry - 5),
          new Phaser.Math.Vector2(rx + 5, ry),
          new Phaser.Math.Vector2(rx, ry + 5),
          new Phaser.Math.Vector2(rx - 5, ry),
        ],
        true,
      );
    });
    graphics.generateTexture(BASE_TEXTURE_KEY, baseSize, baseSize);
    graphics.clear();

    // Ручка: плотный тёмный диск, золотая обводка, голубое свечение в центре.
    const knobSize = (KNOB_RADIUS + 4) * 2;
    const knobCenter = knobSize / 2;
    graphics.fillStyle(FILL_COLOR, 0.85);
    graphics.fillCircle(knobCenter, knobCenter, KNOB_RADIUS);
    graphics.lineStyle(2, STROKE_COLOR, 0.95);
    graphics.strokeCircle(knobCenter, knobCenter, KNOB_RADIUS - 1);
    graphics.fillStyle(GLOW_COLOR, 0.55);
    graphics.fillCircle(knobCenter, knobCenter, KNOB_RADIUS - 8);
    graphics.generateTexture(KNOB_TEXTURE_KEY, knobSize, knobSize);

    graphics.destroy();
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    // Один палец за раз и только если игра активна.
    if (this.pointerId !== null || !this.canControl()) {
      return;
    }
    const dx = pointer.x - this.centerX;
    const dy = pointer.y - this.centerY;
    // Джойстик ловит только касания, начатые на его основании: кнопки
    // «Огонь»/«Щит»/пауза и остальной экран продолжают работать как раньше.
    if (Math.hypot(dx, dy) > BASE_RADIUS + GRAB_PADDING) {
      return;
    }
    this.pointerId = pointer.id;
    this.applyKnob(dx, dy);
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.pointerId !== pointer.id) {
      return;
    }
    this.applyKnob(pointer.x - this.centerX, pointer.y - this.centerY);
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.pointerId !== pointer.id) {
      return;
    }
    this.pointerId = null;
    this.directionValue.x = 0;
    this.directionValue.y = 0;
    this.knob.setPosition(this.centerX, this.centerY);
  }

  /** Ставит ручку к пальцу (в пределах основания) и обновляет направление. */
  private applyKnob(dx: number, dy: number): void {
    const distance = Math.hypot(dx, dy);
    const clamped = Math.min(distance, this.maxTravel);
    const angle = distance > 0 ? Math.atan2(dy, dx) : 0;
    this.knob.setPosition(
      this.centerX + Math.cos(angle) * clamped,
      this.centerY + Math.sin(angle) * clamped,
    );

    // Мёртвая зона: маленькое отклонение не двигает дракона.
    if (distance <= this.maxTravel * DEAD_ZONE) {
      this.directionValue.x = 0;
      this.directionValue.y = 0;
      return;
    }
    // Направление нормализовано: за мёртвой зоной дракон летит с полной
    // скоростью в сторону наклона ручки (правила — как у клавиатуры).
    this.directionValue.x = dx / distance;
    this.directionValue.y = dy / distance;
  }
}