import { createTween, easeOutCubic, Group } from '@rutan/frame-tween';
import { Container, type ContainerOptions, Sprite } from 'pixi.js';
import { ButtonSprite, Emitter, type GameContext, onFrame, SCREEN_HEIGHT, SCREEN_WIDTH } from '$share';
import { SettingsPanelSprite, TitleLogoSprite, type SettingsPanelSpriteEvents } from './sprites';

export interface TitleContainerOptions extends ContainerOptions {
  context: GameContext;
  openSettings?: boolean;
}

export type TitleContainerEvents = TitleContainerStartEvent;

export interface TitleContainerStartEvent {
  type: 'start';
}

export class TitleContainer extends Container {
  private _emitter = new Emitter<TitleContainerEvents>();
  private _context: GameContext;
  private _group = new Group();

  private _titleLogo!: TitleLogoSprite;
  private _startButton!: ButtonSprite;
  private _settingsButton!: ButtonSprite;

  private _settings: SettingsPanelSprite | null = null;

  constructor(options: TitleContainerOptions) {
    const { context, openSettings, ...containerOptions } = options;
    super(containerOptions);
    this._context = context;

    this._createBackground();
    this._createTitleLogo();
    this._createButtons();

    if (openSettings) this._openSettings();

    onFrame(this, context.app, () => {
      this._group.update();
    });
  }

  get listener() {
    return this._emitter.listener;
  }

  private _createBackground() {
    const background = new Sprite({
      texture: this._context.assets['back'],
      anchor: 0.5,
      x: SCREEN_WIDTH / 2,
      y: SCREEN_HEIGHT / 2,
    });
    this.addChild(background);
  }

  private _createTitleLogo() {
    this._titleLogo = new TitleLogoSprite({ context: this._context });
    this._titleLogo.x = SCREEN_WIDTH / 2;
    this._titleLogo.y = 170;
    this.addChild(this._titleLogo);
  }

  private _createButtons() {
    const cx = SCREEN_WIDTH / 2;
    this._startButton = new ButtonSprite({
      context: this._context,
      label: 'はじめる',
      x: cx - 140,
      onClick: () => this._emitter.emit({ type: 'start' }),
    });
    this._startButton.disabled = true;
    this.addChild(this._startButton);

    this._settingsButton = new ButtonSprite({
      context: this._context,
      label: '設定',
      x: cx + 140,
      variant: 'secondary',
      onClick: () => this._openSettings(),
    });
    this._settingsButton.disabled = true;
    this.addChild(this._settingsButton);
  }

  start() {
    this._context.managers.audio.playBgm('title');

    createTween(this._titleLogo, this._group).set({ alpha: 0 }).to({ alpha: 1 }, 30, easeOutCubic).start();

    createTween(this._titleLogo.scale, this._group)
      .set({ x: 1.5, y: 0.5 })
      .to({ x: 1, y: 1 }, 30, easeOutCubic)
      .start();

    const buttonStartY = 400;
    const buttonEndY = 360;
    createTween(this._startButton, this._group)
      .set({ alpha: 0, y: buttonStartY })
      .wait(15)
      .to({ alpha: 1, y: buttonEndY }, 20, easeOutCubic)
      .start();
    createTween(this._settingsButton, this._group)
      .set({ alpha: 0, y: buttonStartY })
      .wait(15)
      .wait(5)
      .to({ alpha: 1, y: buttonEndY }, 20, easeOutCubic)
      .call(() => {
        this._startButton.disabled = false;
        this._settingsButton.disabled = false;
      })
      .start();
  }

  private _openSettings() {
    if (this._settings) return;
    this._settings = new SettingsPanelSprite({ context: this._context });
    this._settings.listener.on(this._handleSettingsPanelSpriteEvents);
    this.addChild(this._settings);
  }

  private _handleSettingsPanelSpriteEvents = (e: SettingsPanelSpriteEvents) => {
    switch (e.type) {
      case 'close':
        this._settings?.destroy({ children: true });
        this._settings = null;
        break;
    }
  };

  override destroy(options?: Parameters<Container['destroy']>[0]) {
    this._emitter.clear();
    super.destroy(options);
  }
}
