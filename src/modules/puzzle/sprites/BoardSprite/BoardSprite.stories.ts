import { MiniRandom } from '@rutan/mini-random';
import type { Meta, StoryObj } from '@storybook/html';
import { Container } from 'pixi.js';
import { action } from 'storybook/actions';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '$share';
import { createDebugButtons, mount, type StoryArgs } from '$storybook';
import { BLOCK_SIZE, BOARD_COLS, BOARD_ROWS, COLOR_COUNT } from '../../constants';
import { Board } from '../../models/Board';
import { tenChain } from '../../storyBoards';
import { BoardSprite } from './BoardSprite';

type Props = {
  seed: number;
};

const meta = {
  title: 'puzzle/sprites/BoardSprite',
  render: mount((params) => {
    const board = new Board({
      cols: BOARD_COLS,
      rows: BOARD_ROWS,
      colorCount: COLOR_COUNT,
      random: new MiniRandom(params.seed),
    });
    const boardSprite = new BoardSprite({
      context: params.context,
      board,
      x: (SCREEN_WIDTH - BOARD_COLS * BLOCK_SIZE) / 2,
      y: (SCREEN_HEIGHT - BOARD_ROWS * BLOCK_SIZE) / 2,
    });
    boardSprite.listener.on(action('BoardSpriteEvents'));

    const root = new Container();
    root.addChild(
      boardSprite,
      createDebugButtons([
        { label: '出現アニメーション', onClick: () => void boardSprite.appear() },
        {
          label: 'ランダムにクリック',
          onClick: () =>
            void boardSprite.clickAt(Math.floor(Math.random() * BOARD_COLS), Math.floor(Math.random() * BOARD_ROWS)),
        },
      ]),
    );
    return root;
  }),
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = { args: { seed: 1 } };

export const TenChain: Story = {
  name: '10連鎖（中央をクリック）',
  args: { seed: tenChain.seed },
};
