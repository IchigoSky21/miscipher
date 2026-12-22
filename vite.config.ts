import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths, so the build works at a domain root and in a subfolder.
  base: './',
  plugins: [svelte()],
});
