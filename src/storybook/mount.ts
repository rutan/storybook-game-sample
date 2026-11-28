import type { Application, Container } from 'pixi.js';
import { createApplication, createGameContext, type GameContext, MemoryStorage } from '$share';
import { createStageBackground, type StageBackground } from './stageBackground';

export type StoryArgs<Props> = Omit<Props, 'context'>;

const disposers = new WeakMap<HTMLElement, () => void>();

export function mount<Args>(create: (params: Args & { context: GameContext }) => Container) {
  return (
    args: Args,
    {
      canvasElement,
      abortSignal,
      globals,
    }: { canvasElement: HTMLElement; abortSignal: AbortSignal; globals: { stageBackground?: StageBackground } },
  ) => {
    const host = document.createElement('div');
    if (abortSignal.aborted) return host;

    // 既存の実行がある場合は dispose を呼び出す
    disposers.get(canvasElement)?.();

    let app: Application | undefined;
    let disposed = false;
    const dispose = () => {
      disposed = true;
      abortSignal.removeEventListener('abort', dispose);
      disposers.delete(canvasElement);
      app?.destroy(true, { children: true });
      app = undefined;
    };
    disposers.set(canvasElement, dispose);

    // Story の切り替えや HMR が発生した場合に dispose を呼び出す
    abortSignal.addEventListener('abort', dispose);

    void (async () => {
      const instance = await createApplication();
      if (disposed) {
        instance.destroy(true, { children: true });
        return;
      }

      app = instance;
      const context = await createGameContext(instance, new MemoryStorage());
      if (disposed) return;

      instance.stage.addChild(createStageBackground(globals.stageBackground ?? 'game', context));
      instance.stage.addChild(create({ ...args, context }));
      host.appendChild(instance.canvas);
    })().catch((error: unknown) => {
      if (disposed) return;

      dispose();
      host.textContent = String(error);
      console.error(error);
    });

    return host;
  };
}
