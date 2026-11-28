import { BaseScene, type GameContext } from '$share';
import { TitleContainer, type TitleContainerEvents } from './TitleContainer';

export class TitleScene extends BaseScene {
  constructor(context: GameContext) {
    super(context);
    const titleContainer = new TitleContainer({ context });
    this.addChild(titleContainer);

    titleContainer.listener.on(this._handleTitleContainerEvents);
    titleContainer.start();
  }

  private _handleTitleContainerEvents = (e: TitleContainerEvents) => {
    switch (e.type) {
      case 'start':
        this.context.router.goTo('puzzle');
        break;
    }
  };
}
