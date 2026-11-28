import type { Meta, StoryObj } from '@storybook/html';
import { action } from 'storybook/actions';
import { mount, type StoryArgs } from '$storybook';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../constants';
import { ButtonSprite, type ButtonSpriteOptions } from './ButtonSprite';

type Props = Omit<ButtonSpriteOptions, 'x' | 'y' | 'onClick'>;

const meta = {
  title: '_share/sprites/ButtonSprite',
  render: mount(
    (params) => new ButtonSprite({ ...params, x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2, onClick: action('onClick') }),
  ),
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'tertiary'] },
  },
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = {
  args: { label: 'スタート', width: 240, height: 64, variant: 'primary', disabled: false },
};
export const Disabled: Story = { args: { ...Default.args, disabled: true } };
/** 文字が長いときにはみ出さないか */
export const LongLabel: Story = { args: { ...Default.args, label: 'Sound Effects Volume' } };
