import { type Application, Container } from 'pixi.js';
import { onTick } from '$share';

export function createLoopStory(app: Application, intervalMs: number, play: (layer: Container) => void) {
  const layer = new Container();
  layer.eventMode = 'static';
  layer.hitArea = app.screen;
  layer.on('pointertap', () => play(layer));
  let elapsed = 0;
  onTick(layer, app, ({ deltaMS }) => {
    elapsed += deltaMS;
    if (elapsed >= intervalMs) {
      elapsed %= intervalMs;
      play(layer);
    }
  });
  play(layer);
  return layer;
}
