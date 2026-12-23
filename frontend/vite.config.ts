import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 托管在 /zk-maxbuffer-lab/ 子路径，构建时由工作流注入 VITE_BASE_PATH；
// 本地 dev/preview 与 Docker 部署（nginx 同时提供根路径）保持默认 '/'。
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || '/',
  server: {
    port: 3000,
    host: '127.0.0.1',
    proxy: {
      '/api': {
        target: 'http://localhost:28080',
        changeOrigin: true,
      },
    },
  },
})
