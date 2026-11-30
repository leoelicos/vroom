/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Unusual ports so vroom never collides with other local apps.
export default defineConfig({
  plugins: [react()],
  server: { port: 6147, strictPort: true },
  preview: { port: 6148, strictPort: true },
  build: { target: 'es2023', sourcemap: true },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    restoreMocks: true,
  },
})
