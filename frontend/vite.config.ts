import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    host: '0.0.0.0',
    allowedHosts: ['ossd.iph.local', '172.18.75.33', '10.18.3.249', '192.168.1.73'],
    port: 5170,
    strictPort: true,
    hmr: {
      protocol: 'wss://',
      host: 'ossd.iph.local',
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      }
    }
  }
})
