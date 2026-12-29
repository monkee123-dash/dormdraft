import { expect, test } from 'vitest'
import { formatLength, fromFeetAndInches, parseNumber, toFeetAndInches } from './units'

test('rounds up to a whole foot instead of showing 12 inches', () => {
  expect(toFeetAndInches(0.912)).toEqual({ feet: 3, inches: 0 })
})

test('feet and inches survive a trip through metres', () => {
  expect(toFeetAndInches(fromFeetAndInches(11, 7))).toEqual({ feet: 11, inches: 7 })
})

test('formats a length in either unit', () => {
  expect(formatLength(3.2004, 'metres')).toBe('3.2 m')
  expect(formatLength(3.2004, 'feet')).toBe('10 ft 6 in')
  expect(formatLength(3.048, 'feet')).toBe('10 ft')
})

test('reads typed numbers and refuses anything else', () => {
  expect(parseNumber(' 3,5 ')).toBe(3.5)
  expect(parseNumber('4.')).toBe(4)
  expect(parseNumber('')).toBeNull()
  expect(parseNumber('-2')).toBeNull()
  expect(parseNumber('3m')).toBeNull()
})
