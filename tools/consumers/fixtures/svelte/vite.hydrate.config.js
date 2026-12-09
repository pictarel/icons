// Client bundle for the hydration test, compiled in development mode so that
// Svelte reports hydration mismatches.
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

export default defineConfig({
  mode: 'development',
  plugins: [svelte({ compilerOptions: { dev: true } })],
  logLevel: 'warn',
  build: {
    outDir: 'dist-client',
    minify: false,
    lib: { entry: 'src/entry-client.js', formats: ['es'], fileName: 'entry-client' },
  },
})
