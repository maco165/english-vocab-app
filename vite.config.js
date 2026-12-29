import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 開発サーバーは public の中のフォルダを開いても index.html を返さないので、ガイドなどの URL を補う
const guideInDev = {
  name: 'guide-in-dev',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      req.url = req.url.replace(/(\/(?:guide\/(?:[\w-]+\/)?|approach\/|grammar-map\/|japanese-learners\/|pronunciation\/|imagery\/|how-many-words\/|overlap\/|countries\/|world-map\/|connect\/|history\/|research\/))(?=$|\?)/, '$1index.html')
      next()
    })
  },
}

// 最初の画面 (クイズ) と単語データを、アプリの JS と同時に読み始める。
// React.lazy だけだと、アプリの JS を読んで動かすまで読み込みが始まらない
const preloadHome = {
  name: 'preload-home',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      if (!bundle) return html
      const home = Object.values(bundle).find((c) => c.type === 'chunk' && c.name === 'Quiz')
      return [home.fileName, ...home.imports].map((file) => ({
        tag: 'link',
        attrs: { rel: 'modulepreload', crossorigin: true, href: `/english-vocab-app/${file}` },
      }))
    },
  },
}

// https://vite.dev/config/
export default defineConfig({
  base: '/english-vocab-app/',
  plugins: [guideInDev, preloadHome, react()],
})
