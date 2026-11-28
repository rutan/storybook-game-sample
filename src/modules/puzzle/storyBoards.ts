import type { BlockColor } from './models/Board';

/** このマスをクリックすると10連鎖する。 */
export const tenChain = { seed: 9405, x: 1, y: 2 };

/** 左上から右下まで、赤（0）が階段状につながる。 */
export const bigGroupBoard: BlockColor[][] = [
  [0, 0, 2, 4, 2],
  [3, 0, 0, 1, 3],
  [4, 2, 0, 0, 4],
  [1, 3, 1, 0, 0],
  [2, 4, 2, 4, 0],
];
