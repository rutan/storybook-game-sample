import { createTween, easeOutQuad, Group } from '@rutan/frame-tween';
import { type Application, Container, Sprite, type Texture } from 'pixi.js';
import { onFrame } from '$share';

interface VanishEffectProps {
  app: Application;
  layer: Container;
  blockTexture: Texture;
  particleTexture: Texture;
  tint: number;
  x: number;
  y: number;
  size: number;
}

export function playVanishEffect({ app, layer, blockTexture, particleTexture, tint, x, y, size }: VanishEffectProps) {
  const effect = new Container({ x, y });
  layer.addChild(effect);

  const block = new Sprite({ texture: blockTexture, anchor: 0.5, blendMode: 'add' });
  block.setSize(size);
  effect.addChild(block);

  const group = new Group();
  const flashFrames = 10;
  createTween(block, group)
    .to({ width: size * 0.8, height: size * 0.8 }, flashFrames, easeOutQuad)
    .to({ width: size * 1.8, height: size * 1.8, alpha: 0 }, flashFrames, easeOutQuad)
    .start();

  const particleCount = 16;
  for (let i = 0; i < particleCount; i++) {
    const sprite = new Sprite({ texture: particleTexture, anchor: 0.5, tint, blendMode: 'add' });
    effect.addChild(sprite);

    const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.4;
    const distance = 10 + Math.random() * 80;
    createTween(sprite, group)
      .wait(flashFrames)
      .to({ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, alpha: 0 }, 20, easeOutQuad)
      .start();
    const size = Math.random() * 2.25 + 0.25;
    createTween(sprite.scale, group).set({ x: 0, y: 0 }).to({ x: size, y: size }, 20, easeOutQuad).start();
  }

  onFrame(effect, app, () => {
    group.update();
    if (group.length === 0) effect.destroy({ children: true });
  });
}
