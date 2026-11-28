/** 少し行き過ぎてから戻る。@rutan/frame-tween にないので用意する */
export const easeOutBack = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
