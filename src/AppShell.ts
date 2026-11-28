import type { BaseScene, GameContext, SceneName } from '$share';
import { PuzzleScene } from './modules/puzzle/PuzzleScene';
import { TitleScene } from './modules/title/TitleScene';

export class AppShell {
  private _context: GameContext;
  private _scene?: BaseScene;

  constructor(context: GameContext) {
    this._context = context;
    this._context.router.on(this._onSceneChange);
  }

  async init() {
    this._onSceneChange('title');
  }

  private _onSceneChange = (scene: SceneName) => {
    this._scene?.destroy({ children: true });

    this._scene = this._createSceneInstance(scene);
    this._context.app.stage.addChild(this._scene);
  };

  private _createSceneInstance(scene: SceneName): BaseScene {
    switch (scene) {
      case 'title':
        return new TitleScene(this._context);
      case 'puzzle':
        return new PuzzleScene(this._context);
      default: {
        const _exhaustiveCheck: never = scene;
        throw new Error(`Unhandled scene: ${String(scene)}`);
      }
    }
  }
}
