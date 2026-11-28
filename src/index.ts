import '@fontsource/m-plus-rounded-1c/700.css';
import { main } from './main';

async function init() {
  const element = document.getElementById('root');
  if (!element) {
    throw new Error('Root element not found');
  }

  await main({ element });
}

init().catch((err) => {
  console.error(err);
});
