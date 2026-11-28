import { createTween, Group } from '@rutan/frame-tween';
import { type Application, Container, Sprite, type Texture } from 'pixi.js';
import { onFrame } from '$share';

interface FlyTarget {
  texture: Texture;
  x: number;
  y: number;
}

interface FlyEffectProps {
  app: Application;
  layer: Container;
  targets: FlyTarget[];
  size: number;
  onComplete?: () => void;
}

export function playFlyEffect({ app, layer, targets, size, onComplete }: FlyEffectProps) {
  if (targets.length === 0) {
    onComplete?.();
    return;
  }

  const effect = new Container();
  layer.addChild(effect);

  const group = new Group();
  const flightFrames = 36;
  const staggerFrames = 2;
  targets.forEach(({ texture, x, y }, index) => {
    const sprite = new Sprite({ texture, anchor: 0.5, x, y });
    sprite.setSize(size);
    effect.addChild(sprite);

    const direction = index % 2 === 0 ? 1 : -1;
    const dx = direction * (120 + Math.random() * 180);
    const rotation = direction * Math.PI * 3;
    const progress = { t: 0 };
    const tween = createTween(progress, group);
    if (index > 0) tween.wait(index * staggerFrames);
    tween
      .to({ t: 1 }, flightFrames)
      .addUpdateListener(() => {
        const { t } = progress;
        sprite.position.set(x + dx * t, y - 480 * t + 900 * t * t);
        sprite.rotation = rotation * t;
        sprite.alpha = 1 - t * t;
      })
      .start();
  });

  onFrame(effect, app, () => {
    group.update();
    if (group.length === 0) {
      effect.destroy({ children: true });
      onComplete?.();
    }
  });
}
