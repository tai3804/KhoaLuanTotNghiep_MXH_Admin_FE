import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Mặc định proxy /api về gateway local; đặt VITE_DEV_PROXY_TARGET trong .env.local để trỏ vào BE đã deploy
  const proxyTarget = loadEnv(mode, process.cwd(), '').VITE_DEV_PROXY_TARGET || 'http://localhost:8080'
  return {
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: proxyTarget,
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/recharts')) {
            return 'vendor-charts'
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons'
          }
          if (
            id.includes('node_modules/react') ||
            id.includes('node_modules/react-dom') ||
            id.includes('node_modules/react-router-dom') ||
            id.includes('node_modules/@reduxjs') ||
            id.includes('node_modules/react-redux')
          ) {
            return 'vendor-react'
          }
        },
      },
    },
  },
}
})
