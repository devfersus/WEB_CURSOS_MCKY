import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    headers: {
      // Evita que el navegador adivine el tipo MIME
      'X-Content-Type-Options': 'nosniff',
      // Impide que la app se embeba en iframes externos
      'X-Frame-Options': 'SAMEORIGIN',
      // No enviar referrer completo a dominios externos
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      // Fuerza HTTPS en el futuro (solo aplica cuando el servidor sea HTTPS)
      'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
    },
    proxy: {
      '/api': {
        target: 'http://localhost:5179',
        changeOrigin: true,
      }
    },
  },
})
