import { ColorMatrixFilter, Sprite, type SpriteOptions } from 'pixi.js';
import type { GameContext } from '$share';
import { BLOCK_SIZE, type BlockColor } from '../../constants';

export interface BlockSpriteOptions extends Omit<SpriteOptions, 'texture'> {
  context: GameContext;
  color: BlockColor;
  highlighted?: boolean;
}

export class BlockSprite extends Sprite {
  private _colorMatrixFilter: ColorMatrixFilter;

  constructor(options: BlockSpriteOptions) {
    const { context, color, highlighted, ...spriteOptions } = options;
    super({ anchor: 0.5, ...spriteOptions, texture: context.assets[`blocks/${color}`] });
    this.setSize(BLOCK_SIZE - 4);
    this._colorMatrixFilter = new ColorMatrixFilter();
    this.filters = [this._colorMatrixFilter];

    this.highlighted = highlighted ?? false;
  }

  set highlighted(value: boolean) {
    this._colorMatrixFilter.reset();
    if (value) {
      this._colorMatrixFilter.brightness(1.2, false);
    }
  }
}
