import { expect, test } from 'vitest'
import { findProblems } from './checks'
import { areaOf, fitItem } from './furniture'
import { readLayout, START } from './layout'
import { fillFrom, isReadyRoom, READY_ROOMS } from './readyRooms'
import { fitOpening, openingsOverlap } from './room'
import { ownerOf, roomSides } from './roommates'

test.each(READY_ROOMS)('$name has no warnings and stands as it was drawn', (ready) => {
  const { size, door, window, items } = ready
  expect(findProblems(items, door, size)).toEqual([])
  expect(fitOpening(door, size)).toEqual(door)
  expect(fitOpening(window, size)).toEqual(window)
  expect(openingsOverlap(door, window)).toBe(false)
  for (const item of items) {
    const [asDrawn, inRoom] = [areaOf(item), areaOf(fitItem(item, size))]
    expect(inRoom.left).toBeCloseTo(asDrawn.left)
    expect(inRoom.top).toBeCloseTo(asDrawn.top)
  }
})

test.each(READY_ROOMS)('$name gives everyone a bed, desk, chair, dresser and wardrobe', (ready) => {
  const layout = fillFrom(ready, START)
  const sides = roomSides(layout, ready.size)
  const owners = sides.length > 0 ? sides : [null]
  for (const owner of owners) {
    const own = ready.items.filter((item) => ownerOf(item, sides, ready.size) === owner)
    const kinds = own.map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining(['bed', 'desk', 'chair', 'dresser', 'wardrobe']))
  }
})

test('keeps units, money and names, and gives the room the right number of people', () => {
  const mine = { ...START, units: 'feet' as const, budget: 300, roommates: ['Sam'] }
  const filled = fillFrom(READY_ROOMS[1], mine)
  expect(filled).toMatchObject({ units: 'feet', budget: 300, roommates: ['Sam', ''] })
  expect(fillFrom(READY_ROOMS[0], filled).roommates).toEqual(['Sam'])
})

test('knows an unchanged ready-made room, also after saving, from one with changes', () => {
  const filled = fillFrom(READY_ROOMS[1], START)
  const saved = readLayout(JSON.parse(JSON.stringify(filled)))!
  expect(isReadyRoom(filled)).toBe(true)
  expect(isReadyRoom(saved)).toBe(true)
  expect(isReadyRoom(START)).toBe(false)
  const ticked = saved.items.map((item) => ({ ...item, done: true }))
  expect(isReadyRoom({ ...saved, items: ticked })).toBe(false)
})
