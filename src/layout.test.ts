import { expect, test } from 'vitest'
import { findProblems } from './checks'
import { CATALOG, type Item } from './furniture'
import { isUntouched, readLayout, START, type Layout } from './layout'
import { packLayout, unpackLayout } from './shareLink'

const items: Item[] = CATALOG.map((piece, index) => ({
  ...piece,
  id: index + 1,
  x: 0.5 + index * 0.5,
  z: 1.065,
  turn: 1,
}))
items[4] = { ...items[4], shared: true }
items[0] = { ...items[0], source: 'home', done: true }
items[1] = {
  ...items[1],
  price: 45,
  shop: { link: 'https://www.ikea.com/desk?a=1', price: { amount: 49.99, currency: 'USD' } },
}
const layout: Layout = {
  ...START,
  units: 'feet',
  door: { ...START.door, hinge: 'end' },
  items,
  roommates: ['Zoë 🎸', 'Alex'],
  split: 'top to bottom',
  currency: 'INR',
  budget: 20000,
}

test('a layout comes back the same after being saved', () => {
  expect(readLayout(JSON.parse(JSON.stringify(layout)))).toEqual(layout)
})

test('a layout comes back the same from a link, and the link is safe in an address', async () => {
  const code = await packLayout(layout)
  expect(code).toMatch(/^[\w-]+$/)
  expect(await unpackLayout(code)).toEqual(layout)
})

test('pieces that only touch still only touch after coming through a link', async () => {
  // A third of a metre has no end, so it has to be rounded.
  const third = { ...CATALOG[0], width: 1 / 3 }
  const touching = [1 / 6, 1 / 2, 5 / 6].map((x, index) => ({ ...items[0], ...third, id: index + 1, x, turn: 0 as const }))
  const shared = await unpackLayout(await packLayout({ ...layout, items: touching }))
  expect(findProblems(shared!.items, shared!.door, shared!.size)).toEqual([])
})

test('a damaged link gives nothing instead of an error', async () => {
  const code = await packLayout(layout)
  expect(await unpackLayout(code.slice(0, -20))).toBeNull()
  expect(await unpackLayout('%%%')).toBeNull()
  expect(await unpackLayout('')).toBeNull()
})

test('data that is not a room is refused', () => {
  for (const wrong of [null, 'room', 7, [], {}, { size: { width: 'wide' } }]) {
    expect(readLayout(wrong)).toBeNull()
  }
})

test('sizes and positions that are out of range are pulled back in', () => {
  const read = readLayout({
    ...layout,
    size: { width: 9999, length: -4, height: 2.4 },
    items: [{ ...items[0], width: 1e9, x: -50 }],
  })
  expect(read?.size).toEqual({ width: 10, length: 2, height: 2.4 })
  expect(read?.items[0]).toMatchObject({ width: 5, x: 0 })
})

test('drops pieces that are not furniture and shop links that are not web pages', () => {
  const read = readLayout({
    ...layout,
    items: [
      { ...items[0], kind: 'spaceship' },
      { ...items[0], x: null },
      { ...items[0], id: 7, shop: { link: 'javascript:alert(1)', price: null } },
      { ...items[0], id: 7, color: 'url(https://example.com)' },
    ],
  })
  expect(read?.items.map(({ id }) => id)).toEqual([1, 2])
  expect(read?.items[0].shop).toBeUndefined()
  expect(read?.items[1].color).toBe('#b4bcc2')
})

test('knows when there is nothing to lose', () => {
  expect(isUntouched({ ...START, units: 'feet' })).toBe(true)
  expect(isUntouched({ ...START, currency: 'INR' })).toBe(true)
  expect(isUntouched({ ...START, budget: 100 })).toBe(false)
  expect(isUntouched(layout)).toBe(false)
})

test('prices that make no sense are dropped', () => {
  const read = readLayout({
    ...layout,
    currency: 'gold',
    budget: -5,
    items: [
      { ...items[0], price: -1, source: 'stolen' },
      { ...items[0], price: '12' },
      { ...items[0], price: 1e300 },
    ],
  })
  expect(read).toMatchObject({ currency: 'USD', budget: null })
  expect(read?.items.map(({ price }) => price)).toEqual([undefined, undefined, undefined])
  expect(read?.items[0].source).toBe('buy')
})
