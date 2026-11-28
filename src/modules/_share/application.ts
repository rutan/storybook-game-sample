import { Application } from 'pixi.js';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from './constants';

export async function createApplication() {
  const app = new Application();
  await app.init({
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    background: 0x1b2440,
    autoDensity: true,
    resolution: window.devicePixelRatio,

    // スクリーンショット用に有効にする
    preserveDrawingBuffer: true,
  });
  return app;
}
