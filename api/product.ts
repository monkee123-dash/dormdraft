// GET /api/product?url=... reads one shop page and answers with what is on it.
// It runs on Vercel, because a browser isn't allowed to read another site's pages.

import { FetchError, fetchPage } from '../shop/fetchPage.js'
import { readPage } from '../shop/readPage.js'

export async function GET(request: Request) {
  const link = new URL(request.url).searchParams.get('url') ?? ''
  try {
    const { html, url } = await fetchPage(link)
    const product = readPage(html, url)
    if (!product) return Response.json({ error: 'not-a-product' }, { status: 422 })
    return Response.json(product, {
      // The same link gives the same answer for a day, without asking the shop again.
      headers: { 'cache-control': 'public, s-maxage=86400' },
    })
  } catch (error) {
    const reason = error instanceof FetchError ? error.reason : 'unreachable'
    return Response.json({ error: reason }, { status: reason === 'bad-link' ? 400 : 502 })
  }
}
