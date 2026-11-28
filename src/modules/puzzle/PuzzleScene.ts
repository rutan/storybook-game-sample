import { BaseScene, type GameContext } from '$share';
import { PuzzleContainer, type PuzzleContainerEvents } from './PuzzleContainer';

export class PuzzleScene extends BaseScene {
  constructor(context: GameContext) {
    super(context);
    const puzzle = this.addChild(new PuzzleContainer({ context }));
    puzzle.listener.on(this._handlePuzzleContainerEvents);
    void puzzle.start();
  }

  private _handlePuzzleContainerEvents = (e: PuzzleContainerEvents) => {
    switch (e.type) {
      case 'retry':
        this.context.router.goTo('puzzle');
        break;
      case 'toTitle':
        this.context.router.goTo('title');
        break;
    }
  };
}
