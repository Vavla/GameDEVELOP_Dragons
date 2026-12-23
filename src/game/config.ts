import Phaser from 'phaser';
import { GameScene } from './GameScene';
import { IntroScene } from './IntroScene';
import { MenuScene } from './MenuScene';
import { ShopScene } from './ShopScene';

export function createGame(parent: string): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width: 960,
    height: 640,
    backgroundColor: '#0f172a',
    scene: [IntroScene, MenuScene, GameScene, ShopScene],
    physics: {
      default: 'arcade',
      arcade: {
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
  };

  return new Phaser.Game(config);
}
