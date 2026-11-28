import type { Meta, StoryObj } from '@storybook/html';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '$share';
import { mount, type StoryArgs } from '$storybook';
import { BLOCK_COLORS } from '../../constants';
import { BlockSprite, type BlockSpriteOptions } from './BlockSprite';

const meta = {
  title: 'puzzle/sprites/BlockSprite',
  render: mount((params) => {
    return new BlockSprite({
      ...params,
      x: SCREEN_WIDTH / 2,
      y: SCREEN_HEIGHT / 2,
    });
  }),
  argTypes: { color: { control: 'select', options: BLOCK_COLORS } },
} satisfies Meta<StoryArgs<BlockSpriteOptions>>;

export default meta;
type Story = StoryObj<StoryArgs<BlockSpriteOptions>>;

export const Default: Story = {
  args: {
    color: 'red',
    highlighted: false,
  },
};
