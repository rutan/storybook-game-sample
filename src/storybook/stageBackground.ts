import { Graphics, Sprite } from 'pixi.js';
import { COLORS, type GameContext, SCREEN_HEIGHT, SCREEN_WIDTH } from '$share';

export type StageBackground = 'game' | 'checker' | 'plain';

export function createStageBackground(type: StageBackground, context: GameContext) {
  switch (type) {
    case 'game':
      return new Sprite({
        texture: context.assets['back'],
        anchor: 0.5,
        x: SCREEN_WIDTH / 2,
        y: SCREEN_HEIGHT / 2,
      });
    case 'checker': {
      const size = 25;
      const g = new Graphics().rect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT).fill(0x8a8a8a);
      for (let y = 0; y < SCREEN_HEIGHT / size; y++) {
        for (let x = 0; x < SCREEN_WIDTH / size; x++) {
          if ((x + y) % 2 === 0) g.rect(x * size, y * size, size, size).fill(0xb0b0b0);
        }
      }
      return g;
    }
    case 'plain':
      return new Graphics().rect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT).fill(COLORS.background);
  }
}
