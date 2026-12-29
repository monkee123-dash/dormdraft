// Finds a piece of furniture's size in the text of a shop page.
// Shops write sizes in many ways: 'Width: 28 3/4 "', '35"W x 20"D x 30"H',
// '105x50 cm'. Everything that comes out of here is in metres.

import type { ItemSize, Kind } from './kinds.js'

export type FoundSize = Partial<ItemSize>
type Side = 'width' | 'depth' | 'height' | 'length' | 'diameter'
type Sides = Partial<Record<Side, number>>

const METRES: Record<string, number> = { in: 0.0254, cm: 0.01, mm: 0.001, m: 1, ft: 0.3048 }

const NUMBER = String.raw`\d+(?:[.,]\d+)?(?:[ -]\d+\/\d+)?|\d+\/\d+`
const UNIT = String.raw`inch(?:es)?\b|in\b\.?|"|cm\b|centimet(?:er|re)s?\b|mm\b|millimet(?:er|re)s?\b|met(?:er|re)s?\b|m\b|feet\b|foot\b|ft\b\.?|'`
const SIDE = String.raw`width|depth|height|length|diameter|dia\b|w\b|d\b|h\b|l\b`
const TIMES = String.raw`\s*(?:x|×|by)\s*`

const FRACTIONS: Record<string, string> = {
  '½': '1/2', '¼': '1/4', '¾': '3/4', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8',
}

/** Makes the many kinds of quote marks, fractions and spaces look the same. */
function tidy(text: string) {
  return text
    .replace(/[½¼¾⅛⅜⅝⅞]/g, (mark) => ` ${FRACTIONS[mark]}`)
    .replace(/⁄/g, '/')
    .replace(/[″”“]|''|’’|′′/g, '"')
    .replace(/[′’]/g, "'")
    .replace(/[^\S\n]+/g, ' ')
}

function readNumber(text: string) {
  const [first, second] = text.trim().replace(',', '.').split(/[ -]/)
  const read = (part: string) => {
    const [top, bottom] = part.split('/').map(Number)
    return bottom ? top / bottom : top
  }
  return read(first) + (second ? read(second) : 0)
}

function readUnit(text: string | undefined) {
  if (!text) return null
  const unit = text.toLowerCase()
  if (unit === '"' || unit.startsWith('in')) return METRES.in
  if (unit === "'" || unit.startsWith('f')) return METRES.ft
  if (unit.startsWith('c')) return METRES.cm
  if (unit.startsWith('mm') || unit.startsWith('milli')) return METRES.mm
  return METRES.m
}

function readSide(text: string): Side {
  const letter = text.trim().toLowerCase()
  if (letter.startsWith('dia')) return 'diameter'
  if (letter.startsWith('w')) return 'width'
  // Mattresses and rugs have a thickness instead of a height.
  if (letter.startsWith('h') || letter.startsWith('t')) return 'height'
  if (letter.startsWith('l')) return 'length'
  return 'depth'
}

/** Turns "length" and "diameter" into width and depth, which is what a room needs. */
function settle({ width, depth, height, length, diameter }: Sides, kind: Kind): FoundSize {
  let across = width ?? diameter
  let back = depth ?? diameter
  if (length !== undefined) {
    if (across === undefined) across = length
    else if (back === undefined) {
      // A bed is as deep as it is long. A desk's length is its width.
      const isLongFrontToBack = kind === 'bed' || kind === 'rug'
      back = isLongFrontToBack ? length : across
      across = isLongFrontToBack ? across : length
    }
  }
  const found: FoundSize = {}
  const isSensible = (value?: number) => value !== undefined && value >= 0.005 && value <= 5
  if (isSensible(across)) found.width = across
  if (isSensible(back)) found.depth = back
  if (isSensible(height)) found.height = height
  return found
}

/** One measurement, such as '28 3/4 "' or '73 cm'. Null when it has no unit. */
export function readLength(text: string) {
  const match = tidy(text).match(new RegExp(`^\\s*(${NUMBER})\\s*(${UNIT})`, 'i'))
  const unit = readUnit(match?.[2])
  return match && unit ? readNumber(match[1]) * unit : null
}

/** '35"W x 20"D x 30"H', with the letter before or after each number. */
function fromLabelledRun(text: string): Sides | null {
  const after = `(${NUMBER})\\s*(${UNIT})?\\s*[-(]?\\s*(${SIDE})\\)?\\.?`
  const before = `(${SIDE})\\)?\\s*:?\\s*(${NUMBER})\\s*(${UNIT})?`
  for (const [part, isAfter] of [[after, true], [before, false]] as const) {
    const join = String.raw`(?:${TIMES}|\s*[,;|/]\s*|\s+)`
    // The run needs two sides or more: a lone '30"H' could be a leg or a drawer.
    const run = new RegExp(`(?<![a-z0-9/.])${part}(?:${join}${part}){1,2}\\s*(${UNIT})?`, 'gi')
    for (const match of text.matchAll(run)) {
      const pieces = [...match[0].matchAll(new RegExp(part, 'gi'))].map((piece) => ({
        side: readSide(isAfter ? piece[3] : piece[1]),
        value: readNumber(isAfter ? piece[1] : piece[2]),
        unit: readUnit(isAfter ? piece[2] : piece[3]),
      }))
      // '35 W x 20 D x 30 H in' only says its unit once.
      const shared = pieces.find(({ unit }) => unit)?.unit ?? readUnit(match.at(-1))
      if (!shared || new Set(pieces.map(({ side }) => side)).size < 2) continue
      return Object.fromEntries(
        pieces.map(({ side, value, unit }) => [side, value * (unit ?? shared)]),
      )
    }
  }
  return null
}

/** '(W x D x H): 35 x 20 x 30 in', where the order is given first. */
function fromOrderedRun(text: string): Sides | null {
  const order = `(${SIDE})${TIMES}(${SIDE})(?:${TIMES}(${SIDE}))?`
  const sizes = `(${NUMBER})\\s*(${UNIT})?${TIMES}(${NUMBER})\\s*(${UNIT})?(?:${TIMES}(${NUMBER})\\s*(${UNIT})?)?`
  const match = text.match(new RegExp(`${order}\\)?\\s*[:=-]?\\s*${sizes}`, 'i'))
  if (!match) return null
  const [, a, b, c, first, unit1, second, unit2, third, unit3] = match
  const unit = readUnit(unit3 ?? unit2 ?? unit1)
  if (!unit) return null
  const sides: Sides = { [readSide(a)]: readNumber(first) * unit }
  sides[readSide(b)] = readNumber(second) * unit
  if (c && third) sides[readSide(c)] = readNumber(third) * unit
  return sides
}

/** Lines that start with a side: 'Width: 28 3/4 "'. Ignores 'Seat width: 17 "'. */
function fromLines(text: string): Sides | null {
  const sides: Sides = {}
  const line = new RegExp(
    `^\\s*(?:(?:overall|product|assembled|total|item)(?: product)?\\s+)?` +
      `(width|depth|height|length|diameter|thickness)(?:\\s*\\([^)]*\\))?\\s*[:\\-–]?\\s*(${NUMBER})\\s*(${UNIT})`,
    'gim',
  )
  for (const [, side, value, unit] of text.matchAll(line)) {
    // The first of each side wins: later ones tend to be parts or packaging.
    sides[readSide(side)] ??= readNumber(value) * readUnit(unit)!
  }
  return Object.keys(sides).length > 0 ? sides : null
}

/** '105x50 cm' or '35 x 20 x 30 inches', with nothing to say which side is which. */
function fromBareRun(text: string, kind: Kind): Sides | null {
  const match = text.match(
    new RegExp(
      `(?<![\\d/.])(${NUMBER})\\s*(${UNIT})?${TIMES}(${NUMBER})\\s*(${UNIT})?(?:${TIMES}(${NUMBER})\\s*(${UNIT})?)?`,
      'i',
    ),
  )
  if (!match) return null
  const [, first, unit1, second, unit2, third, unit3] = match
  const unit = readUnit(unit3 ?? unit2 ?? unit1)
  if (!unit) return null
  const width = readNumber(first) * unit
  const next = readNumber(second) * unit
  if (third) return { width, depth: next, height: readNumber(third) * unit }
  // With two numbers, storage is sold by width and height, the rest by floor space.
  const isStorage = ['dresser', 'wardrobe', 'shelves', 'nightstand', 'microfridge'].includes(kind)
  if (isStorage) return { width, height: next }
  return kind === 'box' || kind === 'lamp' || kind === 'chair' ? null : { width, depth: next }
}

/** The part of a page before it starts describing the parcel it is posted in. */
function beforePackaging(text: string) {
  const at = text.search(/^\s*(packag(e|ing)|shipping|carton)\b/im)
  return at === -1 ? text : text.slice(0, at)
}

/** Everything the text says about the size. Clearer ways of writing it win. */
export function findSize(rawText: string, kind: Kind): FoundSize {
  const text = beforePackaging(tidy(rawText))
  const ways = [
    fromLines(text),
    fromOrderedRun(text),
    fromLabelledRun(text),
    fromBareRun(text, kind),
  ]
  return ways.reduceRight<FoundSize>(
    (found, sides) => ({ ...found, ...(sides ? settle(sides, kind) : {}) }),
    {},
  )
}
