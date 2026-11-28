import { createTween, easeOutQuad, Group } from '@rutan/frame-tween';
import { Container, type ContainerOptions, type Text } from 'pixi.js';
import { COLORS, createText, type GameContext, onFrame, PanelSprite } from '$share';

export interface ScoreSpriteOptions extends ContainerOptions {
  context: GameContext;
  label?: string;
  score?: number;
}

const WIDTH = 168;
const HEIGHT = 102;

/**
 * スコア表示パネル。
 * 中央が座標原点となる。
 */
export class ScoreSprite extends Container {
  private _score: number;
  private _group = new Group();
  private _counter: { value: number };
  private _valueText!: Text;

  constructor(options: ScoreSpriteOptions) {
    const { context, score, label, ...containerOptions } = options;
    super(containerOptions);
    this._score = score ?? 0;
    this._counter = { value: this._score };

    this._createPanel();
    this._createLabel(label);
    this._createValueText();
    this._setValueText(this._score);

    onFrame(this, context.app, () => this._group.update());
  }

  private _createPanel() {
    const panel = new PanelSprite({
      width: WIDTH,
      height: HEIGHT,
    });
    this.addChild(panel);
  }

  private _createLabel(labelText?: string) {
    const label = createText(labelText ?? 'スコア', {
      variant: 'panel',
      fontSize: 16,
      fill: COLORS.textOnPanelSub,
    });
    label.y = -22;
    this.addChild(label);
  }

  private _createValueText() {
    this._valueText = createText('', { fontSize: 40, fill: COLORS.accent });
    this._valueText.y = 12;
    this.addChild(this._valueText);
  }

  get score() {
    return this._score;
  }

  set score(value: number) {
    this._group.clear();
    this._score = value;

    createTween(this._counter, this._group)
      .to({ value }, 27, easeOutQuad)
      .addUpdateListener(() => this._setValueText(Math.round(this._counter.value)))
      .start();
  }

  private _setValueText(value: number) {
    this._valueText.text = String(value);
    this._valueText.scale.set(1);
    this._valueText.scale.set(Math.min(1, (WIDTH - 32) / this._valueText.width));
  }
}
