import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// `--mode portal`: build estático que el portal RIVECT monta en /studio/automotora/ (Node, detrás del login de administrador).
// La CSP del portal no admite scripts en línea ni CDN: todo (fuentes incluidas) sale del bundle.
export default defineConfig(({ mode }) => ({
  base: mode === 'portal' ? '/studio/automotora/' : '/',
  plugins: [react(), tailwindcss()],
  build: { outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 0 },
}))
