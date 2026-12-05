import { defineConfig } from 'vite';

// Relative base so the build can be dropped on GitHub Pages, Cloudflare Pages,
// Netlify or any static file host (including subdirectories) without changes.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 4096,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
});
