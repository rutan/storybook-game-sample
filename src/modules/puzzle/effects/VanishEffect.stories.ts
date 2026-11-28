import type { Meta, StoryObj } from '@storybook/html';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '$share';
import { createLoopStory, mount, type StoryArgs } from '$storybook';
import { BLOCK_COLORS, BLOCK_SIZE, BLOCK_TINTS } from '../constants';
import { playVanishEffect } from './VanishEffect';

type Props = { color: (typeof BLOCK_COLORS)[number]; count: number; intervalMs: number };

const meta = {
  title: 'puzzle/effects/VanishEffect',
  render: mount((params) => {
    const { context, ...args } = params;
    return createLoopStory(context.app, args.intervalMs, (layer) => {
      const color = BLOCK_COLORS.indexOf(args.color);
      for (let i = 0; i < args.count; i++) {
        playVanishEffect({
          layer,
          app: context.app,
          blockTexture: context.assets[`blocks/${args.color}`],
          particleTexture: context.assets['effects/particle'],
          tint: BLOCK_TINTS[color],
          x: SCREEN_WIDTH / 2 + (i - (args.count - 1) / 2) * BLOCK_SIZE,
          y: SCREEN_HEIGHT / 2,
          size: BLOCK_SIZE - 4,
        });
      }
    });
  }),
  argTypes: {
    color: { control: 'select', options: BLOCK_COLORS },
  },
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = { args: { color: 'red', count: 3, intervalMs: 1500 } };
