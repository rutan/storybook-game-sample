import type { Meta, StoryObj } from '@storybook/html';
import { action } from 'storybook/actions';
import { mount, type StoryArgs } from '$storybook';
import { PuzzleContainer, type PuzzleContainerOptions } from './PuzzleContainer';
import { bigGroupBoard, tenChain } from './storyBoards';

type Props = PuzzleContainerOptions & { bestScore?: number };

const meta = {
  title: 'puzzle/PuzzleContainer',
  render: mount((params) => {
    const { bestScore, ...options } = params;
    if (bestScore !== undefined) params.context.managers.save.update({ bestScore });
    const container = new PuzzleContainer(options);
    container.listener.on(action('PuzzleContainerEvents'));
    void container.start();

    return container;
  }),
} satisfies Meta<StoryArgs<Props>>;

export default meta;
type Story = StoryObj<StoryArgs<Props>>;

export const Default: Story = { args: { timeLimit: 60 } };

export const Result: Story = {
  name: '結果表示',
  args: { timeLimit: 0.5 },
};

export const NewRecord: Story = {
  name: '自己ベスト100点',
  args: { timeLimit: 15, seed: tenChain.seed, bestScore: 100 },
};

export const TenChain: Story = {
  name: '10連鎖（中央をクリック）',
  args: { ...Default.args, seed: tenChain.seed },
};

export const BigGroup: Story = {
  name: '大きなかたまり',
  args: { ...Default.args, initialBoard: bigGroupBoard, seed: 1 },
};
