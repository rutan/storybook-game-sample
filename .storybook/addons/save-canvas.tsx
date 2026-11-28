import { CameraIcon } from '@storybook/icons';
// manager の JSX は React.createElement に変換されるので、使っていなくても import が必要
import React from 'react';
import { IconButton } from 'storybook/internal/components';
import { addons, types, useStorybookApi } from 'storybook/manager-api';

const ADDON_ID = 'example/save-canvas';

function saveCanvas(storyId: string) {
  const iframe = document.querySelector<HTMLIFrameElement>('#storybook-preview-iframe');
  const canvas = iframe?.contentDocument?.querySelector('canvas');
  if (!canvas) {
    alert('canvas が見つかりません');
    return;
  }

  const a = document.createElement('a');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  a.href = canvas.toDataURL('image/png');
  a.download = `${timestamp}_${storyId}.png`;
  a.click();
}

function SaveCanvasButton() {
  const api = useStorybookApi();
  return (
    <IconButton title="Canvas を PNG で保存" onClick={() => saveCanvas(api.getCurrentStoryData()?.id ?? 'story')}>
      <CameraIcon />
    </IconButton>
  );
}

export function registerSaveCanvasAddon() {
  addons.register(ADDON_ID, () => {
    addons.add(`${ADDON_ID}/tool`, {
      type: types.TOOL,
      title: 'Save Canvas',
      match: ({ viewMode }) => viewMode === 'story',
      render: () => <SaveCanvasButton />,
    });
  });
}
