import { Container, type ContainerOptions, Graphics, Text } from 'pixi.js';
import { onTick, COLORS, createText, type GameContext } from '$share';

export interface TimeGaugeSpriteOptions extends ContainerOptions {
  context: GameContext;
  limit: number;
  remaining?: number;
  warningAt?: number;
  height?: number;
}

const WIDTH = 36;
const PADDING = 5;

/**
 * 残り時間ゲージ。
 * ゲージ本体の下端の中央が座標の原点。
 */
export class TimeGaugeSprite extends Container {
  private _limit: number;
  private _remaining: number;
  private _warningAt: number;
  private _height: number;
  private _bar!: Graphics;
  private _label!: Text;
  private _elapsedMs = 0;

  constructor(options: TimeGaugeSpriteOptions) {
    const { context, limit, remaining, warningAt, height, ...containerOptions } = options;
    super(containerOptions);
    this._limit = limit;
    this._remaining = remaining ?? limit;
    this._warningAt = warningAt ?? 10;
    this._height = height ?? 300;

    this._createFrame();
    this._createBar();
    this._createLabel();

    onTick(this, context.app, ({ deltaMS }) => this._blink(deltaMS));

    this._redraw();
  }

  private _createFrame() {
    const outerWidth = WIDTH + PADDING * 2;
    const outerHeight = this._height + PADDING * 2;
    const graphics = new Graphics()
      .roundRect(-outerWidth / 2, -outerHeight + PADDING + 6, outerWidth, outerHeight, outerWidth / 2)
      .fill({ color: COLORS.outline, alpha: 0.4 })
      .roundRect(-outerWidth / 2, -outerHeight + PADDING, outerWidth, outerHeight, outerWidth / 2)
      .fill(COLORS.outline)
      .stroke({ width: 4, color: COLORS.outline });

    this.addChild(graphics);
  }

  private _createBar() {
    this._bar = new Graphics();
    this.addChild(this._bar);
  }

  private _createLabel() {
    const limitLabel = createText('のこり', { fontSize: 18 });
    limitLabel.y = -this._height - 28;
    this.addChild(limitLabel);

    this._label = createText('', { fontSize: 30 });
    this._label.y = 32;
    this.addChild(this._label);
  }

  get remaining() {
    return this._remaining;
  }

  set remaining(value: number) {
    this._remaining = Math.max(0, value);
    this._redraw();
  }

  private get _warning() {
    return this._remaining <= this._warningAt;
  }

  private _blink(deltaMs: number) {
    this._elapsedMs = (this._elapsedMs + deltaMs) % 500;

    // 残りわずかのときは点滅させる
    this._bar.alpha = this._remaining > 0 && this._warning && this._elapsedMs < 250 ? 0.5 : 1;
  }

  private _barColor(rate: number) {
    if (this._warning) return COLORS.danger;
    return rate > 0.5 ? COLORS.safe : COLORS.accent;
  }

  private _redraw() {
    const rate = this._limit > 0 ? Math.min(1, this._remaining / this._limit) : 0;
    const h = this._height * rate;
    this._bar.clear();

    if (h > 0) {
      this._bar
        .roundRect(-WIDTH / 2, -h, WIDTH, h, Math.min(WIDTH / 2, h / 2))
        .fill(this._barColor(rate))
        // つや
        .roundRect(-WIDTH / 2 + 6, -h + 6, 8, Math.max(0, h - 12), 4)
        .fill({ color: 0xffffff, alpha: 0.35 });
    }

    this._label.text = String(Math.ceil(this._remaining));
    this._label.style.fill = this._warning ? COLORS.danger : COLORS.text;
  }
}
