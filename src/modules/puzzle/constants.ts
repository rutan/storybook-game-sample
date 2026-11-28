import { BLOCK_COLORS } from '$share/constants';
export { BLOCK_COLORS, type BlockColor } from '$share/constants';

export const BLOCK_SIZE = 80;
export const BOARD_COLS = 5;
export const BOARD_ROWS = 5;
export const COLOR_COUNT = BLOCK_COLORS.length;
export const BLOCK_TINTS = [0xff5e50, 0x3d9be0, 0x3cc77a, 0xf5c932, 0xa978c9] as const;
