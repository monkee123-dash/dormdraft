import { expect, test } from 'vitest'
import { blocksSwing, findProblems, spaceAround } from './checks'
import { CATALOG, type Item } from './furniture'
import { doorSwing, WALLS, type Door } from './room'

const room = { width: 4, length: 5, height: 2.4 }
// Hinged at 1 m and reaching to 2 m along the top wall.
const door: Door = { wall: 'top', width: 1, offset: 1, hinge: 'start' }
const farDoor: Door = { ...door, wall: 'bottom', offset: 3 }

let lastId = 0
/** A piece one metre square, unless told otherwise. */
function piece(change: Partial<Item>): Item {
  lastId += 1
  return {
    ...{ id: lastId, kind: 'box', name: `Piece ${lastId}`, color: '#fff', source: 'buy' },
    ...{ width: 1, depth: 1, height: 1, x: 2, z: 2.5, turn: 0 },
    ...change,
  }
}

function texts(items: Item[], itsDoor = farDoor, size = room) {
  return findProblems(items, itsDoor, size).map(({ text }) => text)
}

test('warns about pieces that overlap, and not about ones that touch', () => {
  const desk = piece({ name: 'Desk', x: 1, z: 1 })
  expect(texts([desk, piece({ name: 'Bed', x: 1.9, z: 1 })])).toEqual(['Desk and Bed overlap'])
  expect(texts([desk, piece({ name: 'Bed', x: 2, z: 1 })])).toEqual([])
  expect(texts([desk, piece({ name: 'Desk', x: 1.5, z: 1 })])).toEqual(['Desk and another Desk overlap'])
})

test('uses the turned footprint', () => {
  const [bed] = CATALOG
  const upright = piece({ ...bed, x: 1, z: 2.5 })
  const box = piece({ name: 'Box', x: 2.4, z: 2.5 })
  expect(texts([upright, box])).toEqual([])
  expect(texts([{ ...upright, x: 1.2, turn: 1 }, box])).toEqual(['Twin XL bed and Box overlap'])
})

test('lets rugs lie under furniture and chairs go under desks', () => {
  const rug = piece({ kind: 'rug', name: 'Rug' })
  const chair = piece({ kind: 'chair', name: 'Chair' })
  const desk = piece({ kind: 'desk', name: 'Desk' })
  expect(texts([rug, chair, desk])).toEqual([])
  expect(texts([chair, piece({ kind: 'bed', name: 'Bed' })])).toEqual(['Chair and Bed overlap'])
  expect(texts([rug, piece({ kind: 'rug', name: 'Mat' })])).toEqual(['Rug and Mat overlap'])
})

test('lets low furniture go under a loft bed, but not tall furniture or under a low bed', () => {
  const loft = piece({ kind: 'bed', name: 'Loft bed', width: 0.97, depth: 2.03, height: 1.8 })
  const desk = piece({ kind: 'desk', name: 'Desk', height: 0.76 })
  const wardrobe = piece({ kind: 'wardrobe', name: 'Wardrobe', height: 1.82 })
  expect(texts([loft, desk])).toEqual([])
  expect(texts([desk, loft])).toEqual([])
  expect(texts([loft, wardrobe])).toEqual(['Loft bed and Wardrobe overlap'])
  expect(texts([{ ...loft, name: 'Bed', height: 0.6 }, desk])).toEqual(['Bed and Desk overlap'])
  expect(texts([{ ...loft, name: 'Bunk bed' }, desk])).toEqual(['Bunk bed and Desk overlap'])
})

test('the door swings into the room on every wall', () => {
  for (const wall of WALLS) {
    for (const hinge of ['start', 'end'] as const) {
      const { hinge: pin, shut, open, radius } = doorSwing({ ...door, wall, hinge }, room)
      expect(Math.hypot(shut.x - pin.x, shut.z - pin.z)).toBeCloseTo(radius)
      expect(Math.hypot(open.x - pin.x, open.z - pin.z)).toBeCloseTo(radius)
      expect(open.x >= 0 && open.x <= room.width && open.z >= 0 && open.z <= room.length).toBe(true)
    }
  }
})

test('warns when a piece is where the door swings', () => {
  const inside = piece({ name: 'Dresser', x: 1.5, z: 0.5 })
  expect(findProblems([inside], door, room)).toEqual([
    { text: 'The door hits Dresser', ids: [inside.id], blocksDoor: true },
  ])
  expect(texts([{ ...inside, x: 2.5 }], door)).toEqual([]) // beside it
  expect(texts([{ ...inside, z: 1.5 }], door)).toEqual([]) // just past it
  expect(texts([{ ...inside, kind: 'rug' }], door)).toEqual([])
})

test('the corner the door never reaches is free, and depends on the hinge', () => {
  // The far corner of the square around the swing, 0.2 m each way.
  const corner = { left: 1.8, right: 2.8, top: 0.8, bottom: 1.8 }
  expect(blocksSwing(corner, door, room)).toBe(false)
  expect(blocksSwing(corner, { ...door, hinge: 'end' }, room)).toBe(true)
})

test('warns when a piece is bigger than the room', () => {
  expect(texts([piece({ name: 'Sofa', width: 4.5 })])).toEqual(['The room is too small for Sofa'])
  expect(texts([piece({ name: 'Shelves', height: 2.5 })])).toEqual(['The room is too small for Shelves'])
})

test('measures the space to the walls and to furniture in between', () => {
  const item = piece({ x: 1, z: 2.5 })
  const beside = piece({ x: 3, z: 3 })
  const rug = piece({ kind: 'rug', x: 1, z: 4 })
  const spaces = spaceAround(item, [item, beside, rug], room)
  expect(spaces.map(({ side, distance }) => [side, distance])).toEqual([
    ['left', 0.5],
    ['right', 1],
    ['top', 2],
    ['bottom', 2],
  ])
  // The line is drawn where both pieces are: from 2.5 m to 3 m down the room.
  expect(spaces[1].from).toEqual({ x: 1.5, z: 2.75 })
  expect(spaces[1].to).toEqual({ x: 2.5, z: 2.75 })
})

test('leaves out sides that touch something', () => {
  const item = piece({ x: 0.5, z: 0.5 })
  const spaces = spaceAround(item, [item, piece({ x: 1.5, z: 0.5 })], room)
  expect(spaces.map(({ side }) => side)).toEqual(['bottom'])
})

test('leaves out a side that runs into another piece', () => {
  const item = piece({ x: 2, z: 2.5 })
  const spaces = spaceAround(item, [item, piece({ x: 1.2, z: 2.5 })], room)
  expect(spaces.map(({ side }) => side)).toEqual(['right', 'top', 'bottom'])
})
