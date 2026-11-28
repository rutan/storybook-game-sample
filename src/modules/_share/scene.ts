import { Container } from 'pixi.js';
import type { GameContext } from './context';

export class BaseScene extends Container {
  protected context: GameContext;

  constructor(context: GameContext) {
    super();
    this.context = context;
  }
}
