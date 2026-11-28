import type { Application } from 'pixi.js';
import { loadGameAssets } from '$assets';
import { loadFonts } from './functions';
import { AudioManager, SaveManager, type SaveData } from './managers';
import type { IStorage } from './storage';

export async function createGameContext(app: Application, storage: IStorage<SaveData>): Promise<GameContext> {
  const managers = createManagers(storage);
  app.stage.once('destroyed', () => managers.audio.dispose());
  const [assets] = await Promise.all([loadGameAssets(), loadFonts()]);
  return { app, assets, managers, router: createRouter() };
}

export interface GameContext {
  assets: Awaited<ReturnType<typeof loadGameAssets>>;
  app: Application;
  managers: ReturnType<typeof createManagers>;
  router: Router;
}

export type SceneName = 'title' | 'puzzle';

export interface Router {
  goTo(scene: SceneName): void;
  on(callback: (scene: SceneName) => void): void;
  off(callback: (scene: SceneName) => void): void;
}

export function createRouter(): Router {
  const listeners: ((scene: SceneName) => void)[] = [];
  return {
    goTo(scene: SceneName) {
      listeners.forEach((callback) => callback(scene));
    },
    on(callback: (scene: SceneName) => void) {
      listeners.push(callback);
    },
    off(callback: (scene: SceneName) => void) {
      const index = listeners.indexOf(callback);
      if (index !== -1) listeners.splice(index, 1);
    },
  };
}

export function createManagers(storage: IStorage<SaveData>) {
  const save = new SaveManager(storage);
  return {
    save,
    audio: new AudioManager(save.data),
  };
}
