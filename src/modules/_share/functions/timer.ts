import type { Application, Container, Ticker } from 'pixi.js';
import { FRAME_DURATION } from '$share/constants';

export function onTick(owner: Container, app: Application, update: (ticker: Ticker) => void) {
  app.ticker.add(update);
  owner.once('destroyed', () => app.ticker?.remove(update));
}

export function onFrame(owner: Container, app: Application, update: () => void) {
  let elapsedMs = 0;
  onTick(owner, app, (ticker) => {
    elapsedMs += ticker.deltaMS;
    // 小数のミリ秒を足し引きした誤差で、ちょうど1フレームの更新が遅れるのを防ぐ
    while (elapsedMs + 1e-9 >= FRAME_DURATION && !owner.destroyed) {
      elapsedMs -= FRAME_DURATION;
      update();
    }
  });
}

export function wait(owner: Container, app: Application, durationMs: number) {
  return new Promise<void>((resolve) => {
    let elapsed = 0;
    const finish = () => {
      app.ticker?.remove(update);
      owner.off('destroyed', finish);
      resolve();
    };
    const update = ({ deltaMS }: Ticker) => {
      elapsed += deltaMS;
      if (elapsed < durationMs) return;
      finish();
    };
    owner.once('destroyed', finish);
    app.ticker.add(update);
  });
}
