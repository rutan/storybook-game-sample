import type { Meta, StoryObj } from '@storybook/html';
import { action } from 'storybook/actions';
import { wait, type SaveData } from '$share';
import { mount, type StoryArgs } from '$storybook';
import { SettingsPanelSprite, type SettingsPanelSpriteOptions } from './SettingsPanelSprite';

type Props = SettingsPanelSpriteOptions & Pick<SaveData, 'bgmVolume' | 'seVolume'>;

const meta = {
  title: 'title/sprites/SettingsPanelSprite',
  render: mount((params) => {
    const { context, bgmVolume, seVolume } = params;
    context.managers.save.update({ bgmVolume, seVolume });
    context.managers.audio.setVolume({ bgm: bgmVolume, se: seVolume });

    const panel = new SettingsPanelSprite({ context });
    panel.listener.on(action('SettingsPanelSpriteEvents'));
    panel.listener.on(async (e) => {
      switch (e.type) {
        case 'close': {
          // 閉じたことが分かるように、いったん消してから出し直す
          panel.visible = false;
          await wait(panel, context.app, 500);
          if (!panel.destroyed) panel.visible = true;
          break;
        }
      }
    });
    return panel;
  }),
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = { args: { bgmVolume: 0.6, seVolume: 0.8 } };

export const SavedSettings: Story = {
  args: { bgmVolume: 0, seVolume: 1 },
};
