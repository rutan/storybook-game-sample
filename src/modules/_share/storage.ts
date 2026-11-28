export interface IStorage<T> {
  load(): T | null;
  save(data: T): void;
}

/**
 * メモリ上にデータを保持するゲームストレージ
 * テストやStorybookで使用する
 */
export class MemoryStorage<T> implements IStorage<T> {
  private _data: T | null;

  constructor(data: T | null = null) {
    this._data = data;
  }

  load() {
    return this._data;
  }

  save(data: T) {
    this._data = data;
  }
}

/**
 * localStorageを使ったゲームストレージ
 */
export class LocalStorage<T> implements IStorage<T> {
  private readonly _key: string;

  constructor(key: string) {
    this._key = key;
  }

  load(): T | null {
    try {
      const raw = window.localStorage.getItem(this._key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  save(data: T) {
    try {
      window.localStorage.setItem(this._key, JSON.stringify(data));
    } catch {
      // 保存できない環境（プライベートモード等）では何もしない
    }
  }
}
