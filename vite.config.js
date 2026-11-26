import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 3532,
    strictPort: true,
    watch: {
      ignored: ['**/.shipstudio/**'],
    },
  },
  preview: {
    host: true,
    port: 3532,
    strictPort: true,
  },
})
