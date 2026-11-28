import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  publicDir: false,
  resolve: { tsconfigPaths: true },
  build: { outDir: '_dist', assetsDir: 'bundle' },
});
