import type { Meta, StoryObj } from '@storybook/html';
import { onTick, SCREEN_HEIGHT, SCREEN_WIDTH } from '$share';
import { mount, type StoryArgs } from '$storybook';
import { TimeGaugeSprite, type TimeGaugeSpriteOptions } from './TimeGaugeSprite';

type Props = TimeGaugeSpriteOptions;

const meta = {
  title: 'puzzle/sprites/TimeGaugeSprite',
  render: mount((params) => {
    const gauge = new TimeGaugeSprite({ ...params, x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT - 70 });
    onTick(gauge, params.context.app, ({ deltaMS }) => {
      if (gauge.remaining > 0) gauge.remaining -= deltaMS / 1000;
    });
    return gauge;
  }),
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = { args: { limit: 60, remaining: 60, warningAt: 10 } };
export const Midway: Story = { args: { ...Default.args, remaining: 45 } };
export const Warning: Story = { args: { ...Default.args, remaining: 30 } };
export const Danger: Story = { args: { ...Default.args, remaining: 10 } };
export const Empty: Story = { args: { ...Default.args, remaining: 0 } };
