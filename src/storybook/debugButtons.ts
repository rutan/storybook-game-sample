import { Container, Graphics, Text } from 'pixi.js';

export interface DebugButton {
  label: string;
  onClick: () => void;
}

/**
 * Storybook用のデバッグボタン
 */
export function createDebugButtons(buttons: DebugButton[], { x = 12, y = 12 }: { x?: number; y?: number } = {}) {
  const container = new Container({ x, y });
  buttons.forEach(({ label, onClick }, i) => {
    const button = new Container({ y: i * 44 });
    const text = new Text({ text: label, style: { fill: 0xffffff, fontSize: 16, fontFamily: 'sans-serif' } });
    text.position.set(12, 8);
    button.addChild(
      new Graphics()
        .roundRect(0, 0, Math.max(140, text.width + 24), 36, 6)
        .fill({ color: 0x000000, alpha: 0.6 })
        .stroke({ width: 1, color: 0xffffff, alpha: 0.6 }),
      text,
    );
    button.eventMode = 'static';
    button.cursor = 'pointer';
    button.on('pointertap', onClick);
    container.addChild(button);
  });
  return container;
}
