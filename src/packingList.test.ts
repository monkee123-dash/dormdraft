import { expect, test } from 'vitest'
import { CATALOG, type Item } from './furniture'
import { START, type Layout } from './layout'
import { makeList, priceOf } from './packingList'

const [bed, desk, , , fridge] = CATALOG
const left = { x: 0.5, z: 1.5, turn: 0 as const }
const right = { ...left, x: START.size.width - 0.5 }
const shop = { link: 'https://www.ikea.com/desk', price: { amount: 50, currency: 'USD' } }

const items: Item[] = [
  { ...bed, ...left, id: 1, price: 999 },
  { ...desk, ...left, id: 2, source: 'buy', shop },
  { ...desk, ...right, id: 3, source: 'home', done: true },
  { ...fridge, ...right, id: 4, shared: true, price: 80 },
]
const layout: Layout = { ...START, items, roommates: ['Sam', 'Alex'] }
const usd = (amount: number) => [{ amount, currency: 'USD' }]

test('a typed price counts before the price from the shop', () => {
  expect(priceOf(items[1], 'INR')).toEqual({ amount: 50, currency: 'USD' })
  expect(priceOf({ ...items[1], price: 0 }, 'INR')).toEqual({ amount: 0, currency: 'USD' })
  expect(priceOf(items[3], 'INR')).toEqual({ amount: 80, currency: 'INR' })
  expect(priceOf(items[2], 'INR')).toBeNull()
})

test('puts each piece with its owner', () => {
  const { groups } = makeList(layout)
  expect(groups.map(({ side, items: own }) => [side?.name, own.map(({ id }) => id)])).toEqual([
    ['Sam', [1, 2]],
    ['Alex', [3]],
    [undefined, [4]],
  ])
})

test('only pieces to buy cost anything', () => {
  expect(makeList(layout).total).toEqual(usd(130))
})

test('roommates pay for their own pieces and an equal part of the shared ones', () => {
  expect(makeList(layout).shares.map(({ total }) => total)).toEqual([usd(90), usd(40)])
})

test('counts what is ticked, and what still needs a price', () => {
  expect(makeList(layout)).toMatchObject({ toDo: 3, done: 1, unpriced: 0 })
  const unpriced = items.map((item) => ({ ...item, price: undefined }))
  expect(makeList({ ...layout, items: unpriced }).unpriced).toBe(1)
})

test('someone living alone has one group and no shares', () => {
  const list = makeList({ ...layout, roommates: ['Sam'] })
  expect(list.groups).toHaveLength(1)
  expect(list.shares).toEqual([])
})
