import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 開発サーバーは public の中のフォルダを開いても index.html を返さないので、ガイドの URL を補う
const guideInDev = {
  name: 'guide-in-dev',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      req.url = req.url.replace(/(\/guide\/(?:[\w-]+\/)?)(?=$|\?)/, '$1index.html')
      next()
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  base: '/english-vocab-app/',
  plugins: [guideInDev, react()],
})
