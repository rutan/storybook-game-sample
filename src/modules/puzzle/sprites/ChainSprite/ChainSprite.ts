import { createTween, easeOutQuad, Group } from '@rutan/frame-tween';
import { Container, type ContainerOptions, FillGradient, Sprite, type TextStyleOptions } from 'pixi.js';
import {
  COLORS,
  createText,
  easeOutBack,
  type GameContext,
  onFrame,
  RAINBOW_COLORS,
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
} from '$share';

export interface ChainSpriteOptions extends ContainerOptions {
  context: GameContext;
}

export const MIN_CHAIN_TO_SHOW = 2;

interface ChainLevel {
  fontSize: number;
  fill: TextStyleOptions['fill'];
  sparkle: boolean;
}

interface Popup {
  group: Group;
  gradient?: FillGradient;
}

/**
 * 連鎖数の表示
 */
export class ChainSprite extends Container {
  private _context: GameContext;
  private _popups = new Map<Container, Popup>();

  constructor(options: ChainSpriteOptions) {
    const { context, ...containerOptions } = options;
    super(containerOptions);
    this._context = context;

    onFrame(this, context.app, () => {
      for (const [popup, { group }] of this._popups) {
        group.update();
        if (group.length === 0) this._removePopup(popup);
      }
    });
  }

  show(chain: number, x: number, y: number) {
    if (chain < MIN_CHAIN_TO_SHOW) return;

    for (const [popup, { group }] of this._popups) {
      group.clear();
      createTween(popup, group).to({ alpha: 0 }, 6).start();
    }

    const level = this._level(chain);
    const popup = this._createPopup(chain, level);

    // 端で見切れないように
    const marginX = popup.width / 2 + 8;
    const marginY = popup.height / 2 + 8;
    const showX = Math.min(Math.max(x, marginX), SCREEN_WIDTH - marginX);
    const showY = Math.min(Math.max(y, marginY), SCREEN_HEIGHT - marginY);
    popup.position.set(showX, showY);
    this.addChild(popup);

    const group = new Group();
    this._popups.set(popup, {
      group,
      gradient: level.fill instanceof FillGradient ? level.fill : undefined,
    });
    createTween(popup.scale, group).set({ x: 0, y: 0 }).to({ x: 1, y: 1 }, 14, easeOutBack).start();
    createTween(popup, group)
      .wait(40)
      .to({ y: showY - 40, alpha: 0 }, 20, easeOutQuad)
      .start();
    if (level.sparkle) this._playSparkles(popup, group);
  }

  private _level(chain: number): ChainLevel {
    if (chain >= 7) return { fontSize: 60, fill: this._rainbow(), sparkle: true };
    if (chain >= 4) return { fontSize: 52, fill: COLORS.accent, sparkle: false };
    return { fontSize: 44, fill: COLORS.text, sparkle: false };
  }

  private _rainbow() {
    return new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 1, y: 0 },
      colorStops: RAINBOW_COLORS.map((color, i, arr) => ({ offset: i / (arr.length - 1), color })),
      textureSpace: 'local',
    });
  }

  private _createPopup(chain: number, { fontSize, fill }: ChainLevel) {
    const popup = new Container();
    const value = createText(String(chain), { fontSize, fill });
    const label = createText('Chain!', { fontSize: Math.round(fontSize * 0.5), fill });
    value.anchor.set(0, 1);
    label.anchor.set(0, 1);

    const gap = 4;
    const left = -(value.width + gap + label.width) / 2;
    const bottom = value.height / 2;
    value.position.set(left, bottom);
    label.position.set(left + value.width + gap, bottom - fontSize * 0.08);
    popup.addChild(value, label);
    return popup;
  }

  private _playSparkles(popup: Container, group: Group) {
    const count = 10;
    for (let i = 0; i < count; i++) {
      const sparkle = new Sprite({
        texture: this._context.assets['effects/sparkle'],
        anchor: 0.5,
        tint: RAINBOW_COLORS[i % RAINBOW_COLORS.length],
      });
      sparkle.setSize(28);
      popup.addChildAt(sparkle, 0);

      const angle = (Math.PI * 2 * i) / count;
      const distance = 70 + Math.random() * 30;
      createTween(sparkle, group)
        .to({ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance * 0.6, rotation: Math.PI }, 30, easeOutQuad)
        .to({ alpha: 0 }, 10)
        .start();
    }
  }

  private _removePopup(popup: Container) {
    this._popups.get(popup)?.gradient?.destroy();
    this._popups.delete(popup);
    popup.destroy({ children: true });
  }

  override destroy(options?: Parameters<Container['destroy']>[0]) {
    for (const popup of this._popups.keys()) this._removePopup(popup);
    super.destroy(options);
  }
}
