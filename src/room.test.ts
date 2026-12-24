import { expect, test } from 'vitest'
import { fitOpening, openingsOverlap, solidStretches, type Opening } from './room'

const size = { width: 3, length: 5, height: 2.4 }

test('slides an opening back onto a wall that got shorter', () => {
  const door: Opening = { wall: 'bottom', width: 1, offset: 4 }
  expect(fitOpening(door, size)).toEqual({ wall: 'bottom', width: 1, offset: 2 })
  expect(fitOpening({ ...door, wall: 'left' }, size).offset).toBe(4)
})

test('narrows an opening that is wider than its wall', () => {
  expect(fitOpening({ wall: 'top', width: 4, offset: 1 }, size)).toEqual({
    wall: 'top',
    width: 3,
    offset: 0,
  })
})

test('openings overlap only when they share part of one wall', () => {
  const door: Opening = { wall: 'top', width: 1, offset: 0 }
  expect(openingsOverlap(door, { wall: 'top', width: 1, offset: 0.5 })).toBe(true)
  expect(openingsOverlap(door, { wall: 'top', width: 1, offset: 1 })).toBe(false)
  expect(openingsOverlap(door, { wall: 'left', width: 1, offset: 0 })).toBe(false)
})

test('cuts openings out of a wall', () => {
  const door: Opening = { wall: 'top', width: 1, offset: 0 }
  const window: Opening = { wall: 'top', width: 1, offset: 1.5 }
  expect(solidStretches(3, [window, door])).toEqual([[1, 1.5], [2.5, 3]])
  expect(solidStretches(3, [])).toEqual([[0, 3]])
})
