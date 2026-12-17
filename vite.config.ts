import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// Capacitor は dist/ をアプリに同梱し、ファイルとして読み込むので相対パス（base: './'）にする
export default defineConfig({
  base: './',
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    outDir: 'dist',
    // フォント（約1MBずつ）を CSS に埋め込まず、別ファイルのまま出す
    assetsInlineLimit: 0,
  },
});
