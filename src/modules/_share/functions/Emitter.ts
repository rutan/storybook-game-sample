type Listener<T> = (event: T) => void;

/** イベントを受け取る側だけに見せるインターフェース */
export interface EmitterListener<T> {
  on(listener: Listener<T>): () => void;
  off(listener: Listener<T>): void;
}

/**
 * イベントの発行と購読を分けたエミッタ。
 * 部品は Emitter を private に持ち、外には listener（購読のみ）を公開する
 */
export class Emitter<T> {
  private _listeners = new Set<Listener<T>>();
  private _listener: EmitterListener<T> = {
    on: (listener) => {
      this._listeners.add(listener);
      return () => this._listeners.delete(listener);
    },
    off: (listener) => {
      this._listeners.delete(listener);
    },
  };

  get listener() {
    return this._listener;
  }

  emit(event: T) {
    const listeners = Array.from(this._listeners);
    for (const listener of listeners) listener(event);
  }

  clear() {
    this._listeners.clear();
  }
}
