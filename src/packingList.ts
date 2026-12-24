// The packing and shopping list, worked out from the furniture in the room.

import type { Item, Source } from './furniture'
import type { Layout } from './layout'
import { addUp, type Money } from './money'
import { ownerOf, roomSides, type Side } from './roommates'

export const SOURCE_LABELS: Record<Source, string> = {
  room: 'Comes with the room',
  home: 'Bring from home',
  buy: 'Buy',
}

/** What a tick means. Nothing has to be done for a piece that is already there. */
export const DONE_LABELS: Record<Source, string | null> = {
  room: null,
  home: 'Packed',
  buy: 'Bought',
}

/** A typed price counts before the shop's. Null if neither is known. */
export function priceOf({ price, shop }: Item, currency: string): Money | null {
  if (price !== undefined) return { amount: price, currency: shop?.price?.currency ?? currency }
  return shop?.price ?? null
}

/** The pieces of one roommate, or the shared ones when `side` is null. */
export type Group = { side: Side | null; items: Item[]; total: Money[] }

function totalOf(items: Item[], currency: string) {
  const prices = items
    .filter(({ source }) => source === 'buy')
    .flatMap((item) => priceOf(item, currency) ?? [])
  return addUp(prices, currency)
}

export function makeList(layout: Layout) {
  const { items, size, currency } = layout
  const sides = roomSides(layout, size)
  const group = (side: Side | null): Group => {
    const own = items.filter((item) => ownerOf(item, sides, size) === side)
    return { side, items: own, total: totalOf(own, currency) }
  }
  const shared = group(null)
  const groups = [...sides.map(group), shared].filter((each) => each.items.length > 0)

  const toBuy = items.filter(({ source }) => source === 'buy')
  const toDo = items.filter(({ source }) => DONE_LABELS[source])
  return {
    groups,
    total: totalOf(items, currency),
    /** What each roommate pays: their own pieces and an equal part of the shared ones. */
    shares: sides.map((side) => {
      const part = shared.total.map((money) => ({ ...money, amount: money.amount / sides.length }))
      return { side, total: addUp([...group(side).total, ...part], currency) }
    }),
    hasSharedCosts: shared.total.length > 0,
    unpriced: toBuy.filter((item) => !priceOf(item, currency)).length,
    toDo: toDo.length,
    done: toDo.filter(({ done }) => done).length,
  }
}
