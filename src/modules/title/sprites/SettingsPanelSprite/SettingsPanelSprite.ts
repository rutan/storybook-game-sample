import { Container, type ContainerOptions, Graphics } from 'pixi.js';
import { COLORS, SCREEN_HEIGHT, SCREEN_WIDTH } from '../../../_share/constants';
import type { GameContext } from '../../../_share/context';
import { createText, Emitter } from '../../../_share/functions';
import { ButtonSprite } from '../../../_share/sprites/ButtonSprite';
import { PanelSprite } from '../../../_share/sprites/PanelSprite';

export interface SettingsPanelSpriteOptions extends ContainerOptions {
  context: GameContext;
}

export type SettingsPanelSpriteEvents = SettingsPanelSpriteCloseEvent | SettingsPanelSpriteChangeEvent;

export interface SettingsPanelSpriteCloseEvent {
  type: 'close';
}

/** 音量を変えたとき */
export interface SettingsPanelSpriteChangeEvent {
  type: 'change';
}

const VOLUME_STEP = 0.2;

export class SettingsPanelSprite extends Container {
  private _emitter = new Emitter<SettingsPanelSpriteEvents>();
  private _context: GameContext;
  private _panel!: PanelSprite;

  constructor(options: SettingsPanelSpriteOptions) {
    const { context, ...containerOptions } = options;
    super(containerOptions);
    this._context = context;

    this._createCover();
    this._createPanel();
    this._createVolumeRow('bgmVolume', -75);
    this._createVolumeRow('seVolume', 10);
    this._createCloseButton(100);
  }

  get listener() {
    return this._emitter.listener;
  }

  private _createCover() {
    const cover = new Graphics().rect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT).fill({ color: COLORS.outline, alpha: 0.6 });
    cover.eventMode = 'static';
    this.addChild(cover);
  }

  private _createPanel() {
    this._panel = new PanelSprite({
      width: 520,
      height: 320,
      title: '設定',
      x: SCREEN_WIDTH / 2,
      y: SCREEN_HEIGHT / 2,
    });
    this.addChild(this._panel);
  }

  private _createVolumeRow(type: 'bgmVolume' | 'seVolume', y: number) {
    const label = type === 'bgmVolume' ? 'BGM' : '効果音';
    let value = this._context.managers.save.data[type];

    const textLabel = createText(label, { variant: 'panel', fontSize: 26 });
    textLabel.anchor.set(0, 0.5);
    const textValue = createText(`${Math.round(value * 100)}%`, { variant: 'panel', fontSize: 28 });
    this._panel.addChild(Object.assign(textLabel, { x: -200, y }));
    this._panel.addChild(Object.assign(textValue, { x: 110, y }));

    const onChange = (v: number) => {
      value = v;
      this._applyVolume(type, v);
      textValue.text = `${Math.round(value * 100)}%`;
    };

    const buttonMinus = new ButtonSprite({
      context: this._context,
      label: '−',
      width: 56,
      height: 52,
      variant: 'secondary',
      x: 20,
      y,
      onClick: () => {
        onChange(Math.max(0, value - VOLUME_STEP));
      },
    });
    const buttonPlus = new ButtonSprite({
      context: this._context,
      label: '+',
      width: 56,
      height: 52,
      variant: 'secondary',
      x: 200,
      y,
      onClick: () => {
        onChange(Math.min(1, value + VOLUME_STEP));
      },
    });
    this._panel.addChild(buttonMinus, buttonPlus);
  }

  private _createCloseButton(y: number) {
    const button = new ButtonSprite({
      context: this._context,
      label: '閉じる',
      width: 200,
      height: 56,
      x: 0,
      y,
      onClick: () => this._emitter.emit({ type: 'close' }),
    });
    this._panel.addChild(button);
  }

  private _applyVolume(type: 'bgmVolume' | 'seVolume', value: number) {
    const { save, audio } = this._context.managers;
    save.update({ [type]: value });
    audio.setVolume({ bgm: save.data.bgmVolume, se: save.data.seVolume });
    this._emitter.emit({ type: 'change' });
  }

  override destroy(options?: Parameters<Container['destroy']>[0]) {
    this._emitter.clear();
    super.destroy(options);
  }
}
