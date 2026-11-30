// @ts-check
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  vite: {
    // Source modules let the opening share geometry with the spine while deferring its scene renderer.
    resolve: { alias: [{ find: /^three$/, replacement: fileURLToPath(import.meta.resolve('three/src/Three.js')) }] },
  },
  site: 'https://portfolio.badismerakchi.com',
});
