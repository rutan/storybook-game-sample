import { create as createRandom, MiniRandom } from '@rutan/mini-random';
import { Container, type ContainerOptions, Sprite } from 'pixi.js';
import { onTick, Emitter, type GameContext, SCREEN_HEIGHT, SCREEN_WIDTH } from '$share';
import { BLOCK_SIZE, BOARD_COLS, BOARD_ROWS, COLOR_COUNT } from './constants';
import { Board, type BlockColor } from './models/Board';
import {
  BoardSprite,
  type BoardSpriteEvents,
  ChainSprite,
  ResultSprite,
  type ResultSpriteEvents,
  ScoreSprite,
  TimeGaugeSprite,
} from './sprites';

export interface PuzzleContainerOptions extends ContainerOptions {
  context: GameContext;
  /** 制限時間（秒） */
  timeLimit?: number;
  /** 乱数のシード。省略するとランダム */
  seed?: number;
  /** 最初の盤面（BOARD_ROWS 行 × BOARD_COLS 列） */
  initialBoard?: BlockColor[][];
  /** 降ってくるブロックの色を、先頭から順に決める */
  nextColors?: BlockColor[];
}

export type PuzzleContainerEvents =
  | PuzzleContainerFinishEvent
  | PuzzleContainerRetryEvent
  | PuzzleContainerToTitleEvent;

/** 時間切れになり、リザルトを出したとき */
export interface PuzzleContainerFinishEvent {
  type: 'finish';
  score: number;
  isNewRecord: boolean;
}

export interface PuzzleContainerRetryEvent {
  type: 'retry';
}

export interface PuzzleContainerToTitleEvent {
  type: 'toTitle';
}

/**
 * パズル画面の中身。画面遷移は自分ではせず、listener にイベントを投げるだけにする。
 * （PuzzleScene がイベントを受けて router で遷移する。Storybook では Actions に出す）
 */
export class PuzzleContainer extends Container {
  private _emitter = new Emitter<PuzzleContainerEvents>();
  private _context: GameContext;
  private _remaining: number;
  private _running = false;
  private _score = 0;
  private _maxChain = 0;

  private _boardSprite!: BoardSprite;
  private _scoreSprite!: ScoreSprite;
  private _highScoreSprite!: ScoreSprite;
  private _chainSprite!: ChainSprite;
  private _timeGaugeSprite!: TimeGaugeSprite;
  private _resultSprite: ResultSprite | null = null;

  constructor(options: PuzzleContainerOptions) {
    const { context, timeLimit, seed, initialBoard, nextColors, ...containerOptions } = options;
    super(containerOptions);
    this._context = context;
    this._remaining = timeLimit ?? 60;

    this._createBackground();
    this._createBoard({ seed, initialBoard, nextColors });
    this._createStatus(this._remaining);

    onTick(this, context.app, ({ deltaMS }) => this._updateTime(deltaMS));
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

  private _createBoard({
    seed,
    initialBoard,
    nextColors,
  }: Pick<PuzzleContainerOptions, 'seed' | 'initialBoard' | 'nextColors'>) {
    const board = new Board({
      cols: BOARD_COLS,
      rows: BOARD_ROWS,
      colorCount: COLOR_COUNT,
      random: seed === undefined ? createRandom() : new MiniRandom(seed),
      initial: initialBoard,
      nextColors,
    });
    this._boardSprite = new BoardSprite({
      context: this._context,
      board,
      x: (SCREEN_WIDTH - BOARD_COLS * BLOCK_SIZE) / 2,
      y: (SCREEN_HEIGHT - BOARD_ROWS * BLOCK_SIZE) / 2,
    });
    this._boardSprite.locked = true;
    this._boardSprite.listener.on(this._handleBoardSpriteEvents);
    this.addChild(this._boardSprite);
  }

  private _handleBoardSpriteEvents = (e: BoardSpriteEvents) => {
    switch (e.type) {
      case 'match':
        this._score += e.score;
        this._scoreSprite.score = this._score;
        this._maxChain = Math.max(this._maxChain, e.chain);
        this._chainSprite.show(e.chain, this._boardSprite.x + e.x, this._boardSprite.y + e.y);
        break;
      case 'settled':
        // 時間切れのあと、最後の連鎖が落ち着いてからリザルトを出す
        if (this._remaining <= 0) this._showResult();
        break;
    }
  };

  private _createStatus(timeLimit: number) {
    const context = this._context;
    const save = context.managers.save;
    const leftX = this._boardSprite.x / 2;
    this._scoreSprite = new ScoreSprite({ context, x: leftX, y: 140 });
    this._highScoreSprite = new ScoreSprite({ context, x: leftX, y: 300, label: 'ベスト', score: save.data.bestScore });
    this._chainSprite = new ChainSprite({ context });
    this._timeGaugeSprite = new TimeGaugeSprite({
      context,
      limit: timeLimit,
      x: SCREEN_WIDTH - leftX,
      y: SCREEN_HEIGHT - 75,
    });

    // 連鎖数はほかの表示より手前に出す
    this.addChild(this._scoreSprite, this._highScoreSprite, this._timeGaugeSprite, this._chainSprite);
  }

  /** 画面に出たあとに呼ぶ */
  async start() {
    this._context.managers.audio.playBgm('puzzle');
    await this._boardSprite.appear();
    if (this.destroyed) return;
    this._boardSprite.locked = false;
    this._running = true;
  }

  private _updateTime(deltaMs: number) {
    if (!this._running) return;
    this._remaining = Math.max(0, this._remaining - deltaMs / 1000);
    this._timeGaugeSprite.remaining = this._remaining;
    if (this._remaining <= 0) this._timeUp();
  }

  private _timeUp() {
    this._running = false;
    this._boardSprite.locked = true;
    this._context.managers.audio.playSe('timeUp');
    if (!this._boardSprite.busy) this._showResult();
  }

  private _showResult() {
    if (this._resultSprite) return;
    const { save, audio } = this._context.managers;
    const isNewRecord = save.submitScore(this._score);
    if (isNewRecord) audio.playSe('newRecord');

    this._resultSprite = new ResultSprite({
      context: this._context,
      score: this._score,
      bestScore: save.data.bestScore,
      maxChain: this._maxChain,
      isNewRecord,
    });
    this._resultSprite.listener.on(this._handleResultSpriteEvents);
    this.addChild(this._resultSprite);
    this._resultSprite.start();
    this._emitter.emit({ type: 'finish', score: this._score, isNewRecord });
  }

  private _handleResultSpriteEvents = (e: ResultSpriteEvents) => {
    switch (e.type) {
      case 'retry':
        this._emitter.emit({ type: 'retry' });
        break;
      case 'toTitle':
        this._emitter.emit({ type: 'toTitle' });
        break;
    }
  };

  override destroy(options?: Parameters<Container['destroy']>[0]) {
    this._emitter.clear();
    super.destroy(options);
  }
}
