import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import disastersHandler from './api/disasters.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    // Run the same API handler locally that Vercel uses in production.
    name: 'local-disaster-api',
    configureServer(server) {
      server.middlewares.use('/api/disasters', (req, res) => {
        res.status = (code) => { res.statusCode = code; return res }
        res.json = (data) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(data))
        }
        return disastersHandler(req, res)
      })
    },
  }],
})
