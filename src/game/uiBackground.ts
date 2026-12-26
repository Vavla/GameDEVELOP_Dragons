import Phaser from 'phaser';

/**
 * Вписывает фоновую картинку в экран целиком («contain»), поэтому она видна
 * на любом экране без обрезки. Поля по краям заливаются сплошным цветом.
 * Общий фон стартового экрана и вступления.
 */
export function addContainBackground(
  scene: Phaser.Scene,
  textureKey: string,
  fillColor: string,
): Phaser.GameObjects.Image {
  scene.cameras.main.setBackgroundColor(fillColor);

  const { width, height } = scene.scale;
  const background = scene.add.image(width / 2, height / 2, textureKey);
  background.setScale(Math.min(width / background.width, height / background.height));
  return background;
}
