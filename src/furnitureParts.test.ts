import { expect, test } from 'vitest'
import { KIND_NAMES, KINDS } from '../shop/kinds'
import { furnitureParts } from './furnitureParts'

// Each kind at its usual size, and at sizes people might type by mistake.
const cases = KIND_NAMES.flatMap((kind) => {
  const { size, color } = KINDS[kind]
  return [
    size,
    { width: 0.1, depth: 0.1, height: 0.02 },
    { width: 0.2, depth: 0.3, height: 2.4 },
    { width: 3, depth: 2.5, height: 0.4 },
    { width: 1.4, depth: 2.1, height: 1 },
    { width: 1, depth: 2, height: 1.9 },
  ].map((dimensions) => ({ kind, name: 'Thing', color, ...dimensions }))
})

test.each(cases)('$kind of $width x $depth x $height fills its size exactly', (piece) => {
  const parts = furnitureParts(piece)
  for (const part of parts) {
    expect(Math.min(part.width, part.height, part.depth)).toBeGreaterThan(0)
  }
  const furthest = (start: 'x' | 'y' | 'z', size: 'width' | 'height' | 'depth') => [
    Math.min(...parts.map((part) => part[start])),
    Math.max(...parts.map((part) => part[start] + part[size])),
  ]
  for (const [[from, to], size] of [
    [furthest('x', 'width'), piece.width],
    [furthest('y', 'height'), piece.height],
    [furthest('z', 'depth'), piece.depth],
  ] as const) {
    expect(from).toBeCloseTo(0, 5)
    expect(to).toBeCloseTo(size, 5)
  }
})
