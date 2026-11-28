import { Text, type TextStyleOptions } from 'pixi.js';
import { COLORS, FONT_FAMILY } from '../constants';

/**
 * - outline: 白文字 + 紺の縁取り。背景の上に直接置く文字
 * - panel: 紺の文字、縁取りなし。パネルの上に置く文字
 */
export type TextVariant = 'outline' | 'panel';

export interface CreateTextStyle extends TextStyleOptions {
  variant?: TextVariant;
}

export function createText(text: string, style: CreateTextStyle = {}) {
  const { variant = 'outline', ...options } = style;
  const fontSize = typeof options.fontSize === 'number' ? options.fontSize : 24;
  const variantStyle: TextStyleOptions =
    variant === 'outline'
      ? { fill: COLORS.text, stroke: { color: COLORS.outline, width: Math.round(fontSize / 6) + 2, join: 'round' } }
      : { fill: COLORS.textOnPanel };
  const label = new Text({
    text,
    style: { fontFamily: FONT_FAMILY, fontSize, fontWeight: 'bold', ...variantStyle, ...options },
  });
  label.anchor.set(0.5);
  return label;
}
