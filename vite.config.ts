/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // three.js alone is about 600 kB; it is its own chunk, loaded when Fire lab opens
    chunkSizeWarningLimit: 700,
  },
  test: {
    environment: 'jsdom',
    // room for a busy computer, where the full checks run
    testTimeout: 30_000,
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
