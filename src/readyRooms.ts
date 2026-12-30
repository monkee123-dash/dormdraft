// Rooms that are already furnished, to start from instead of an empty floor.
// Every one has to pass the app's own checks, which readyRooms.test.ts makes sure of.

import { KINDS, type ItemSize, type Kind } from '../shop/kinds'
import { CATALOG, type Item, type Piece, type Source, type Turn } from './furniture'
import { layoutOf, type Layout } from './layout'
import { changeCount, type Split } from './roommates'
import type { Door, Opening, RoomSize } from './room'

export type ReadyRoom = {
  name: string
  people: number
  split: Split
  size: RoomSize
  door: Door
  window: Opening
  items: Item[]
}

/** A piece from the furniture list. */
function typical(kind: Kind): Piece {
  const piece = CATALOG.find((option) => option.kind === kind)
  if (!piece) throw new Error(`There is no ${kind} in the furniture list`)
  return piece
}

/** A piece that isn't on the list, at its kind's usual size unless told otherwise. */
function other(kind: Kind, name: string, color: string, source: Source, size: Partial<ItemSize> = {}): Piece {
  return { kind, name, ...KINDS[kind].size, ...size, color, source }
}

const bed = typical('bed')
const desk = typical('desk')
const dresser = typical('dresser')
const wardrobe = typical('wardrobe')
const fridge = typical('microfridge')
const chair = other('chair', 'Desk chair', '#6b7f8c', 'room')
const nightstand = other('nightstand', 'Nightstand', '#c9a77c', 'buy')
const rug = other('rug', 'Rug', '#d9cfae', 'buy', { width: 1.2, depth: 1.7 })

// The wall behind a piece, as the turn that puts its back there.
const TOP: Turn = 0
const RIGHT: Turn = 1
const BOTTOM: Turn = 2
const LEFT: Turn = 3

/** A piece, the middle of where it stands, the wall behind it and if it is shared. */
type Spot = [piece: Piece, x: number, z: number, turn: Turn, shared?: 'shared']

function place(spots: Spot[]): Item[] {
  return spots.map(([piece, x, z, turn, shared], index) => ({
    ...piece,
    ...(shared && { shared: true }),
    ...{ id: index + 1, x, z, turn },
  }))
}

export const READY_ROOMS: ReadyRoom[] = [
  {
    name: 'Desk by the window',
    people: 1,
    split: 'left to right',
    size: { width: 3.2, length: 3.4, height: 2.4 },
    door: { wall: 'bottom', width: 0.9, offset: 0.3, hinge: 'start' },
    window: { wall: 'top', width: 1.5, offset: 1.2 },
    items: place([
      [bed, 0.45, 1.065, TOP],
      [nightstand, 1.125, 0.2, TOP],
      [desk, 1.97, 0.32, TOP],
      [chair, 1.97, 0.8, BOTTOM],
      [dresser, 2.96, 1.2, RIGHT],
      [fridge, 2.95, 2.2, RIGHT],
      [wardrobe, 2.9, 2.945, RIGHT],
      [rug, 1.8, 1.9, TOP],
    ]),
  },
  {
    name: 'A side each',
    people: 2,
    split: 'left to right',
    size: { width: 4.3, length: 4, height: 2.4 },
    door: { wall: 'bottom', width: 0.9, offset: 1.7, hinge: 'start' },
    window: { wall: 'top', width: 1.5, offset: 1.4 },
    items: place([
      [bed, 0.45, 1.065, TOP],
      [desk, 1.52, 0.32, TOP],
      [chair, 1.52, 0.8, BOTTOM],
      [dresser, 0.24, 2.6, LEFT],
      [wardrobe, 0.3, 3.5, LEFT],
      [bed, 3.85, 1.065, TOP],
      [desk, 2.78, 0.32, TOP],
      [chair, 2.78, 0.8, BOTTOM],
      [dresser, 4.06, 2.6, RIGHT],
      [wardrobe, 4, 3.5, RIGHT],
      [fridge, 1.1, 3.75, BOTTOM, 'shared'],
      [rug, 2.15, 2.1, RIGHT, 'shared'],
    ]),
  },
  {
    name: 'Study wall',
    people: 2,
    split: 'top to bottom',
    size: { width: 4.3, length: 4, height: 2.4 },
    door: { wall: 'right', width: 0.9, offset: 1.55, hinge: 'start' },
    window: { wall: 'left', width: 1.5, offset: 1.25 },
    items: place([
      [bed, 1.765, 0.45, LEFT],
      [nightstand, 0.2, 0.3, LEFT],
      [desk, 0.32, 1.38, LEFT],
      [chair, 0.8, 1.38, RIGHT],
      [dresser, 3.25, 0.24, TOP],
      [wardrobe, 4, 0.455, RIGHT],
      [bed, 1.765, 3.55, LEFT],
      [nightstand, 0.2, 3.7, LEFT],
      [desk, 0.32, 2.62, LEFT],
      [chair, 0.8, 2.62, RIGHT],
      [dresser, 3.25, 3.76, BOTTOM],
      [wardrobe, 4, 3.545, RIGHT],
      [fridge, 4.05, 1.2, RIGHT, 'shared'],
      [rug, 2.2, 2, RIGHT, 'shared'],
    ]),
  },
  {
    name: 'Room for three',
    people: 3,
    split: 'left to right',
    size: { width: 5.5, length: 4.6, height: 2.4 },
    door: { wall: 'bottom', width: 0.9, offset: 2.65, hinge: 'end' },
    window: { wall: 'top', width: 1.9, offset: 0.7 },
    items: place([
      [bed, 0.45, 1.065, TOP],
      [desk, 0.32, 2.9, LEFT],
      [chair, 0.8, 2.9, RIGHT],
      [wardrobe, 0.455, 4.3, BOTTOM],
      [dresser, 1.35, 4.36, BOTTOM],
      [bed, 2.3, 1.065, TOP],
      [desk, 2.47, 2.45, TOP],
      [chair, 2.47, 2.93, BOTTOM],
      [wardrobe, 3.205, 0.3, TOP],
      [dresser, 2.245, 4.36, BOTTOM],
      [bed, 5.05, 1.065, TOP],
      [desk, 5.18, 2.9, RIGHT],
      [chair, 4.7, 2.9, LEFT],
      [wardrobe, 5.045, 4.3, BOTTOM],
      [dresser, 4.15, 4.36, BOTTOM],
      [fridge, 3.95, 0.25, TOP, 'shared'],
    ]),
  },
]

/** Swaps in a ready-made room, keeping what isn't about the room itself. */
export function fillFrom(ready: ReadyRoom, layout: Layout): Layout {
  const { people, split, size, door, window, items } = ready
  const roommates = changeCount(layout.roommates, people)
  return { ...layoutOf(layout), split, size, door, window, items, roommates }
}

/** True while a ready-made room is just as it came, so swapping it loses nothing. */
export function isReadyRoom({ size, door, window, items }: Layout) {
  const plan = (room: Pick<Layout, 'size' | 'door' | 'window' | 'items'>) =>
    JSON.stringify([
      [room.size.width, room.size.length, room.size.height],
      [room.door, room.window].map(({ wall, width, offset }) => [wall, width, offset]),
      room.door.hinge,
      room.items.map((item) => [
        ...[item.name, item.width, item.depth, item.height, item.color, item.source],
        ...[item.x, item.z, item.turn, item.shared, item.price, item.done],
      ]),
    ])
  const current = plan({ size, door, window, items })
  return READY_ROOMS.some((ready) => plan(ready) === current)
}
