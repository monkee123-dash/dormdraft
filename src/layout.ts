// Everything that makes up a planned room, and how to read one back safely.
// Saved layouts and share links both go through `readLayout`. A link can be
// written by anyone, so nothing in it is trusted until it has been checked.

import { KIND_NAMES } from '../shop/kinds'
import { PIECE_LIMITS, SOURCES, type Item, type Piece, type Turn } from './furniture'
import { readUrl } from './links'
import { CURRENCIES, MOST_MONEY, type Currency } from './money'
import {
  clamp,
  DOOR_WIDTH,
  PRESETS,
  SIZE_LIMITS,
  WALLS,
  WINDOW_WIDTH,
  type Door,
  type Opening,
  type Range,
  type RoomSize,
} from './room'
import { MOST_ROOMMATES, NAME_LENGTH, SPLITS, type Sharing } from './roommates'
import type { Units } from './units'

export type Layout = Sharing & {
  units: Units
  size: RoomSize
  door: Door
  window: Opening
  items: Item[]
  /** What typed prices and the budget are in. */
  currency: Currency
  /** The most to spend on the whole room, if there is a limit. */
  budget: number | null
}

/** The room a new visitor starts with. */
export const START: Layout = {
  units: 'metres',
  size: PRESETS[1].size,
  door: { wall: 'bottom', width: 0.9, offset: 0.3, hinge: 'start' },
  window: { wall: 'top', width: 1.5, offset: 1.4 },
  items: [],
  roommates: [''],
  split: 'left to right',
  currency: 'USD',
  budget: null,
}

export const PIECE_NAME_LENGTH = 120
const MOST_ITEMS = 200
const LONGEST_LINK = 2000
const UNITS: Units[] = ['metres', 'feet']
const HINGES: Door['hinge'][] = ['start', 'end']
const TURNS: Turn[] = [0, 1, 2, 3]
// No wall is longer than this, so no position can be either.
const POSITION: Range = { min: 0, max: SIZE_LIMITS.width.max }

type Fields = Record<string, unknown>

/** The value as something with named fields. Anything else has no fields. */
function fields(value: unknown): Fields {
  return typeof value === 'object' && value !== null ? (value as Fields) : {}
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function number(value: unknown, { min, max }: Range, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback
}

/** A price, or nothing if it isn't one. */
function money(value: unknown) {
  const isPrice = typeof value === 'number' && value >= 0 && value <= MOST_MONEY
  return isPrice ? value : undefined
}

function oneOf<T>(value: unknown, options: readonly T[], fallback: T) {
  return options.find((option) => option === value) ?? fallback
}

function text(value: unknown, longest: number) {
  return typeof value === 'string' ? value.slice(0, longest) : ''
}

function readOpening(value: unknown, width: Range, fallback: Opening): Opening {
  const data = fields(value)
  return {
    wall: oneOf(data.wall, WALLS, fallback.wall),
    width: number(data.width, width, fallback.width),
    offset: number(data.offset, POSITION, fallback.offset),
  }
}

function readShop(value: unknown): Piece['shop'] {
  const { link, price } = fields(value)
  if (typeof link !== 'string' || link.length > LONGEST_LINK) return undefined
  // Only web pages: an address such as "javascript:..." would run code when opened.
  if (!['http:', 'https:'].includes(readUrl(link)?.protocol ?? '')) return undefined
  const { amount, currency } = fields(price)
  const known = money(amount)
  const isPrice =
    known !== undefined && typeof currency === 'string' && /^[A-Z]{3}$/.test(currency)
  return { link, price: isPrice ? { amount: known, currency } : null }
}

/** One piece, or nothing if it isn't furniture this app knows. */
function readItem(value: unknown): Omit<Item, 'id'>[] {
  const data = fields(value)
  const kind = KIND_NAMES.find((name) => name === data.kind)
  const name = text(data.name, PIECE_NAME_LENGTH)
  const sizes = [data.width, data.depth, data.height, data.x, data.z]
  if (!kind || !name || !sizes.every(Number.isFinite)) return []
  const shop = readShop(data.shop)
  const price = money(data.price)
  return [
    {
      kind,
      name,
      width: number(data.width, PIECE_LIMITS.width, 0),
      depth: number(data.depth, PIECE_LIMITS.depth, 0),
      height: number(data.height, PIECE_LIMITS.height, 0),
      color: /^#[0-9a-f]{6}$/i.test(String(data.color)) ? String(data.color) : '#b4bcc2',
      source: oneOf(data.source, SOURCES, 'buy'),
      ...(shop && { shop }),
      ...(data.shared === true && { shared: true }),
      ...(price !== undefined && { price }),
      ...(data.done === true && { done: true }),
      x: number(data.x, POSITION, 0),
      z: number(data.z, POSITION, 0),
      turn: oneOf(data.turn, TURNS, 0),
    },
  ]
}

/** Turns unknown data into a layout. Null if it doesn't describe a room at all. */
export function readLayout(value: unknown): Layout | null {
  const data = fields(value)
  const size = fields(data.size)
  if (![size.width, size.length, size.height].every(Number.isFinite)) return null
  const roommates = list(data.roommates)
    .slice(0, MOST_ROOMMATES)
    .map((name) => text(name, NAME_LENGTH))

  return {
    units: oneOf(data.units, UNITS, START.units),
    size: {
      width: number(size.width, SIZE_LIMITS.width, 0),
      length: number(size.length, SIZE_LIMITS.length, 0),
      height: number(size.height, SIZE_LIMITS.height, 0),
    },
    door: {
      ...readOpening(data.door, DOOR_WIDTH, START.door),
      hinge: oneOf(fields(data.door).hinge, HINGES, START.door.hinge),
    },
    window: readOpening(data.window, WINDOW_WIDTH, START.window),
    // Numbered again, so no two pieces can have the same id.
    items: list(data.items)
      .slice(0, MOST_ITEMS)
      .flatMap(readItem)
      .map((item, index) => ({ ...item, id: index + 1 })),
    roommates: roommates.length > 0 ? roommates : START.roommates,
    split: oneOf(data.split, SPLITS, START.split),
    currency: oneOf(data.currency, CURRENCIES, START.currency),
    budget: money(data.budget) ?? null,
  }
}

/** Picks the layout out of something bigger, such as the store. */
export function layoutOf(from: Layout): Layout {
  const { units, size, door, window, items, roommates, split, currency, budget } = from
  return { units, size, door, window, items, roommates, split, currency, budget }
}

/** True when nothing would be lost by replacing this layout. */
export function isUntouched(layout: Layout) {
  const { units, currency } = START
  return JSON.stringify({ ...layoutOf(layout), units, currency }) === JSON.stringify(START)
}
