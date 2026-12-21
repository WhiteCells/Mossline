import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { themeHead } from '../frontend/themeHead'
import { webTheme } from '../frontend/brand'

const apiTarget = process.env.ML_DEV_API_TARGET || 'http://localhost:8081'

export default defineConfig({
  base: webTheme.base,
  resolve: { dedupe: ['react', '@astryxdesign/core', 'mermaid'] },
  plugins: [react(), themeHead(webTheme)],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
      '/uploads': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
})
