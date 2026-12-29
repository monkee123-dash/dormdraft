import { afterEach, expect, test, vi } from 'vitest'
import { findLink, lookUp } from './shopLink'

afterEach(() => vi.unstubAllGlobals())

test('finds the link in whatever was pasted', () => {
  expect(findLink('Look at this! https://shop.example/desk?c=1 so cheap')).toBe('https://shop.example/desk?c=1')
  expect(findLink(' www.shop.example/desk ')).toBe('https://www.shop.example/desk')
  expect(findLink('a nice desk')).toBeNull()
  expect(findLink('desk')).toBeNull()
})

test("falls back on the link's words when a shop says no", async () => {
  vi.stubGlobal('fetch', async () => Response.json({ error: 'blocked' }, { status: 502 }))
  expect(await lookUp('https://shop.example/p/black-metal-bed-frame/123')).toMatchObject({
    name: 'Black metal bed frame',
    kind: 'bed',
    size: {},
    problem: expect.stringContaining("doesn't let"),
  })
})

test('copes when the server gives no proper answer', async () => {
  vi.stubGlobal('fetch', async () => new Response('<html>'))
  expect((await lookUp('https://shop.example/x')).problem).toContain("couldn't be opened")
})
