import { expect, test } from 'vitest'
import { CATALOG, rotateItem, type Item } from './furniture'
import { stepAfter, stepDone } from './guide'

const room = { width: 4, length: 5, height: 2.4 }
const bed: Item = { ...CATALOG[0], id: 1, x: 0.45, z: 1.065, turn: 0 }

test('tells adding, moving and turning apart', () => {
  expect(stepDone([], [bed])).toBe('add')
  expect(stepDone([bed], [{ ...bed, x: 2 }])).toBe('move')
  const turned = rotateItem(bed, room)
  expect(turned.x).not.toBe(bed.x)
  expect(stepDone([bed], [turned])).toBe('turn')
})

test('removing a piece or changing its price is no step', () => {
  expect(stepDone([bed], [])).toBeNull()
  expect(stepDone([bed], [{ ...bed, price: 20 }])).toBeNull()
})

test('the tour ends after the last step', () => {
  expect(stepAfter('add')).toBe('move')
  expect(stepAfter('next')).toBeNull()
})
