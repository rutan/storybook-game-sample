import type { Meta, StoryObj } from '@storybook/html';
import { mount, type StoryArgs } from '$storybook';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../../_share/constants';
import { TitleLogoSprite, type TitleLogoSpriteOptions } from './TitleLogoSprite';

type Props = Omit<TitleLogoSpriteOptions, 'x' | 'y' | 'onClick'>;

const meta = {
  title: 'title/sprites/TitleLogoSprite',
  render: mount((params) => {
    return new TitleLogoSprite({
      ...params,
      x: SCREEN_WIDTH / 2,
      y: SCREEN_HEIGHT / 2,
    });
  }),
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = {};
