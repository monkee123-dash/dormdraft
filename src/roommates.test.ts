import { expect, test } from 'vitest'
import { CATALOG, type Item } from './furniture'
import { changeCount, ownerOf, roomSides } from './roommates'

const room = { width: 4, length: 6, height: 2.4 }
const desk: Item = { ...CATALOG[1], id: 1, x: 1, z: 1, turn: 0 }

test('one person has the whole room, so there are no parts', () => {
  expect(roomSides({ roommates: ['Sam'], split: 'left to right' }, room)).toEqual([])
})

test('splits the room into equal parts either way', () => {
  const across = roomSides({ roommates: ['Sam', 'Alex'], split: 'left to right' }, room)
  expect(across.map(({ area }) => area)).toEqual([
    { left: 0, right: 2, top: 0, bottom: 6 },
    { left: 2, right: 4, top: 0, bottom: 6 },
  ])
  const down = roomSides({ roommates: ['', '', ''], split: 'top to bottom' }, room)
  expect(down.map(({ area }) => [area.top, area.bottom])).toEqual([[0, 2], [2, 4], [4, 6]])
})

test('uses a stand-in for a name that is empty', () => {
  const sides = roomSides({ roommates: ['  ', 'Alex '], split: 'left to right' }, room)
  expect(sides.map(({ name }) => name)).toEqual(['Roommate 1', 'Alex'])
})

test('a piece belongs to the part its middle is in, unless it is shared', () => {
  const sides = roomSides({ roommates: ['Sam', 'Alex'], split: 'left to right' }, room)
  expect(ownerOf(desk, sides, room)?.name).toBe('Sam')
  expect(ownerOf({ ...desk, x: 2.1 }, sides, room)?.name).toBe('Alex')
  expect(ownerOf({ ...desk, x: 99 }, sides, room)?.name).toBe('Alex')
  expect(ownerOf({ ...desk, shared: true }, sides, room)).toBeNull()
  expect(ownerOf(desk, [], room)).toBeNull()
})

test('changing how many people there are keeps the names that still fit', () => {
  expect(changeCount(['Sam'], 3)).toEqual(['Sam', '', ''])
  expect(changeCount(['Sam', 'Alex', 'Jo'], 2)).toEqual(['Sam', 'Alex'])
})
