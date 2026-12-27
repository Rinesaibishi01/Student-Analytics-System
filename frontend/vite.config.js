import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Shfletuesi flet vetëm me portin 5173; Vite i përcjell thirrjet /api te backend-i
    proxy: { '/api': 'http://localhost:5000' },
  },
})
