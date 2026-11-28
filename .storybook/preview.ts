import type { Preview } from '@storybook/html';
import '@fontsource/m-plus-rounded-1c/700.css';
import '../src/storybook/style.css';

export default {
  parameters: { layout: 'fullscreen' },
  globalTypes: {
    stageBackground: {
      description: '背景',
      toolbar: {
        title: '背景',
        icon: 'photo',
        items: [
          { value: 'game', title: 'ゲームの背景' },
          { value: 'checker', title: '市松模様' },
          { value: 'plain', title: '無地' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { stageBackground: 'game' },
} satisfies Preview;
