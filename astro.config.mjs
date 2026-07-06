import { defineConfig } from 'astro/config';
import tailwind from '@tailwindcss/vite';

// Static output (default). Tailwind v4 is wired through the Vite plugin,
// not @astrojs/tailwind (which targets v3).
export default defineConfig({
  site: 'https://diariz.app',
  vite: { plugins: [tailwind()] },
});
