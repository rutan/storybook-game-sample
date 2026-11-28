import { Container, FillGradient, Graphics, TextStyle, type ContainerOptions } from 'pixi.js';
import { COLORS, RAINBOW_COLORS } from '$share/constants';
import { createText, onTick } from '$share/functions';
import type { GameContext } from '../../../_share/context';

export interface TitleLogoSpriteOptions extends ContainerOptions {
  context: GameContext;
}

export class TitleLogoSprite extends Container {
  private _context: GameContext;
  private _container: Container;

  private _gradient!: FillGradient;

  constructor(options: TitleLogoSpriteOptions) {
    super(options);
    this._context = options.context;

    this._container = new Container();
    this.addChild(this._container);

    this._createGradient();
    this._createBorder();
    this._createSubTitle();
    this._createMainTitle();

    let elapsed = 0;
    onTick(this, this._context.app, (ticker) => {
      elapsed += ticker.deltaMS;
      this._container.scale.set(1 + Math.sin(elapsed / 500) * 0.03);
    });
  }

  private _createGradient() {
    this._gradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 1, y: 0 },
      colorStops: RAINBOW_COLORS.map((color, i, arr) => ({
        color: color,
        offset: i / (arr.length - 1),
      })),
      textureSpace: 'local',
    });
  }

  private _createMainTitle() {
    const { backText, frontText } = this._createOutlineText('Pochitto Block!', {
      y: -20,
      fontSize: 70,
    });
    this._container.addChild(backText);
    this._container.addChild(frontText);
  }

  private _createSubTitle() {
    const { backText, frontText } = this._createOutlineText('- Puzzle Game Example -', {
      y: 50,
      fontSize: 24,
      innerStrokeWidth: 2,
      outerStrokeWidth: 8,
    });
    this._container.addChild(backText);
    this._container.addChild(frontText);
  }

  private _createBorder() {
    const width = 540;
    const height = 4;

    const backBorder = new Graphics()
      .roundRect(-width / 2, -height / 2, width, height, 4)
      .stroke({ width: 12, color: COLORS.outline });

    const frontBorder = new Graphics()
      .roundRect(-width / 2, -height / 2, width, height, 4)
      .stroke({ width: 4, color: '#ffffff' })
      .fill(this._gradient);

    backBorder.y = frontBorder.y = 26;

    this._container.addChild(backBorder);
    this._container.addChild(frontBorder);
  }

  private _createOutlineText(
    text: string,
    options: {
      fontSize: number;
      y?: number;
      innerStrokeWidth?: number;
      outerStrokeWidth?: number;
    },
  ) {
    const baseStyle = {
      fontSize: options.fontSize,
      stroke: {
        join: 'round',
      },
      fill: this._gradient,
    } satisfies Partial<TextStyle>;

    const backText = createText(text, {
      ...baseStyle,
      stroke: {
        ...baseStyle.stroke,
        color: COLORS.outline,
        width: options.outerStrokeWidth ?? 14,
      },
    });
    backText.y = options.y ?? 0;
    backText.anchor.set(0.5);

    const frontText = createText(text, {
      ...baseStyle,
      stroke: {
        ...baseStyle.stroke,
        color: '#ffffff',
        width: options.innerStrokeWidth ?? 4,
      },
    });
    frontText.y = options.y ?? 0;
    frontText.anchor.set(0.5);

    return { backText, frontText };
  }
}
