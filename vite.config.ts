import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  server: {
    host: process.env.BIND_HOST || '127.0.0.1',
    proxy: {
      '/api': 'http://127.0.0.1:' + (process.env.VIZPROLMS_PORT || process.env.MUTQAN_PORT || process.env.PORT || '4033'),
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      output: {
        // Split large vendor libraries out of the app entry so the shell loads faster
        // and vendor code caches separately from frequently changing app code.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('@livekit') || id.includes('livekit-client')) return 'vendor-livekit'
          if (id.includes('lucide-react')) return 'vendor-icons'
          if (id.includes('qrcode')) return 'vendor-qr'
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'vendor-react'
          return undefined
        },
      },
    },
  },
})
