import type { Meta, StoryObj } from '@storybook/html';
import { action } from 'storybook/actions';
import { mount, type StoryArgs } from '$storybook';
import { ResultSprite, type ResultSpriteOptions } from './ResultSprite';

type Props = ResultSpriteOptions;

const meta = {
  title: 'puzzle/sprites/ResultSprite',
  render: mount((params) => {
    const result = new ResultSprite(params);
    result.listener.on(action('ResultSpriteEvents'));
    result.start();
    return result;
  }),
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = {
  args: {
    score: 1230,
    bestScore: 2400,
    maxChain: 3,
    isNewRecord: false,
  },
};

export const NewRecord: Story = {
  args: {
    score: 5670,
    bestScore: 5670,
    maxChain: 8,
    isNewRecord: true,
  },
};

export const HugeScore: Story = {
  args: {
    score: 9999999,
    bestScore: 9999999,
    maxChain: 99,
    isNewRecord: true,
  },
};
