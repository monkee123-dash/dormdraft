import { expect, test } from 'vitest'
import {
  CATALOG,
  fitItem,
  footprint,
  placeNew,
  rotateItem,
  snapItem,
  type Item,
} from './furniture'
import type { Opening } from './room'

const room = { width: 4, length: 5, height: 2.4 }
const door: Opening = { wall: 'top', width: 0.9, offset: 0 }
// 1.24 wide and 0.64 deep, in the middle of the room.
const [bedPiece, deskPiece] = CATALOG
const desk: Item = { ...deskPiece, id: 1, x: 2, z: 2.5, turn: 0 }

/** Distance from each side of the piece to the wall on that side. */
function gaps(item: Item, size = room) {
  const { width, length } = footprint(item)
  return {
    left: item.x - width / 2,
    right: size.width - item.x - width / 2,
    top: item.z - length / 2,
    bottom: size.length - item.z - length / 2,
  }
}

test('a quarter turn swaps the sides of the footprint', () => {
  expect(footprint({ ...deskPiece, turn: 0 })).toEqual({ width: 1.24, length: 0.64 })
  expect(footprint({ ...deskPiece, turn: 3 })).toEqual({ width: 0.64, length: 1.24 })
})

test('keeps furniture inside the room', () => {
  const outside = fitItem({ ...desk, x: -3, z: 99 }, room)
  expect(gaps(outside).left).toBeCloseTo(0)
  expect(gaps(outside).bottom).toBeCloseTo(0)
  expect(fitItem(desk, room)).toEqual(desk)
})

test('centres furniture that is too long for the room', () => {
  const small = { width: 2, length: 2, height: 2.4 }
  expect(fitItem({ ...desk, ...bedPiece, x: 1, z: 0 }, small).z).toBe(1)
})

test('snaps to a wall only when close to it', () => {
  const near = snapItem({ ...desk, x: 0.62 + 0.15 }, room)
  expect(gaps(near).left).toBeCloseTo(0)
  expect(near.z).toBe(2.5)

  const far = { ...desk, x: 0.62 + 0.25 }
  expect(snapItem(far, room)).toEqual(far)
})

test('snaps into a corner', () => {
  const corner = gaps(snapItem({ ...desk, x: 3.3, z: 4.6 }, room))
  expect(corner.right).toBeCloseTo(0)
  expect(corner.bottom).toBeCloseTo(0)
})

test('rotating keeps the middle in place, and four turns bring it back', () => {
  const once = rotateItem(desk, room)
  expect(once).toEqual({ ...desk, turn: 1 })
  const full = rotateItem(rotateItem(rotateItem(once, room), room), room)
  expect(full).toEqual(desk)
})

test('rotating against a wall keeps it against that wall', () => {
  const inCorner = snapItem({ ...desk, x: 4, z: 5 }, room)
  for (const item of [rotateItem(inCorner, room), rotateItem(rotateItem(inCorner, room), room)]) {
    expect(gaps(item).right).toBeCloseTo(0)
    expect(gaps(item).bottom).toBeCloseTo(0)
  }
})

test('new furniture goes against a wall, clear of the door and other furniture', () => {
  const items: Item[] = []
  for (const piece of [...CATALOG, ...CATALOG]) {
    items.push({ id: items.length, ...placeNew(piece, items, door, room) })
  }
  const areas = items.map((item) => {
    const { left, right, top, bottom } = gaps(item)
    expect(Math.min(left, right, top, bottom)).toBeCloseTo(0)
    return { left, top, right: room.width - right, bottom: room.length - bottom }
  })
  areas.push({ left: 0, top: 0, right: 0.9, bottom: 0.9 }) // inside the door
  areas.forEach((a, i) => {
    for (const b of areas.slice(i + 1)) {
      const shared =
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.001 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.001
      expect(shared).toBe(false)
    }
  })
})

test('new furniture goes in the middle when no wall has space', () => {
  const tiny = { width: 2, length: 2, height: 2.4 }
  expect(placeNew(bedPiece, [], door, tiny)).toEqual({ ...bedPiece, turn: 0, x: 1, z: 1 })
})
