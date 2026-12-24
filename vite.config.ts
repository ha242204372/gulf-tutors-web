import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  server: {
    host: process.env.BIND_HOST || '127.0.0.1',
    proxy: {
      '/api': 'http://127.0.0.1:' + (process.env.MUTQAN_PORT || process.env.PORT || '4033'),
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
})
