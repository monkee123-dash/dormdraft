import { expect, test } from 'vitest'
import type { Kind } from './kinds.js'
import { findSize, readLength } from './sizes.js'

const INCH = 0.0254

function inches(text: string, kind: Kind = 'desk') {
  return Object.fromEntries(
    Object.entries(findSize(text, kind)).map(([side, metres]) => [
      side,
      Math.round((metres / INCH) * 1000) / 1000,
    ]),
  )
}

const desk = { width: 35, depth: 20, height: 30 }

test.each([
  ['letters after', '35"W x 20"D x 30"H'],
  ['letters in brackets', '35 inches (W) x 20 inches (D) x 30 inches (H)'],
  ['letters in another order', "Overall: 30'' H X 35'' W X 20'' D"],
  ['letters before', 'W 35" x D 20" x H 30"'],
  ['unit only at the end', '35 W x 20 D x 30 H in'],
  ['order given first', 'Dimensions (W x D x H): 35 x 20 x 30 inches'],
  ['one side on each line', 'Width: 35 "\nDepth: 20 "\nHeight: 30 "'],
  ['words before the side', 'Overall Width: 35 in\nProduct Depth: 20 in\nHeight - 30 in'],
  ['no labels', '35 x 20 x 30 inches'],
])('reads a size with %s', (_, text) => {
  expect(inches(text)).toEqual(desk)
})

test('reads fractions, however they are typed', () => {
  expect(inches('Width: 28 3/4 "\nDepth: 19 5/8 "')).toEqual({ width: 28.75, depth: 19.625 })
  expect(inches('28¾″W x 19⅝″D')).toEqual({ width: 28.75, depth: 19.625 })
})

test('reads metric sizes', () => {
  expect(findSize('MICKE desk, white, 105x50 cm', 'desk')).toEqual({ width: 1.05, depth: 0.5 })
  expect(readLength('735 mm')).toBeCloseTo(0.735)
})

test('takes two bare numbers as width and height for storage', () => {
  expect(findSize('Dresser, 80x100 cm', 'dresser')).toEqual({ width: 0.8, height: 1 })
})

test("uses a bed's length as its depth, and a desk's as its width", () => {
  expect(inches('80"L x 38"W x 14"H', 'bed')).toEqual({ width: 38, depth: 80, height: 14 })
  expect(inches('48"L x 24"W x 30"H', 'desk')).toEqual({ width: 48, depth: 24, height: 30 })
})

test("reads a mattress's thickness as its height", () => {
  expect(inches('Length: 79 1/2 "\nWidth: 59 7/8 "\nThickness: 5 7/8 "', 'bed')).toEqual({
    width: 59.875,
    depth: 79.5,
    height: 5.875,
  })
})

test('leaves out parts and packaging', () => {
  expect(inches('Seat width: 17 "\nWidth: 24 "\nPackaging\nWidth: 40 "\nHeight: 6 "', 'chair')).toEqual({
    width: 24,
  })
})

test('ignores numbers that are not sizes', () => {
  expect(findSize('Pack of 2 x 4 desks, holds 50 lb, 4.5 out of 5', 'desk')).toEqual({})
  expect(findSize('Width: 900 in', 'desk')).toEqual({})
})
