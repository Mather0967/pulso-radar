import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

/** Pulso (React). Lo sirve el Worker en /pulso-app/ y namecheap en /pulso (ver scripts/build.mjs). */
export default defineConfig({
  base: '/pulso-app/',
  plugins: [react()],
  // public/ es el build commiteado que sirve el Worker: Vite no copia estáticos propios.
  publicDir: false,
  resolve: {
    alias: {
      '@pulso-core': path.resolve(__dirname, '../../src'),
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: { fs: { allow: ['..', '../../src'] } },
  build: {
    outDir: 'public',
    emptyOutDir: true,
    // CSP de /pulso: script-src 'self' + nonce. Nada inline, nada data:.
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
  },
  test: { environment: 'jsdom', globals: true, setupFiles: ['./src/test-setup.ts'] },
})
