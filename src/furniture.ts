// What furniture is, and the rules for where it can stand in the room.
// All lengths are in metres. x and z are plan positions, as in Room3D.

import type { ItemSize, Kind } from '../shop/kinds'
import { clamp, type Opening, type Range, type RoomSize, type Wall } from './room'

/** Where a piece comes from: already in the room, brought from home, or bought. */
export type Source = 'room' | 'home' | 'buy'

export const SOURCES: Source[] = ['room', 'home', 'buy']

/**
 * A piece of furniture before it is in the room. Every piece carries its own
 * size, so it can be any size and not only one from the list below.
 */
export type Piece = {
  kind: Kind
  name: string
  width: number // side to side
  depth: number // back to front
  height: number
  color: string
  source: Source
  /** Where it is sold, for pieces that came from a shop's link. */
  shop?: { link: string; price: { amount: number; currency: string } | null }
}

export const PIECE_LIMITS: Record<keyof ItemSize, Range> = {
  width: { min: 0.1, max: 5 },
  depth: { min: 0.1, max: 5 },
  height: { min: 0.01, max: 4 },
}

// Footprints come from the project brief. The bed is adjustable, so its height
// is an estimate. Colleges usually provide all of these but the fridge.
export const CATALOG: Piece[] = [
  { kind: 'bed', name: 'Twin XL bed', width: 0.9, depth: 2.13, height: 0.6, color: '#f0a58f', source: 'room' },
  { kind: 'desk', name: 'Desk', width: 1.24, depth: 0.64, height: 0.76, color: '#dcb98a', source: 'room' },
  { kind: 'dresser', name: 'Dresser', width: 0.79, depth: 0.48, height: 0.94, color: '#c9a0c4', source: 'room' },
  { kind: 'wardrobe', name: 'Wardrobe', width: 0.91, depth: 0.6, height: 1.82, color: '#a9b98a', source: 'room' },
  { kind: 'microfridge', name: 'Microfridge', width: 0.47, depth: 0.5, height: 1.14, color: '#c3ccd1', source: 'buy' },
]

/** Quarter turns clockwise, seen from above. At 0 the back faces the top wall. */
export type Turn = 0 | 1 | 2 | 3

/** One piece of furniture in the room. x and z are the middle of it. */
export type Item = Piece &
  Placement & {
    id: number
    /** Marked as used by everyone, wherever in the room it stands. */
    shared?: boolean
    /** A price typed on the list. It counts instead of the shop's. */
    price?: number
    /** Ticked off the list: packed or bought. */
    done?: boolean
  }

type Placement = { x: number; z: number; turn: Turn }

/** Enough about a piece to know which floor it covers. */
type Placed = Placement & Pick<Piece, 'width' | 'depth'>

/** How close to a wall a piece has to be dragged before it jumps against it. */
export const SNAP_DISTANCE = 0.2
// Adding and subtracting decimals leaves tiny errors, so "touching" allows for them.
export const TOUCHING = 0.000001

/** How much floor a piece covers from left to right and from top to bottom. */
export function footprint({ width, depth, turn }: Omit<Placed, 'x' | 'z'>) {
  return turn % 2 === 0 ? { width, length: depth } : { width: depth, length: width }
}

/** Keeps a middle point far enough from both walls. Too big to fit: centred. */
function fitBetween(middle: number, size: number, available: number) {
  if (size >= available) return available / 2
  return clamp(middle, size / 2, available - size / 2)
}

/**
 * Moves a piece the least it takes to be inside the room. As with doors and
 * windows, the store keeps the place the user chose, and drawing uses this one.
 */
export function fitItem<T extends Placed>(item: T, room: RoomSize): T {
  const { width, length } = footprint(item)
  return {
    ...item,
    x: fitBetween(item.x, width, room.width),
    z: fitBetween(item.z, length, room.length),
  }
}

/** Puts a piece against the nearer wall if one is within `reach`. */
function snapBetween(middle: number, size: number, available: number, reach: number) {
  const before = middle - size / 2
  const after = available - size / 2 - middle
  if (Math.min(before, after) > reach) return middle
  return before <= after ? size / 2 : available - size / 2
}

/** Keeps a dragged piece in the room and pulls it against walls it is close to. */
export function snapItem<T extends Placed>(item: T, room: RoomSize): T {
  const { width, length } = footprint(item)
  const snapped = {
    ...item,
    x: snapBetween(item.x, width, room.width, SNAP_DISTANCE),
    z: snapBetween(item.z, length, room.length, SNAP_DISTANCE),
  }
  return fitItem(snapped, room)
}

/** Turns a piece a quarter clockwise. Sides that touched a wall still touch it. */
export function rotateItem<T extends Placed>(item: T, room: RoomSize): T {
  const start = fitItem(item, room)
  const before = footprint(start)
  const turned = { ...start, turn: ((start.turn + 1) % 4) as Turn }
  const after = footprint(turned)

  const keepTouching = (middle: number, was: number, is: number, available: number) => {
    if (middle - was / 2 < TOUCHING) return is / 2
    if (available - was / 2 - middle < TOUCHING) return available - is / 2
    return middle
  }
  return fitItem(
    {
      ...turned,
      x: keepTouching(start.x, before.width, after.width, room.width),
      z: keepTouching(start.z, before.length, after.length, room.length),
    },
    room,
  )
}

/** A rectangle of floor, by its edges. */
export type Area = { left: number; right: number; top: number; bottom: number }

/** The floor a piece stands on. */
export function areaOf(item: Placed): Area {
  const { width, length } = footprint(item)
  return {
    left: item.x - width / 2,
    right: item.x + width / 2,
    top: item.z - length / 2,
    bottom: item.z + length / 2,
  }
}

/** True when two areas share floor. Only touching doesn't count. */
export function areasOverlap(a: Area, b: Area) {
  return (
    a.left < b.right - TOUCHING &&
    b.left < a.right - TOUCHING &&
    a.top < b.bottom - TOUCHING &&
    b.top < a.bottom - TOUCHING
  )
}

/** The floor just inside the door, as deep as the door is wide. */
function doorway({ wall, offset, width }: Opening, room: RoomSize): Area {
  const across = { left: offset, right: offset + width }
  const down = { top: offset, bottom: offset + width }
  if (wall === 'top') return { ...across, top: 0, bottom: width }
  if (wall === 'bottom') return { ...across, top: room.length - width, bottom: room.length }
  if (wall === 'left') return { ...down, left: 0, right: width }
  return { ...down, left: room.width - width, right: room.width }
}

// The wall each turn puts the back of a piece against.
const BACK_WALLS: [Turn, Wall][] = [
  [0, 'top'],
  [1, 'right'],
  [2, 'bottom'],
  [3, 'left'],
]

/**
 * Finds a place for a new piece: back against a wall, clear of the other
 * furniture and the doorway. Rugs don't count as in the way. In a full room it goes in the middle.
 * The door has to be fitted to its wall.
 */
export function placeNew(piece: Piece, others: Item[], door: Opening, room: RoomSize): Piece & Placement {
  const inTheWay = others.filter(({ kind }) => kind !== 'rug' || piece.kind === 'rug')
  const taken = [...inTheWay.map((item) => areaOf(fitItem(item, room))), doorway(door, room)]

  for (const [turn, wall] of BACK_WALLS) {
    const { width, length } = footprint({ ...piece, turn })
    if (width > room.width || length > room.length) continue
    const runsAcross = wall === 'top' || wall === 'bottom'

    // The tightest places to start are the corner and right after something else.
    const starts = [0, ...taken.map((area) => (runsAcross ? area.right : area.bottom))]
    for (const start of starts.sort((a, b) => a - b)) {
      const spot = {
        ...piece,
        turn,
        x: runsAcross ? start + width / 2 : wall === 'left' ? width / 2 : room.width - width / 2,
        z: runsAcross ? (wall === 'top' ? length / 2 : room.length - length / 2) : start + length / 2,
      }
      const area = areaOf(spot)
      const isInside = area.right <= room.width + TOUCHING && area.bottom <= room.length + TOUCHING
      if (isInside && !taken.some((other) => areasOverlap(area, other))) return spot
    }
  }
  return fitItem({ ...piece, turn: 0, x: room.width / 2, z: room.length / 2 }, room)
}

/** What is in the room and how many of each, for people who can't see the drawing. */
export function describeItems(items: Item[]) {
  if (items.length === 0) return 'No furniture yet.'
  const counts = new Map<string, number>()
  for (const { name } of items) counts.set(name, (counts.get(name) ?? 0) + 1)
  return `Furniture: ${[...counts].map(([name, count]) => `${name} × ${count}`).join(', ')}.`
}
