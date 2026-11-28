import { createTween, easeInQuad, easeOutQuad, Group, type Tween } from '@rutan/frame-tween';
import { Container, type ContainerOptions, Graphics, type FederatedPointerEvent } from 'pixi.js';
import { COLORS, Emitter, type GameContext, onFrame } from '$share';
import { BLOCK_COLORS, BLOCK_SIZE, BLOCK_TINTS } from '../../constants';
import { playFlyEffect, playVanishEffect } from '../../effects';
import type { Board, BoardStep, ClickResult } from '../../models/Board';
import { BlockSprite } from '../BlockSprite';

export interface BoardSpriteOptions extends ContainerOptions {
  context: GameContext;
  board: Board;
}

export type BoardSpriteEvents = BoardSpriteFlyEvent | BoardSpriteMatchEvent | BoardSpriteSettledEvent;

/** クリックしたブロックが飛んだとき */
export interface BoardSpriteFlyEvent {
  type: 'fly';
  count: number;
}

/** 揃って消えたとき */
export interface BoardSpriteMatchEvent {
  type: 'match';
  chain: number;
  score: number;
  count: number;
  /** 消えたブロックの中心（盤面の座標） */
  x: number;
  y: number;
}

/** 1 回のクリックの処理（連鎖を含む）が終わったとき */
export interface BoardSpriteSettledEvent {
  type: 'settled';
  result: ClickResult;
}

export class BoardSprite extends Container {
  private _emitter = new Emitter<BoardSpriteEvents>();
  private _context: GameContext;
  private _board: Board;
  private _group = new Group();
  private _sprites = new Map<number, BlockSprite>();
  private _blockLayer!: Container;
  private _effectLayer = new Container();
  private _busy = false;
  private _locked = false;

  constructor(options: BoardSpriteOptions) {
    const { context, board, ...containerOptions } = options;
    super(containerOptions);
    this._context = context;
    this._board = board;

    const width = board.cols * BLOCK_SIZE;
    const height = board.rows * BLOCK_SIZE;

    this._createBackground(width, height);
    this._createLayers(width, height);
    this._createBlockSprites();
    this._listenPointerEvents(width, height);

    onFrame(this, context.app, () => this._group.update());
  }

  private _createBackground(width: number, height: number) {
    const background = new Graphics()
      .roundRect(-8, -8, width + 16, height + 16, 16)
      .fill({ color: COLORS.outline, alpha: 0.5 })
      .stroke({ width: 4, color: COLORS.outline });

    for (let y = 0; y < this._board.rows; y++) {
      for (let x = 0; x < this._board.cols; x++) {
        if ((x + y) % 2 === 0) {
          background
            .rect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE)
            .fill({ color: 0xffffff, alpha: 0.04 });
        }
      }
    }

    this.addChild(background);
  }

  private _createLayers(width: number, height: number) {
    this._blockLayer = new Container();
    this.addChild(this._blockLayer);

    // 上から降ってくるブロックが盤面の外に見えないように、盤面の範囲で切り抜く
    const mask = new Graphics().rect(0, 0, width, height).fill(0xffffff);
    this._blockLayer.mask = mask;
    this.addChild(mask);

    this._effectLayer = new Container();
    this.addChild(this._effectLayer);
  }

  private _createBlockSprites() {
    for (const block of this._board.blocks()) {
      const sprite = this._createBlockSprite(block.id, block.color, block.x, block.y);
      sprite.highlighted = false;
    }
  }

  // クリック等はフィールド全体で受け取り、各マスに変換して処理する
  private _listenPointerEvents(width: number, height: number) {
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.hitArea = {
      contains: (px: number, py: number) => {
        return px >= 0 && py >= 0 && px < width && py < height;
      },
    };

    this.on('pointertap', (e) => {
      const cell = this._toCell(e);
      if (cell) void this.clickAt(cell.x, cell.y);
    });
    this.on('pointermove', (e) => {
      this._highlight(this._toCell(e));
    });
    this.on('pointerleave', () => {
      this._highlight(null);
    });
  }

  get listener() {
    return this._emitter.listener;
  }

  get busy() {
    return this._busy;
  }

  set locked(value: boolean) {
    if (this._locked === value) return;

    this._locked = value;
    this.cursor = value ? 'default' : 'pointer';
    if (value) this._highlight(null);
  }

  async clickAt(x: number, y: number) {
    if (this._busy || this._locked) return;

    this._busy = true;
    this._highlight(null);
    this._context.managers.audio.resume();

    const result = this._board.click(x, y);
    for (const step of result.steps) {
      await this._playStep(step);
      if (this.destroyed) return;
    }

    this._busy = false;
    this._emitter.emit({ type: 'settled', result });
  }

  /**
   * ブロックが上から降ってくる演出
   */
  async appear() {
    if (this._busy) return;

    this._busy = true;
    const waits: Promise<void>[] = [];

    for (const block of this._board.blocks()) {
      const sprite = this._sprites.get(block.id)!;
      const toY = this._cellY(block.y);
      const delay = (this._board.rows - block.y) * 3 + block.x * 2;
      const tween = createTween(sprite, this._group)
        .set({ y: toY - BLOCK_SIZE * this._board.rows })
        .wait(delay)
        .to({ y: toY }, 24, easeOutQuad);
      waits.push(this._playTween(tween));
    }
    await Promise.all(waits);

    this._busy = false;
  }

  private async _playStep(step: BoardStep) {
    switch (step.type) {
      case 'fly': {
        this._context.managers.audio.playSe('fly');
        this._emitter.emit({ type: 'fly', count: step.blocks.length });
        const targets = step.blocks.map((block) => this._removeBlockSprite(block.id));
        playFlyEffect({ layer: this._effectLayer, app: this._context.app, targets, size: BLOCK_SIZE - 4 });
        // 飛び終わるのを待たずに、少しだけ間を空けて落とし始める
        await this._playTween(createTween(this, this._group).wait(8));
        return;
      }
      case 'fall': {
        const waits: Promise<void>[] = [];
        for (const move of step.moves) {
          const sprite = this._sprites.get(move.id)!;
          waits.push(this._drop(sprite, move.fromY, move.toY));
        }
        for (const spawn of step.spawns) {
          const sprite = this._createBlockSprite(spawn.id, spawn.color, spawn.x, spawn.fromY);
          waits.push(this._drop(sprite, spawn.fromY, spawn.y));
        }
        await Promise.all(waits);
        return;
      }
      case 'match': {
        this._context.managers.audio.playSe('match', { pitch: step.chain - 1 });
        const removed = step.blocks.map((b) => ({ color: b.color, ...this._removeBlockSprite(b.id) }));
        this._emitter.emit({
          type: 'match',
          chain: step.chain,
          score: step.score,
          count: step.blocks.length,
          x: removed.reduce((sum, r) => sum + r.x, 0) / removed.length,
          y: removed.reduce((sum, r) => sum + r.y, 0) / removed.length,
        });
        for (const block of removed) {
          playVanishEffect({
            layer: this._effectLayer,
            app: this._context.app,
            blockTexture: block.texture,
            particleTexture: this._context.assets['effects/particle'],
            tint: BLOCK_TINTS[block.color],
            x: block.x,
            y: block.y,
            size: BLOCK_SIZE - 4,
          });
        }
        await this._playTween(createTween(this, this._group).wait(16));
        return;
      }
    }
  }

  private _createBlockSprite(id: number, color: number, x: number, y: number) {
    const sprite = new BlockSprite({
      context: this._context,
      color: BLOCK_COLORS[color],
      x: this._cellX(x),
      y: this._cellY(y),
    });
    sprite.highlighted = false;
    this._sprites.set(id, sprite);
    this._blockLayer.addChild(sprite);
    return sprite;
  }

  private _removeBlockSprite(id: number) {
    const sprite = this._sprites.get(id)!;
    const { texture, x, y } = sprite;
    this._sprites.delete(id);
    this._blockLayer.removeChild(sprite);
    sprite.destroy();

    return { texture, x, y };
  }

  private _highlight(cell: { x: number; y: number } | null) {
    const ids = new Set(
      cell && !this._busy && !this._locked ? this._board.findGroup(cell.x, cell.y).map((b) => b.id) : [],
    );
    for (const [id, sprite] of this._sprites) sprite.highlighted = ids.has(id);
  }

  private _toCell(e: FederatedPointerEvent) {
    const p = this.toLocal(e.global);
    const x = Math.floor(p.x / BLOCK_SIZE);
    const y = Math.floor(p.y / BLOCK_SIZE);
    if (x < 0 || y < 0 || x >= this._board.cols || y >= this._board.rows) return null;
    return { x, y };
  }

  private _cellX(x: number) {
    return (x + 0.5) * BLOCK_SIZE;
  }

  private _cellY(y: number) {
    return (y + 0.5) * BLOCK_SIZE;
  }

  private _drop(sprite: BlockSprite, fromRow: number, toRow: number) {
    const frames = Math.round(8 + Math.sqrt(toRow - fromRow) * 6);
    return this._playTween(createTween(sprite, this._group).to({ y: this._cellY(toRow) }, frames, easeInQuad));
  }

  private _playTween<T>(tween: Tween<T>) {
    return new Promise<void>((resolve) => {
      const finish = () => {
        this.off('destroyed', finish);
        resolve();
      };
      this.once('destroyed', finish);
      tween.call(finish).start();
    });
  }

  override destroy(options?: Parameters<Container['destroy']>[0]) {
    this._group.clear();
    this._emitter.clear();
    super.destroy(options);
  }
}
