import type { IStorage } from '../storage';

export interface SaveData {
  bestScore: number;
  bgmVolume: number;
  seVolume: number;
}

export function createDefaultSaveData(): SaveData {
  return { bestScore: 0, bgmVolume: 0.6, seVolume: 0.8 };
}

export class SaveManager {
  private readonly _storage: IStorage<SaveData>;
  private _data: SaveData;

  constructor(storage: IStorage<SaveData>) {
    this._storage = storage;
    const { bestScore, bgmVolume, seVolume } = { ...createDefaultSaveData(), ...storage.load() };
    this._data = { bestScore, bgmVolume, seVolume };
  }

  get data(): Readonly<SaveData> {
    return this._data;
  }

  update(patch: Partial<SaveData>) {
    this._data = { ...this._data, ...patch };
    this._storage.save(this._data);
  }

  /** 自己ベストを更新したら true */
  submitScore(score: number) {
    if (score <= this._data.bestScore) return false;
    this.update({ bestScore: score });
    return true;
  }
}
