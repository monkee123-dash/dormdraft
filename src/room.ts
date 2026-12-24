// What a room is, and the rules for keeping its door and window on the walls.
// All lengths are in metres.

export type Wall = 'top' | 'right' | 'bottom' | 'left'

export const WALLS: Wall[] = ['top', 'right', 'bottom', 'left']

export type RoomSize = {
  width: number // left to right on the plan
  length: number // top to bottom on the plan
  height: number // floor to ceiling
}

/** A door or a window. */
export type Opening = {
  wall: Wall
  width: number
  /** From the wall's left corner (top and bottom walls) or top corner (side walls). */
  offset: number
}

export type Range = { min: number; max: number }

export const SIZE_LIMITS: Record<keyof RoomSize, Range> = {
  width: { min: 2, max: 10 },
  length: { min: 2, max: 10 },
  height: { min: 2, max: 5 },
}

export const DOOR_WIDTH: Range = { min: 0.6, max: 1.8 }
export const WINDOW_WIDTH: Range = { min: 0.3, max: 10 }

// Single and double sit inside the typical US ranges in the project brief.
// The triple and the 2.4 m ceilings are estimates.
export const PRESETS: { name: string; size: RoomSize }[] = [
  { name: 'Single', size: { width: 3.2, length: 3.4, height: 2.4 } },
  { name: 'Double', size: { width: 4.3, length: 4, height: 2.4 } },
  { name: 'Triple', size: { width: 5.5, length: 4.6, height: 2.4 } },
]

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

export function wallLength(wall: Wall, size: RoomSize) {
  return wall === 'top' || wall === 'bottom' ? size.width : size.length
}

/**
 * Slides or narrows an opening so it stays on its wall. The store keeps what the
 * user asked for, so an opening goes back to its place if the room grows again.
 * Anything that draws or measures an opening should use the fitted one.
 */
export function fitOpening(opening: Opening, size: RoomSize): Opening {
  const available = wallLength(opening.wall, size)
  const width = Math.min(opening.width, available)
  return { ...opening, width, offset: clamp(opening.offset, 0, available - width) }
}

/** True when two fitted openings share some of the same wall. */
export function openingsOverlap(a: Opening, b: Opening) {
  return a.wall === b.wall && a.offset < b.offset + b.width && b.offset < a.offset + a.width
}

/** The solid stretches of a wall once its openings are cut out, as [start, end] pairs. */
export function solidStretches(length: number, openings: Opening[]) {
  const stretches: [number, number][] = []
  let start = 0
  for (const opening of [...openings].sort((a, b) => a.offset - b.offset)) {
    if (opening.offset > start) stretches.push([start, opening.offset])
    start = Math.max(start, opening.offset + opening.width)
  }
  if (start < length) stretches.push([start, length])
  return stretches
}
