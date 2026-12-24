// The app stores every length in metres. These helpers turn metres into what
// the user reads and types, in metres or in feet and inches.

export type Units = 'metres' | 'feet'

const METRES_PER_INCH = 0.0254
export const FOOT = METRES_PER_INCH * 12

export function toFeetAndInches(metres: number) {
  // Round the total first, so 2.99 ft becomes 3 ft 0 in and never 2 ft 12 in.
  const totalInches = Math.round(metres / METRES_PER_INCH)
  return { feet: Math.floor(totalInches / 12), inches: totalInches % 12 }
}

export function fromFeetAndInches(feet: number, inches: number) {
  return (feet * 12 + inches) * METRES_PER_INCH
}

/** Metres to at most two decimals: 3.2004 becomes "3.2". */
export function metresText(metres: number) {
  return String(Math.round(metres * 100) / 100)
}

export function formatLength(metres: number, units: Units) {
  if (units === 'metres') return `${metresText(metres)} m`
  const { feet, inches } = toFeetAndInches(metres)
  return inches === 0 ? `${feet} ft` : `${feet} ft ${inches} in`
}

/** Width and depth together: "1.24 m × 0.64 m". */
export function formatFootprint(piece: { width: number; depth: number }, units: Units) {
  return `${formatLength(piece.width, units)} × ${formatLength(piece.depth, units)}`
}

/** Reads a typed number. Accepts a decimal comma; returns null if it isn't a number. */
export function parseNumber(text: string) {
  const cleaned = text.trim().replace(',', '.')
  return /^(\d+\.?\d*|\.\d+)$/.test(cleaned) ? Number(cleaned) : null
}
