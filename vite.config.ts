import { crx } from '@crxjs/vite-plugin';
import { defineConfig } from 'vite';
import manifest from './manifest.config.ts';

export default defineConfig({
  plugins: [crx({ manifest, contentScripts: { standaloneFiles: ['src/content/block.ts'] } })],
  build: {
    target: 'esnext',
    sourcemap: false,
    emptyOutDir: true,
    outDir: 'dist',
    rolldownOptions: {
      input: {
        bookmarks: 'src/bookmarks.html'
      },
      output: {
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]'
      }
    }
  },
  publicDir: 'public'
});
