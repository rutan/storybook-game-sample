import { FONT_FAMILY } from '../constants';

const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const KANA = Array.from({ length: 0x30ff - 0x3041 + 1 }, (_, i) => String.fromCharCode(0x3041 + i)).join('');
/** 画面に出す漢字と記号。新しい漢字を画面に出したら、ここにも足す */
const EXTRA = '設定効果音閉最大連鎖一度停止再生中前回自己　■▶×−';

/**
 * フォントを読み込む。
 * 日本語フォントは文字の範囲ごとにファイルが分かれていて、使う文字のファイルだけが読み込まれる。
 * PixiJS の Text は作った時点のフォントで描かれるので、Text を作る前に読み込んでおく
 */
export async function loadFonts() {
  await document.fonts.load(`bold 24px ${FONT_FAMILY[0]}`, ASCII + KANA + EXTRA);
}
