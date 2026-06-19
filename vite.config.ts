import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        shelf: resolve(__dirname, 'index.html'),
        reader: resolve(__dirname, 'read/index.html'),
      },
    },
  },
})
