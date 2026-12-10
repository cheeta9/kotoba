import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages では https://cheeta9.github.io/kotoba/ に置くので、本番ビルドだけパスを合わせる
  base: process.env.GITHUB_ACTIONS ? '/kotoba/' : '/',
  plugins: [react()],
})
