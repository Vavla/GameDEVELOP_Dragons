import Phaser from 'phaser';

/** Ширина полосы прогресса (пикселей). */
const BAR_WIDTH = 320;

/** Высота полосы прогресса (пикселей). */
const BAR_HEIGHT = 18;

/** Глубина отрисовки: выше всех игровых и UI-слоёв. */
const BAR_DEPTH = 100;

/**
 * Показывает поверх сцены прогресс-бар загрузки и убирает его после завершения
 * загрузчика. Подписывается на события `load` текущей сцены: если очередь пуста,
 * COMPLETE приходит сразу и бар исчезает, поэтому вызов безопасен всегда.
 */
export function attachLoadingBar(scene: Phaser.Scene): void {
  const { width, height } = scene.scale;
  const left = width / 2 - BAR_WIDTH / 2;
  const centerY = height / 2;

  const dim = scene.add
    .rectangle(width / 2, centerY, width, height, 0x000000, 0.65)
    .setDepth(BAR_DEPTH);
  const track = scene.add
    .rectangle(width / 2, centerY, BAR_WIDTH, BAR_HEIGHT, 0x1e293b)
    .setStrokeStyle(1, 0xfacc15)
    .setDepth(BAR_DEPTH + 1);
  const fill = scene.add
    .rectangle(left, centerY, 0, BAR_HEIGHT - 4, 0xfacc15)
    .setOrigin(0, 0.5)
    .setDepth(BAR_DEPTH + 2);
  const label = scene.add
    .text(width / 2, centerY - 28, 'Загрузка… 0%', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      color: '#ffffff',
    })
    .setOrigin(0.5)
    .setDepth(BAR_DEPTH + 1);

  const onProgress = (value: number): void => {
    fill.setSize(BAR_WIDTH * value, BAR_HEIGHT - 4);
    label.setText(`Загрузка… ${Math.round(value * 100)}%`);
  };
  const onComplete = (): void => {
    scene.load.off(Phaser.Loader.Events.PROGRESS, onProgress);
    dim.destroy();
    track.destroy();
    fill.destroy();
    label.destroy();
  };

  scene.load.on(Phaser.Loader.Events.PROGRESS, onProgress);
  scene.load.once(Phaser.Loader.Events.COMPLETE, onComplete);
}