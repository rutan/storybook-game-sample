import type { Meta, StoryObj } from '@storybook/html';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '$share';
import { createLoopStory, mount, type StoryArgs } from '$storybook';
import { BLOCK_SIZE } from '../constants';
import { playFlyEffect } from './FlyEffect';

type Props = { count: number; intervalMs: number };

const meta = {
  title: 'puzzle/effects/FlyEffect',
  render: mount((params) => {
    const { context, count, intervalMs } = params;
    return createLoopStory(context.app, intervalMs, (layer) => {
      const targets = Array.from({ length: count }, (_, index) => ({
        texture: context.assets['blocks/red'],
        x: SCREEN_WIDTH / 2 + (index - (count - 1) / 2) * BLOCK_SIZE,
        y: SCREEN_HEIGHT / 2,
      }));
      playFlyEffect({ app: context.app, layer, targets, size: BLOCK_SIZE - 4 });
    });
  }),
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = { args: { count: 3, intervalMs: 2000 } };
