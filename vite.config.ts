import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Runs api/product.ts while developing. On the live site Vercel runs it. */
function productApi(): Plugin {
  return {
    name: 'product-api',
    configureServer(server) {
      server.middlewares.use('/api/product', async (request, response) => {
        const { GET } = await server.ssrLoadModule('/api/product.ts')
        const answer: Response = await GET(
          new Request(new URL(request.originalUrl ?? '', 'http://localhost')),
        )
        response.statusCode = answer.status
        response.setHeader('content-type', 'application/json')
        response.end(await answer.text())
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), productApi()],
})
