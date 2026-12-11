import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backend = 'http://127.0.0.1:8000'
const proxy = {
  '^/demo/(api|health)(/|$)': backend,
  '/report': backend,
  '/slides': backend,
  '/download': backend,
  '/docs-assets': backend,
}

export default defineConfig({
  base: '/demo/',
  plugins: [react()],
  server: { port: 3000, proxy },
  preview: { port: 4174, proxy },
})
