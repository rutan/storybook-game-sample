import { createTween, easeOutQuad, Group } from '@rutan/frame-tween';
import { Container, type ContainerOptions, Graphics } from 'pixi.js';
import {
  ButtonSprite,
  COLORS,
  createText,
  easeOutBack,
  Emitter,
  type GameContext,
  onFrame,
  PanelSprite,
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
} from '$share';

export interface ResultSpriteOptions extends ContainerOptions {
  context: GameContext;
  score: number;
  bestScore: number;
  maxChain: number;
  isNewRecord: boolean;
}

export type ResultSpriteEvents = ResultSpriteRetryEvent | ResultSpriteToTitleEvent;

export interface ResultSpriteRetryEvent {
  type: 'retry';
}

export interface ResultSpriteToTitleEvent {
  type: 'toTitle';
}

export class ResultSprite extends Container {
  private _emitter = new Emitter<ResultSpriteEvents>();
  private _group = new Group();
  private _panel: PanelSprite;
  private _badge?: Container;

  constructor(options: ResultSpriteOptions) {
    const { context, score, bestScore, maxChain, isNewRecord, ...containerOptions } = options;
    super(containerOptions);
    this._createCover();
    this._panel = new PanelSprite({
      width: 520,
      height: 360,
      title: 'リザルト',
      x: SCREEN_WIDTH / 2,
      y: SCREEN_HEIGHT / 2,
    });
    this.addChild(this._panel);
    this._createScores(score, bestScore, maxChain);
    if (isNewRecord) this._createBadge();
    this._createButtons(context);

    onFrame(this, context.app, () => this._group.update());
  }

  get listener() {
    return this._emitter.listener;
  }

  private _createCover() {
    const cover = new Graphics().rect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT).fill({
      color: COLORS.outline,
      alpha: 0.6,
    });
    cover.eventMode = 'static';
    this.addChild(cover);
  }

  private _createScores(score: number, bestScore: number, maxChain: number) {
    const label = createText('スコア', {
      variant: 'panel',
      fontSize: 20,
      fill: COLORS.textOnPanelSub,
    });
    label.y = -115;

    const scoreText = createText(String(score), {
      fontSize: 72,
      fill: COLORS.accent,
    });
    scoreText.y = -62;
    scoreText.scale.set(Math.min(1, 320 / scoreText.width));

    const stats = new Graphics().roundRect(-200, -8, 400, 70, 16).fill(COLORS.panelInner);
    this._panel.addChild(label, scoreText, stats);
    this._createStat('ベスト', String(bestScore), -100);
    this._createStat('最大連鎖', String(maxChain), 100);
  }

  private _createStat(label: string, value: string, x: number) {
    const labelText = createText(label, {
      variant: 'panel',
      fontSize: 16,
      fill: COLORS.textOnPanelSub,
    });
    labelText.position.set(x, 10);
    const valueText = createText(value, {
      variant: 'panel',
      fontSize: 28,
    });
    valueText.position.set(x, 40);
    this._panel.addChild(labelText, valueText);
  }

  /** パネルの右上に貼るステッカー */
  private _createBadge() {
    const text = createText('NEW RECORD!', {
      fontSize: 22,
    });
    const w = text.width + 36;
    const h = 40;
    const depth = 4;
    const outline = { width: 4, color: COLORS.outline };
    this._badge = new Container({
      x: 195,
      y: -128,
      rotation: 0.12,
    });
    this._badge.addChild(
      new Graphics()
        .roundRect(-w / 2, -h / 2 + depth, w, h, h / 2)
        .fill(COLORS.highlightSide)
        .stroke(outline)
        .roundRect(-w / 2, -h / 2, w, h, h / 2)
        .fill(COLORS.highlight)
        .stroke(outline),
      text,
    );
    this._panel.addChild(this._badge);
  }

  private _createButtons(context: GameContext) {
    this._panel.addChild(
      new ButtonSprite({
        context,
        label: 'もう一度',
        width: 200,
        y: 120,
        x: -110,
        onClick: () => this._emitter.emit({ type: 'retry' }),
      }),
      new ButtonSprite({
        context,
        label: 'タイトルへ',
        width: 200,
        y: 120,
        x: 110,
        variant: 'secondary',
        onClick: () => this._emitter.emit({ type: 'toTitle' }),
      }),
    );
  }

  start() {
    this._group.clear();
    const y = SCREEN_HEIGHT / 2;
    createTween(this._panel, this._group)
      .set({ alpha: 0, y: y + 40 })
      .to({ alpha: 1, y }, 16, easeOutQuad)
      .start();

    if (this._badge) {
      createTween(this._badge.scale, this._group)
        .set({ x: 0, y: 0 })
        .wait(20)
        .to({ x: 1, y: 1 }, 16, easeOutBack)
        .start();
    }
  }

  override destroy(options?: Parameters<Container['destroy']>[0]) {
    this._emitter.clear();
    super.destroy(options);
  }
}
