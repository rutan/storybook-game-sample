import { createApplication, createGameContext, LocalStorage } from '$share';
import { AppShell } from './AppShell';

export async function main({ element }: { element: HTMLElement }) {
  const app = await createApplication();
  try {
    const context = await createGameContext(app, new LocalStorage('storybook-pixi-game-example'));
    const appShell = new AppShell(context);
    await appShell.init();
    element.appendChild(app.canvas);

    return { app, context };
  } catch (error) {
    app.destroy(true, { children: true });
    throw error;
  }
}
