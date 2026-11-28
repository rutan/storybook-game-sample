import type { Meta, StoryObj } from '@storybook/html';
import { Container } from 'pixi.js';
import { bgmNames, ButtonSprite, createText, type GameContext, SCREEN_WIDTH, seNames } from '$share';
import { mount, type StoryArgs } from '$storybook';

type Props = { context: GameContext };

const STORAGE_KEY = 'debug::soundTest::lastBgm';

/**
 * サウンドテスト。ゲームの中にデバッグメニューを作る代わりに、Story にする。
 * 最後に鳴らした BGM は sessionStorage に覚えておき、Story を読み込み直しても分かるようにする
 */
const meta = {
  title: 'debug/SoundTest',
  render: mount((params) => {
    const { context } = params;
    const { audio } = context.managers;
    const root = new Container();

    const status = Object.assign(createText('', { fontSize: 20 }), { x: SCREEN_WIDTH / 2, y: 416 });
    const updateStatus = () => {
      const last = sessionStorage.getItem(STORAGE_KEY) ?? '-';
      status.text = `再生中: ${audio.currentBgm ?? '-'}　（前回: ${last}）`;
    };
    updateStatus();

    root.addChild(Object.assign(createText('BGM', { fontSize: 28 }), { x: 145, y: 50 }));
    [...bgmNames, 'stop' as const].forEach((name, i) => {
      root.addChild(
        new ButtonSprite({
          context,
          label: name === 'stop' ? '■ 停止' : `▶ ${name}`,
          width: 220,
          height: 52,
          x: 145,
          y: 115 + i * 70,
          onClick: () => {
            if (name === 'stop') {
              audio.stopBgm();
            } else {
              audio.playBgm(name);
              sessionStorage.setItem(STORAGE_KEY, name);
            }
            updateStatus();
          },
        }),
      );
    });

    root.addChild(Object.assign(createText('SE', { fontSize: 28 }), { x: 540, y: 50 }));
    seNames.forEach((name, i) => {
      root.addChild(
        new ButtonSprite({
          context,
          label: `▶ ${name}`,
          width: 220,
          height: 52,
          x: 425 + (i % 2) * 230,
          y: 115 + Math.floor(i / 2) * 70,
          variant: 'secondary',
          onClick: () => audio.playSe(name),
        }),
      );
    });
    // 連鎖ごとに上がる音を確かめる
    [1, 3, 5].forEach((chain, i) => {
      root.addChild(
        new ButtonSprite({
          context,
          label: `match ×${chain}`,
          width: 150,
          height: 44,
          x: 374 + i * 150,
          y: 346,
          variant: 'tertiary',
          onClick: () => audio.playSe('match', { pitch: chain - 1 }),
        }),
      );
    });

    root.addChild(status);
    return root;
  }),
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = { args: {} };
