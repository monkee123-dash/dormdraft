// Checks a layout: what overlaps, what stops the door, and how much space is
// left around a piece. All lengths are in metres.

import type { Kind } from '../shop/kinds'
import { areaOf, areasOverlap, fitItem, footprint, TOUCHING, type Area, type Item } from './furniture'
import { spaceUnderBed } from './furnitureParts'
import { clamp, doorSwing, fitOpening, type Door, type RoomSize } from './room'

export type Problem = {
  text: string
  /** The pieces it is about. */
  ids: number[]
  blocksDoor: boolean
}

const TABLES: Kind[] = ['desk', 'table']

/** True when one piece is a loft bed and the other is low enough to stand under it. */
function goesUnder(bed: Item, other: Item) {
  return bed.kind === 'bed' && other.height <= spaceUnderBed(bed) + TOUCHING
}

/**
 * Rugs go under everything, a chair can be pushed in under a desk or table, and
 * low furniture can stand under a loft bed.
 */
function canShareFloor(a: Item, b: Item) {
  if (a.kind === 'rug' || b.kind === 'rug') return a.kind !== b.kind
  return (
    goesUnder(a, b) ||
    goesUnder(b, a) ||
    (a.kind === 'chair' && TABLES.includes(b.kind)) ||
    (b.kind === 'chair' && TABLES.includes(a.kind))
  )
}

/** True when a door on this wall would hit the area while opening. */
export function blocksSwing(area: Area, door: Door, room: RoomSize) {
  const { hinge, shut, open, radius } = doorSwing(door, room)
  // The square around the quarter circle.
  const left = Math.min(hinge.x, shut.x, open.x)
  const right = Math.max(hinge.x, shut.x, open.x)
  const top = Math.min(hinge.z, shut.z, open.z)
  const bottom = Math.max(hinge.z, shut.z, open.z)
  if (!areasOverlap(area, { left, right, top, bottom })) return false

  // The door hits the area if the area's nearest point is closer than the door is wide.
  const x = clamp(hinge.x, Math.max(area.left, left), Math.min(area.right, right))
  const z = clamp(hinge.z, Math.max(area.top, top), Math.min(area.bottom, bottom))
  return Math.hypot(x - hinge.x, z - hinge.z) < radius - TOUCHING
}

function fitsInRoom(item: Item, room: RoomSize) {
  const { width, length } = footprint(item)
  return (
    width <= room.width + TOUCHING &&
    length <= room.length + TOUCHING &&
    item.height <= room.height + TOUCHING
  )
}

/** Everything wrong with a layout, the door first. */
export function findProblems(items: Item[], door: Door, room: RoomSize): Problem[] {
  const fitted = items.map((item) => ({ item, area: areaOf(fitItem(item, room)) }))
  const fittedDoor = fitOpening(door, room)

  const blocking = fitted
    .filter(({ item, area }) => item.kind !== 'rug' && blocksSwing(area, fittedDoor, room))
    .map(({ item }) => ({ text: `The door hits ${item.name}`, ids: [item.id], blocksDoor: true }))

  const tooBig = items
    .filter((item) => !fitsInRoom(item, room))
    .map((item) => ({
      text: `The room is too small for ${item.name}`,
      ids: [item.id],
      blocksDoor: false,
    }))

  const overlapping = fitted.flatMap(({ item: a, area }, index) =>
    fitted
      .slice(index + 1)
      .filter(({ item: b, area: other }) => !canShareFloor(a, b) && areasOverlap(area, other))
      .map(({ item: b }) => ({
        text:
          a.name === b.name
            ? `${a.name} and another ${b.name} overlap`
            : `${a.name} and ${b.name} overlap`,
        ids: [a.id, b.id],
        blocksDoor: false,
      })),
  )
  return [...blocking, ...tooBig, ...overlapping]
}

/** A straight line over free floor, from the side of a piece to what is next to it. */
export type Space = {
  side: 'left' | 'right' | 'top' | 'bottom'
  from: { x: number; z: number }
  to: { x: number; z: number }
  distance: number
}

/** How far a piece is from the nearest wall or furniture on each side it isn't touching. */
export function spaceAround(item: Item, items: Item[], room: RoomSize): Space[] {
  const area = areaOf(fitItem(item, room))
  const others = items
    .filter((other) => other.id !== item.id && other.kind !== 'rug')
    .map((other) => areaOf(fitItem(other, room)))

  // Each side is measured the same way: `start` is where the side is, `ahead` is
  // how far something is in front of it, and `shared` is the stretch they both span.
  const measure = (side: Space['side']): Space => {
    const sideways = side === 'left' || side === 'right'
    const forward = side === 'right' || side === 'bottom' ? 1 : -1
    const facing = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' } as const
    const [near, far] = sideways ? (['top', 'bottom'] as const) : (['left', 'right'] as const)
    const start = area[side]
    const wall = { left: 0, top: 0, right: room.width, bottom: room.length }[side]

    let distance = (wall - start) * forward
    let shared = [area[near], area[far]]
    for (const other of others) {
      const stretch = [Math.max(area[near], other[near]), Math.min(area[far], other[far])]
      const ahead = (other[facing[side]] - start) * forward
      const reach = (other[side] - start) * forward
      // Skip what isn't level with the piece, is behind this side, or is further
      // away. Something overlapping this side is at 0, so there is no space there.
      if (stretch[1] - stretch[0] <= TOUCHING || reach <= TOUCHING || ahead >= distance) continue
      distance = Math.max(ahead, 0)
      shared = stretch
    }

    const across = (shared[0] + shared[1]) / 2
    const end = start + distance * forward
    return {
      side,
      distance,
      from: sideways ? { x: start, z: across } : { x: across, z: start },
      to: sideways ? { x: end, z: across } : { x: across, z: end },
    }
  }
  // Under a centimetre reads as touching.
  return (['left', 'right', 'top', 'bottom'] as const)
    .map(measure)
    .filter(({ distance }) => distance >= 0.01)
}
