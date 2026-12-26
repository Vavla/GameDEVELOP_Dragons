import Phaser from 'phaser';
import { LAYOUT } from './layout';
import { GameScene } from './GameScene';
import { IntroScene } from './IntroScene';
import { MenuScene } from './MenuScene';
import { ShopScene } from './ShopScene';

export function createGame(parent: string): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width: LAYOUT.width,
    height: LAYOUT.height,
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
