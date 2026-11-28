import type { Meta, StoryObj } from '@storybook/html';
import { action } from 'storybook/actions';
import { mount, type StoryArgs } from '$storybook';
import { TitleContainer, type TitleContainerOptions } from './TitleContainer';

type Props = TitleContainerOptions;

const meta = {
  title: 'title/TitleContainer',
  render: mount((params) => {
    const container = new TitleContainer(params);
    container.listener.on(action('TitleContainerEvents'));
    container.start();
    return container;
  }),
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = { args: { openSettings: false } };

/** 設定パネルを開いた状態 */
export const Settings: Story = { args: { openSettings: true } };
