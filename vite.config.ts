import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Middleware exclusivamente de desenvolvimento local (NUNCA entra no dist/ de produção)
function localPrivateCasesPlugin() {
  return {
    name: 'edy-local-private-cases',
    configureServer(server: { middlewares: { use: (fn: (req: { url?: string }, res: { setHeader: (k: string, v: string) => void; end: (b: string) => void }, next: () => void) => void) => void } }) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/__local-private-cases.json') {
          const filePath = path.resolve(__dirname, 'local-private', 'cases.json')
          if (fs.existsSync(filePath)) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.setHeader('Cache-Control', 'no-store')
            res.end(fs.readFileSync(filePath, 'utf-8'))
            return
          }
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end('[]')
          return
        }
        next()
      })
    },
  }
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), localPrivateCasesPlugin()],
  server: {
    host: '127.0.0.1',
    port: 5195,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/scheduler/')
          ) {
            return 'vendor-react'
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'vendor-icons'
          }
          if (id.includes('src/data/catalog.index.json')) {
            return 'data-catalog'
          }
        },
      },
    },
  },
})
