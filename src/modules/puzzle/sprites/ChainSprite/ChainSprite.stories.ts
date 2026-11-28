import type { Meta, StoryObj } from '@storybook/html';
import { Container } from 'pixi.js';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '$share';
import { createDebugButtons, mount, type StoryArgs } from '$storybook';
import { ChainSprite, type ChainSpriteOptions } from './ChainSprite';

type Props = ChainSpriteOptions & {
  /** 表示する位置。画面の端で見切れないかも確かめられる */
  showX: number;
  showY: number;
};

const meta = {
  title: 'puzzle/sprites/ChainSprite',
  render: mount((params) => {
    const { showX, showY, ...options } = params;
    const chain = new ChainSprite(options);
    const root = new Container();
    root.addChild(
      chain,
      createDebugButtons(
        [2, 3, 5, 7, 10].map((n) => ({ label: `${n} Chain`, onClick: () => chain.show(n, showX, showY) })),
      ),
    );
    return root;
  }),
  argTypes: {
    showX: { control: { type: 'range', min: 0, max: SCREEN_WIDTH, step: 10 } },
    showY: { control: { type: 'range', min: 0, max: SCREEN_HEIGHT, step: 10 } },
  },
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = { args: { showX: SCREEN_WIDTH / 2, showY: SCREEN_HEIGHT / 2 } };
/** 画面の端で見切れないか */
export const AtEdge: Story = { args: { showX: SCREEN_WIDTH, showY: SCREEN_HEIGHT / 2 } };
