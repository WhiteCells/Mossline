import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { themeHead } from './src/theme/themeHead'

const apiTarget = process.env.ML_DEV_API_TARGET || 'http://localhost:8081'

export default defineConfig({
  plugins: [react(), themeHead()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
      '/uploads': { target: apiTarget, changeOrigin: true },
    },
  },
})
