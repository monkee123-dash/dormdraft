// Splits the room between roommates and works out whose furniture is whose.
// All lengths are in metres.

import { fitItem, type Area, type Item } from './furniture'
import type { RoomSize } from './room'

/** Which way the parts of the room follow each other on the plan. */
export type Split = 'left to right' | 'top to bottom'

export const SPLITS: Split[] = ['left to right', 'top to bottom']

export const NAME_LENGTH = 20

// Kept apart from the blue tape, the yellow door and the red warnings.
const SIDE_COLORS = ['#2f8f6b', '#8a5fc0', '#c4508a']

export const MOST_ROOMMATES = SIDE_COLORS.length

/** One roommate's part of the room. */
export type Side = { name: string; color: string; area: Area }

export type Sharing = {
  /** One name for each person, as typed, so a name can be empty. */
  roommates: string[]
  split: Split
}

/** Adds empty names, or drops the last ones, until there are this many people. */
export function changeCount(roommates: string[], count: number) {
  return Array.from({ length: count }, (_, index) => roommates[index] ?? '')
}

export function defaultName(index: number) {
  return `Roommate ${index + 1}`
}

/** Equal parts of the room, in order. Empty when one person has it all. */
export function roomSides({ roommates, split }: Sharing, size: RoomSize): Side[] {
  const count = roommates.length
  if (count < 2) return []
  return roommates.map((typed, index) => {
    const from = index / count
    const to = (index + 1) / count
    const area =
      split === 'left to right'
        ? { left: size.width * from, right: size.width * to, top: 0, bottom: size.length }
        : { left: 0, right: size.width, top: size.length * from, bottom: size.length * to }
    return { name: typed.trim() || defaultName(index), color: SIDE_COLORS[index], area }
  })
}

/**
 * The part of the room the middle of a piece is in. Null when the piece is
 * shared, or when the room isn't split.
 */
export function ownerOf(item: Item, sides: Side[], size: RoomSize): Side | null {
  if (item.shared || sides.length === 0) return null
  const { x, z } = fitItem(item, size)
  // The middle is always inside the room, so the first part that ends after it is the one.
  const side = sides.find(({ area }) => x <= area.right && z <= area.bottom)
  return side ?? sides[sides.length - 1]
}

/** Who has which part, for people who can't see the drawing. */
export function describeSides(sides: Side[], split: Split) {
  if (sides.length === 0) return ''
  return `Split from ${split} between ${sides.map(({ name }) => name).join(', ')}.`
}
