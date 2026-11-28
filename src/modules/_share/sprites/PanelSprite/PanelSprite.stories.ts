import type { Meta, StoryObj } from '@storybook/html';
import { mount, type StoryArgs } from '$storybook';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../constants';
import { PanelSprite, type PanelSpriteOptions } from './PanelSprite';

type Props = Omit<PanelSpriteOptions, 'x' | 'y'>;

const meta = {
  title: '_share/sprites/PanelSprite',
  render: mount((params) => new PanelSprite({ ...params, x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 })),
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = { args: { width: 520, height: 340, title: 'タイトル' } };
export const NoTitle: Story = { args: { width: 520, height: 340 } };
