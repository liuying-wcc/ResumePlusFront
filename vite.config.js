import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // 开发环境代理到后端 8080（与后端联调）
    proxy: {
      '/auth':      { target: 'http://localhost:8080', changeOrigin: true },
      '/common':    { target: 'http://localhost:8080', changeOrigin: true },
      '/applicant': { target: 'http://localhost:8080', changeOrigin: true },
      '/recruiter': { target: 'http://localhost:8080', changeOrigin: true },
      '/admin':     { target: 'http://localhost:8080', changeOrigin: true },
      '/pay':       { target: 'http://localhost:8080', changeOrigin: true },
      '/msg':       { target: 'http://localhost:8080', changeOrigin: true },
      '/share':     { target: 'http://localhost:8080', changeOrigin: true },
      '/uploads':   { target: 'http://localhost:8080', changeOrigin: true }, // 头像等上传文件
      // WebSocket（消息实时推送）
      '/ws':        { target: 'ws://localhost:8080', ws: true },
    },
  },
})
