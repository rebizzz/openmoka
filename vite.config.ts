import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'path';

function stripCrossOrigin(): Plugin {
  return {
    name: 'strip-crossorigin',
    transformIndexHtml(html) {
      return html.replace(/ crossorigin/g, '');
    },
  };
}

export default defineConfig({
  clearScreen: false,
  plugins: [stripCrossOrigin()],
  server: {
    port: 1420,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        panel: resolve(__dirname, 'panel.html'),
        walk: resolve(__dirname, 'walk.html'),
      },
    },
  },
});
