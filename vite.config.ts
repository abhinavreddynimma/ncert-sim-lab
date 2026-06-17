import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // relative base so assets resolve under the GitHub Pages project subpath
  base: './',
  plugins: [react()],
})
