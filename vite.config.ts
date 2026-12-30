import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const publicHost = (() => {
  try { return new URL(process.env.PUBLIC_ORIGIN || '').hostname } catch { return '' }
})()
const api = 'http://127.0.0.1:' + (process.env.VIZPROLMS_PORT || process.env.MUTQAN_PORT || process.env.PORT || '4033')
const allowedHosts = ['localhost', ...(publicHost ? [publicHost] : [])]

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Absolute, so a page such as /tutors/some-name loads the same files as the home page.
  base: '/',
  // Hosts allowed to reach dev and preview: localhost plus the public origin's host (PUBLIC_ORIGIN).
  server: {
    host: process.env.BIND_HOST || '127.0.0.1',
    allowedHosts: allowedHosts,
    proxy: {
      // Keep the browser's Host header: the API compares it with the page's origin. The short form replaces it.
      '/api': { target: api, changeOrigin: false },
    },
  },
  preview: {
    allowedHosts: allowedHosts,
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
