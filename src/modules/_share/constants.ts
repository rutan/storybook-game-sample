/** 画面の論理サイズ */
export const SCREEN_WIDTH = 800;
export const SCREEN_HEIGHT = 450;
export const FPS = 60;
export const FRAME_DURATION = 1000 / FPS;

export const COLORS = {
  background: 0x1b2440,
  outline: 0x1c1c45,
  text: 0xffffff,
  textOnPanel: 0x1c1c45,
  textOnPanelSub: 0x6a6c96,
  panel: 0xfff8ec,
  panelInner: 0xf1e6d2,
  accent: 0xffd84d,
  highlight: 0xff7a9c,
  highlightSide: 0xc4466a,
  danger: 0xff5e5e,
  safe: 0x58d68d,
} as const;

export const BUTTON_VARIANTS = {
  primary: { face: 0xff8a5c, side: 0xc4532c },
  secondary: { face: 0x5dade2, side: 0x2e6f9e },
  tertiary: { face: 0xbb8fce, side: 0x7d4f94 },
  disabled: { face: 0xb8bccb, side: 0x7f8396 },
} as const;
export type ButtonVariant = Exclude<keyof typeof BUTTON_VARIANTS, 'disabled'>;

export const FONT_FAMILY = ['"M PLUS Rounded 1c"', 'sans-serif'];

export const BLOCK_COLORS = ['red', 'blue', 'green', 'yellow', 'purple'] as const;
export type BlockColor = (typeof BLOCK_COLORS)[number];

export const RAINBOW_COLORS = ['#ff7a9c', '#ffd84d', '#a0f868', '#70f8e8', '#7d9cff'];
