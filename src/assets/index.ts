import { Assets, Rectangle, Texture } from 'pixi.js';
import { packs_global } from './_assets.gen';
import { globalPackMeta } from './packs';

type GameTextures = Record<keyof typeof globalPackMeta.frames, Texture>;
let textures: GameTextures | undefined;

export async function loadGameAssets() {
  const atlas = await Assets.load<Texture>(packs_global);
  textures ??= Object.fromEntries(
    Object.entries(globalPackMeta.frames).map(([name, { frame }]) => [
      name,
      new Texture({
        source: atlas.source,
        frame: new Rectangle(frame.x, frame.y, frame.width, frame.height),
        label: name,
      }),
    ]),
  ) as GameTextures;
  return textures;
}
