import type { MiniRandom } from '@rutan/mini-random';

export type BlockColor = number;

export interface Block {
  id: number;
  color: BlockColor;
}

export interface Point {
  x: number;
  y: number;
}

export interface PlacedBlock extends Point, Block {}

export type BoardStep =
  | { type: 'fly'; blocks: PlacedBlock[] }
  | {
      type: 'fall';
      moves: { id: number; x: number; fromY: number; toY: number }[];
      spawns: (PlacedBlock & { fromY: number })[];
    }
  | { type: 'match'; chain: number; blocks: PlacedBlock[]; score: number };

export interface ClickResult {
  steps: BoardStep[];
  score: number;
  maxChain: number;
}

export interface BoardOptions {
  cols: number;
  rows: number;
  colorCount: number;
  random: MiniRandom;
  initial?: BlockColor[][];
  nextColors?: BlockColor[];
}

export class Board {
  readonly cols: number;
  readonly rows: number;
  readonly colorCount: number;

  private _cells: (Block | null)[][];
  private _random: MiniRandom;
  private _nextColors: BlockColor[];
  private _lastId = 0;

  constructor({ cols, rows, colorCount, random, initial, nextColors = [] }: BoardOptions) {
    this.cols = cols;
    this.rows = rows;
    this.colorCount = colorCount;
    this._random = random;
    this._nextColors = [...nextColors];
    this._cells = initial ? this._fromColors(initial) : this._generate();
  }

  get(x: number, y: number): Block | null {
    return this._cells[y]?.[x] ?? null;
  }

  toColors(): BlockColor[][] {
    return this._cells.map((row) => row.map((cell) => cell?.color ?? -1));
  }

  blocks(): PlacedBlock[] {
    const result: PlacedBlock[] = [];
    this._forEach((x, y, block) => {
      if (block) result.push({ x, y, ...block });
    });
    return result;
  }

  /**
   * 上下左右につながっている同じ色のブロックを返す
   */
  findGroup(x: number, y: number): PlacedBlock[] {
    const start = this.get(x, y);
    if (!start) return [];

    const visited = new Set<string>();
    const result: PlacedBlock[] = [];
    const stack: Point[] = [{ x, y }];
    while (stack.length > 0) {
      const p = stack.pop()!;
      const key = `${p.x},${p.y}`;
      if (visited.has(key)) continue;
      visited.add(key);

      const block = this.get(p.x, p.y);
      if (!block || block.color !== start.color) continue;
      result.push({ ...p, ...block });
      stack.push({ x: p.x + 1, y: p.y }, { x: p.x - 1, y: p.y }, { x: p.x, y: p.y + 1 }, { x: p.x, y: p.y - 1 });
    }
    return result;
  }

  /**
   * 指定座標のブロックをクリックしたときの処理
   */
  click(x: number, y: number): ClickResult {
    const steps: BoardStep[] = [];
    const group = this.findGroup(x, y);
    if (group.length === 0) return { steps, score: 0, maxChain: 0 };

    // 1. クリックしたかたまりが飛んでいく
    for (const b of group) this._cells[b.y][b.x] = null;
    steps.push({ type: 'fly', blocks: group });

    // 2. 落ちる → 揃ったら消える、を落ち着くまで繰り返す
    let score = 0;
    let chain = 0;
    for (;;) {
      steps.push(this._fall());

      const matched = this.findMatches();
      if (matched.length === 0) break;

      chain++;
      const matchScore = 10 * matched.length * chain;
      score += matchScore;
      for (const b of matched) this._cells[b.y][b.x] = null;
      steps.push({ type: 'match', chain, blocks: matched, score: matchScore });
    }

    return { steps, score, maxChain: chain };
  }

  /**
   * 縦/横に3つ以上繋がるブロックを返す
   */
  findMatches(): PlacedBlock[] {
    const marked = new Set<string>();
    const scan = (lines: Point[][]) => {
      for (const line of lines) {
        let runStart = 0;
        for (let i = 1; i <= line.length; ++i) {
          const prev = this.get(line[i - 1].x, line[i - 1].y);
          const cur = i < line.length ? this.get(line[i].x, line[i].y) : null;
          if (cur && prev && cur.color === prev.color) continue;
          if (prev && i - runStart >= 3) {
            for (let j = runStart; j < i; ++j) {
              marked.add(`${line[j].x},${line[j].y}`);
            }
          }
          runStart = i;
        }
      }
    };

    const rows = Array.from({ length: this.rows }, (_, y) => Array.from({ length: this.cols }, (_, x) => ({ x, y })));
    const cols = Array.from({ length: this.cols }, (_, x) => Array.from({ length: this.rows }, (_, y) => ({ x, y })));
    scan(rows);
    scan(cols);

    return [...marked].map((key) => {
      const [x, y] = key.split(',').map(Number);
      return { x, y, ...this.get(x, y)! };
    });
  }

  private _fall(): Extract<BoardStep, { type: 'fall' }> {
    const moves: Extract<BoardStep, { type: 'fall' }>['moves'] = [];
    const spawns: Extract<BoardStep, { type: 'fall' }>['spawns'] = [];

    for (let x = 0; x < this.cols; ++x) {
      // 下から詰める
      let writeY = this.rows - 1;
      for (let y = this.rows - 1; y >= 0; --y) {
        const block = this._cells[y][x];
        if (!block) continue;
        if (y !== writeY) {
          this._cells[writeY][x] = block;
          this._cells[y][x] = null;
          moves.push({ id: block.id, x, fromY: y, toY: writeY });
        }
        --writeY;
      }

      // 空いたところに、画面の上から降らせる
      const emptyCount = writeY + 1;
      for (let y = writeY; y >= 0; --y) {
        const block = this._createBlock(this._nextColor());
        this._cells[y][x] = block;
        spawns.push({ ...block, x, y, fromY: y - emptyCount });
      }
    }

    return { type: 'fall', moves, spawns };
  }

  private _generate(): (Block | null)[][] {
    const colors: BlockColor[][] = [];

    for (let y = 0; y < this.rows; ++y) {
      colors.push([]);
      for (let x = 0; x < this.cols; ++x) {
        const ng = new Set<BlockColor>();
        if (x >= 2 && colors[y][x - 1] === colors[y][x - 2]) ng.add(colors[y][x - 1]);
        if (y >= 2 && colors[y - 1][x] === colors[y - 2][x]) ng.add(colors[y - 1][x]);
        const candidates = [...Array(this.colorCount).keys()].filter((c) => !ng.has(c));
        colors[y].push(candidates[this._random.randInt(candidates.length)]);
      }
    }

    return this._fromColors(colors);
  }

  private _fromColors(colors: BlockColor[][]) {
    if (colors.length !== this.rows || colors.some((row) => row.length !== this.cols)) {
      throw new Error(`initial must be ${this.rows} x ${this.cols}`);
    }

    return colors.map((row) => row.map((color) => this._createBlock(color)));
  }

  private _nextColor(): BlockColor {
    return this._nextColors.shift() ?? this._random.randInt(this.colorCount);
  }

  private _createBlock(color: BlockColor): Block {
    return { id: ++this._lastId, color };
  }

  private _forEach(func: (x: number, y: number, block: Block | null) => void) {
    for (let y = 0; y < this.rows; ++y) {
      for (let x = 0; x < this.cols; ++x) {
        func(x, y, this._cells[y][x]);
      }
    }
  }
}
