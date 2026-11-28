import { Container, type ContainerOptions, Graphics } from 'pixi.js';
import { BUTTON_VARIANTS, COLORS } from '../../constants';
import { createText } from '../../functions';

export interface PanelSpriteOptions extends ContainerOptions {
  width: number;
  height: number;
  title?: string;
}

const OUTLINE_WIDTH = 5;
const MAX_RADIUS = 28;

/**
 * 角丸パネル。
 * パネルの中心が座標原点。
 */
export class PanelSprite extends Container {
  constructor(options: PanelSpriteOptions) {
    const { width, height, title, ...containerOptions } = options;
    super(containerOptions);
    const left = -width / 2;
    const top = -height / 2;

    // MAX_RADIUS * 2 より小さいパネルでは角丸を小さく
    const radius = Math.min(MAX_RADIUS, Math.min(width, height) / 4);

    this.addChild(
      new Graphics()
        .roundRect(left, top + 8, width, height, radius)
        .fill({ color: COLORS.outline, alpha: 0.4 })
        .roundRect(left, top, width, height, radius)
        .fill(COLORS.panel)
        .stroke({ width: OUTLINE_WIDTH, color: COLORS.outline })
        // 内側の縁
        .roundRect(left + 10, top + 10, width - 20, height - 20, radius - 8)
        .stroke({ width: 4, color: COLORS.panelInner }),
    );
    if (title) this._createTitle(title, top);
  }

  private _createTitle(title: string, top: number) {
    const text = createText(title, { fontSize: 26 });
    const w = Math.max(200, text.width + 64);
    const h = 48;
    const { face, side } = BUTTON_VARIANTS.secondary;
    this.addChild(
      new Graphics()
        .roundRect(-w / 2, top - h / 2 + 4, w, h, h / 2)
        .fill(side)
        .stroke({ width: OUTLINE_WIDTH, color: COLORS.outline })
        .roundRect(-w / 2, top - h / 2, w, h, h / 2)
        .fill(face)
        .stroke({ width: OUTLINE_WIDTH, color: COLORS.outline }),
      Object.assign(text, { y: top }),
    );
  }
}
