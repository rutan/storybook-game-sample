import type { Meta, StoryObj } from '@storybook/html';
import { Container } from 'pixi.js';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '$share';
import { createDebugButtons, mount, type StoryArgs } from '$storybook';
import { ScoreSprite, type ScoreSpriteOptions } from './ScoreSprite';

type Props = ScoreSpriteOptions;

const meta = {
  title: 'puzzle/sprites/ScoreSprite',
  render: mount((params) => {
    const score = new ScoreSprite({ ...params, x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 });
    const root = new Container();
    root.addChild(
      score,
      createDebugButtons([
        { label: '+30', onClick: () => (score.score += 30) },
        { label: '+1000', onClick: () => (score.score += 1000) },
        { label: 'Reset', onClick: () => (score.score = 0) },
      ]),
    );
    return root;
  }),
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = { args: {} };

export const WithLabel: Story = { args: { label: 'ベスト', score: 1000 } };
