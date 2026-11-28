import { Container, type ContainerOptions, Graphics } from 'pixi.js';
import { BUTTON_VARIANTS, type ButtonVariant, COLORS } from '../../constants';
import type { GameContext } from '../../context';
import { createText } from '../../functions';

export interface ButtonSpriteOptions extends ContainerOptions {
  context: GameContext;
  label: string;
  width?: number;
  height?: number;
  variant?: ButtonVariant;
  disabled?: boolean;
  onClick?: () => void;
}

const OUTLINE_WIDTH = 4;

/**
 * ボタン用。ボタンの中心が座標原点。
 */
export class ButtonSprite extends Container {
  private _context: GameContext;
  private _graphics = new Graphics();
  private _width: number;
  private _height: number;
  private _depth: number;
  private _variant: ButtonVariant;
  private _disabled: boolean;
  private _hovered = false;
  private _pressed = false;
  private _label;

  constructor(options: ButtonSpriteOptions) {
    const { context, label, width, height, variant, disabled, onClick, ...containerOptions } = options;
    super(containerOptions);
    this._context = context;
    this._width = width ?? 240;
    this._height = height ?? 64;
    this._depth = Math.round(this._height / 10);
    this._variant = variant ?? 'primary';
    this._disabled = disabled ?? false;
    this._label = createText(label, { fontSize: Math.round(this._height * 0.4) });

    this._fitLabel();
    this.addChild(this._graphics, this._label);

    this.eventMode = 'static';
    this.on('pointerover', () => this._setState({ hovered: true }));
    this.on('pointerout', () => this._setState({ hovered: false, pressed: false }));
    this.on('pointerdown', () => this._setState({ pressed: true }));
    this.on('pointerup', () => this._setState({ pressed: false }));
    this.on('pointerupoutside', () => this._setState({ pressed: false }));
    this.on('pointertap', () => {
      if (this._disabled) return;
      this._context.managers.audio.resume();
      this._context.managers.audio.playSe('button');
      onClick?.();
    });

    this._redraw();
  }

  set label(value: string) {
    if (this._label.text === value) return;
    this._label.text = value;
    this._fitLabel();
  }

  set disabled(value: boolean) {
    if (this._disabled === value) return;
    this._disabled = value;
    this._redraw();
  }

  private _fitLabel() {
    this._label.scale.set(1);
    this._label.scale.set(Math.min(1, (this._width - 24) / this._label.width));
  }

  private _setState(state: { hovered?: boolean; pressed?: boolean }) {
    this._hovered = state.hovered ?? this._hovered;
    this._pressed = state.pressed ?? this._pressed;
    this._redraw();
  }

  private _redraw() {
    const w = this._width;
    const h = this._height;
    const r = h / 2;
    const { face, side } = BUTTON_VARIANTS[this._disabled ? 'disabled' : this._variant];

    // 押している間は表面を厚みの分だけ沈める
    const sink = !this._disabled && this._pressed ? this._depth : 0;
    const top = -h / 2 - this._depth / 2 + sink;
    const outline = { width: OUTLINE_WIDTH, color: COLORS.outline };

    this._graphics
      .clear()
      // 厚み
      .roundRect(-w / 2, -h / 2 + this._depth / 2, w, h, r)
      .fill(side)
      .stroke(outline)
      // 表面
      .roundRect(-w / 2, top, w, h, r)
      .fill(face)
      .stroke(outline)
      // つや
      .roundRect(-w / 2 + r * 0.5, top + h * 0.1, w - r, h * 0.3, h * 0.15)
      .fill({ color: 0xffffff, alpha: 0.3 });

    this.scale.set(!this._disabled && this._hovered && !this._pressed ? 1.04 : 1);
    this._label.y = top + h / 2;
    this._label.alpha = this._disabled ? 0.6 : 1;
    this.cursor = this._disabled ? 'default' : 'pointer';
  }
}
