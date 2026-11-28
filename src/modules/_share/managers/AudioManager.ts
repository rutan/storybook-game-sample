/**
 * 音はすべて WebAudio で合成する（音声ファイルを使わない）。
 * ブラウザの自動再生の制限があるので、最初のクリックで resume() を呼ぶ。
 */

export type SeName = 'fly' | 'match' | 'timeUp' | 'button' | 'newRecord';
export type BgmName = 'title' | 'puzzle';

export const seNames: SeName[] = ['fly', 'match', 'timeUp', 'button', 'newRecord'];
export const bgmNames: BgmName[] = ['title', 'puzzle'];

interface Note {
  /** 何拍目から鳴らすか */
  at: number;
  /** MIDI のノート番号 */
  note: number;
  /** 何拍ぶん鳴らすか */
  length: number;
}

const BGM: Record<BgmName, { bpm: number; beats: number; wave: OscillatorType; notes: Note[] }> = {
  title: {
    bpm: 96,
    beats: 16,
    wave: 'triangle',
    notes: [60, 64, 67, 72, 71, 67, 64, 62, 60, 64, 67, 69, 67, 64, 62, 59].map((note, i) => ({
      at: i,
      note,
      length: 0.9,
    })),
  },
  puzzle: {
    bpm: 140,
    beats: 16,
    wave: 'square',
    notes: [
      ...[69, 72, 76, 72, 67, 71, 74, 71, 65, 69, 72, 69, 64, 67, 71, 74].map((note, i) => ({
        at: i,
        note,
        length: 0.5,
      })),
      ...[45, 43, 41, 40].map((note, i) => ({ at: i * 4, note, length: 3.5 })),
    ],
  },
};

const midiToHz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export class AudioManager {
  private _ctx: AudioContext | null = null;
  private _bgmGain: GainNode | null = null;
  private _seGain: GainNode | null = null;
  private _bgmVolume: number;
  private _seVolume: number;
  private _bgm: { name: BgmName; timer: number; nodes: Set<AudioScheduledSourceNode> } | null = null;

  constructor({ bgmVolume = 0.6, seVolume = 0.8 }: { bgmVolume?: number; seVolume?: number } = {}) {
    this._bgmVolume = bgmVolume;
    this._seVolume = seVolume;
  }

  get currentBgm() {
    return this._bgm?.name ?? null;
  }

  setVolume({ bgm, se }: { bgm?: number; se?: number }) {
    if (bgm !== undefined) this._bgmVolume = bgm;
    if (se !== undefined) this._seVolume = se;
    if (this._bgmGain) this._bgmGain.gain.value = this._bgmVolume * 0.25;
    if (this._seGain) this._seGain.gain.value = this._seVolume * 0.4;
  }

  /** ユーザー操作のあとに呼ぶ */
  resume() {
    void this._context().resume();
  }

  playSe(name: SeName, { pitch = 0 }: { pitch?: number } = {}) {
    const ctx = this._context();
    const t = ctx.currentTime;
    switch (name) {
      case 'fly':
        this._tone({ wave: 'sawtooth', from: 900, to: 200, start: t, duration: 0.18, out: this._seGain! });
        break;
      case 'match': {
        // 連鎖するほど音が高くなる
        const base = 72 + pitch * 2;
        [0, 4, 7].forEach((step, i) =>
          this._tone({
            wave: 'square',
            from: midiToHz(base + step),
            start: t + i * 0.05,
            duration: 0.12,
            out: this._seGain!,
          }),
        );
        break;
      }
      case 'timeUp':
        [72, 67, 64, 60].forEach((note, i) =>
          this._tone({
            wave: 'triangle',
            from: midiToHz(note),
            start: t + i * 0.12,
            duration: 0.2,
            out: this._seGain!,
          }),
        );
        break;
      case 'button':
        this._tone({ wave: 'sine', from: 880, to: 1320, start: t, duration: 0.06, out: this._seGain! });
        break;
      case 'newRecord':
        [72, 76, 79, 84].forEach((note, i) =>
          this._tone({ wave: 'square', from: midiToHz(note), start: t + i * 0.1, duration: 0.25, out: this._seGain! }),
        );
        break;
    }
  }

  playBgm(name: BgmName) {
    if (this._bgm?.name === name) return;
    this.stopBgm();

    const ctx = this._context();
    const { bpm, beats, wave, notes } = BGM[name];
    const beat = 60 / bpm;
    const nodes = new Set<AudioScheduledSourceNode>();
    let loopStart = ctx.currentTime + 0.05;

    // 1 ループぶんずつ、先に予約しておく
    const schedule = () => {
      for (const { at, note, length } of notes) {
        const osc = this._tone({
          wave,
          from: midiToHz(note),
          start: loopStart + at * beat,
          duration: length * beat,
          out: this._bgmGain!,
        });
        nodes.add(osc);
        osc.onended = () => nodes.delete(osc);
      }
      loopStart += beats * beat;
    };
    schedule();
    const timer = window.setInterval(() => {
      if (loopStart - ctx.currentTime < beat * 4) schedule();
    }, 200);

    this._bgm = { name, timer, nodes };
  }

  stopBgm() {
    if (!this._bgm) return;
    window.clearInterval(this._bgm.timer);
    for (const node of this._bgm.nodes) node.stop();
    this._bgm = null;
  }

  /** Story の切り替えやゲームの終了で呼ぶ */
  dispose() {
    this.stopBgm();
    void this._ctx?.close();
    this._ctx = null;
  }

  private _context() {
    if (!this._ctx) {
      this._ctx = new AudioContext();
      this._bgmGain = this._ctx.createGain();
      this._seGain = this._ctx.createGain();
      this._bgmGain.connect(this._ctx.destination);
      this._seGain.connect(this._ctx.destination);
      this.setVolume({});
    }
    return this._ctx;
  }

  private _tone({
    wave,
    from,
    to = from,
    start,
    duration,
    out,
  }: {
    wave: OscillatorType;
    from: number;
    to?: number;
    start: number;
    duration: number;
    out: AudioNode;
  }) {
    const ctx = this._context();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, start);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(1, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + duration + 0.02);
    return osc;
  }
}
