// What a room is, and the rules for keeping its door and window on the walls.
// All lengths are in metres.

import { formatLength, type Units } from './units'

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

/** A door hangs at one end of its opening and swings into the room. */
export type Door = Opening & {
  /** 'start' is the end nearer the corner that `offset` is measured from. */
  hinge: 'start' | 'end'
}

/** Something cut out of a longer stretch. */
type Gap = Pick<Opening, 'offset' | 'width'>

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
export function fitOpening<T extends Opening>(opening: T, size: RoomSize): T {
  const available = wallLength(opening.wall, size)
  const width = Math.min(opening.width, available)
  return { ...opening, width, offset: clamp(opening.offset, 0, available - width) }
}

type Point = { x: number; z: number }

/** The point this far along a wall, and this far into the room from it. */
function pointInside(wall: Wall, along: number, inward: number, size: RoomSize): Point {
  if (wall === 'top') return { x: along, z: inward }
  if (wall === 'bottom') return { x: along, z: size.length - inward }
  if (wall === 'left') return { x: inward, z: along }
  return { x: size.width - inward, z: along }
}

/**
 * The quarter circle a fitted door sweeps over the floor: its hinge, and where
 * its free edge is when it is shut and when it is wide open.
 */
export function doorSwing({ wall, offset, width, hinge }: Door, size: RoomSize) {
  const end = offset + width
  const [hinged, free] = hinge === 'start' ? [offset, end] : [end, offset]
  const swing = {
    radius: width,
    hinge: pointInside(wall, hinged, 0, size),
    shut: pointInside(wall, free, 0, size),
    open: pointInside(wall, hinged, width, size),
  }
  // Which way the door turns as it opens, seen from above.
  const shut = { x: swing.shut.x - swing.hinge.x, z: swing.shut.z - swing.hinge.z }
  const open = { x: swing.open.x - swing.hinge.x, z: swing.open.z - swing.hinge.z }
  return { ...swing, clockwise: shut.x * open.z - shut.z * open.x > 0 }
}

/** True when two fitted openings share some of the same wall. */
export function openingsOverlap(a: Opening, b: Opening) {
  return a.wall === b.wall && a.offset < b.offset + b.width && b.offset < a.offset + a.width
}

/** The solid stretches of a wall once its openings are cut out, as [start, end] pairs. */
export function solidStretches(length: number, openings: Gap[]) {
  const stretches: [number, number][] = []
  let start = 0
  for (const opening of [...openings].sort((a, b) => a.offset - b.offset)) {
    if (opening.offset > start) stretches.push([start, opening.offset])
    start = Math.max(start, opening.offset + opening.width)
  }
  if (start < length) stretches.push([start, length])
  return stretches
}

// The setup screen doesn't ask how high openings are, so these are typical
// heights. They are estimates, like the ceilings above.
const DOOR_HEIGHT = 2.03
const WINDOW_SILL = 0.9
const WINDOW_HEAD = 2.1
const ABOVE_WINDOW = 0.15

/** An opening with its bottom and top edges, measured up from the floor. */
export type Hole = Opening & { bottom: number; top: number }
export type DoorHole = Door & Hole

/** The door and window as holes in the walls: on their wall and under the ceiling. */
export function roomHoles(size: RoomSize, door: Door, window: Opening) {
  return {
    door: { ...fitOpening(door, size), bottom: 0, top: Math.min(DOOR_HEIGHT, size.height) },
    window: {
      ...fitOpening(window, size),
      bottom: WINDOW_SILL,
      top: Math.min(WINDOW_HEAD, size.height - ABOVE_WINDOW),
    },
  }
}

/** A flat rectangle of wall: how far along it runs, and how high. */
export type WallPiece = { from: number; to: number; bottom: number; top: number }

/** Splits a wall into solid rectangles that leave its holes open. */
export function wallPieces(length: number, height: number, holes: Hole[]): WallPiece[] {
  // Slice the wall at the sides of every hole. Within one slice nothing changes
  // from left to right, so only the heights are left to work out.
  const edges = [0, length, ...holes.flatMap((hole) => [hole.offset, hole.offset + hole.width])]
  const cuts = [...new Set(edges)].sort((a, b) => a - b)

  return cuts.slice(1).flatMap((to, index) => {
    const from = cuts[index]
    const middle = (from + to) / 2
    const gaps = holes
      .filter((hole) => hole.offset < middle && middle < hole.offset + hole.width)
      .map((hole) => ({ offset: hole.bottom, width: hole.top - hole.bottom }))
    return solidStretches(height, gaps).map(([bottom, top]) => ({ from, to, bottom, top }))
  })
}

/** The room in a sentence, for people who can't see the drawing. */
export function describeRoom(size: RoomSize, door: Opening, window: Opening, units: Units) {
  return (
    `${formatLength(size.width, units)} wide and ${formatLength(size.length, units)} long. ` +
    `Door on the ${door.wall} wall, window on the ${window.wall} wall.`
  )
}
