import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 部署用 base
export default defineConfig({
  plugins: [react()],
  base: '/zk-maxbuffer-lab/',
  server: {
    port: 5180,
    proxy: {
      '/api': {
        target: 'http://localhost:18080',
        changeOrigin: true,
      },
    },
  },
})
