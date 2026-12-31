// The kinds of furniture the app can draw, and how to tell them apart by name.
// The server uses this to read shop pages and the planner uses it to draw.

export type Kind =
  | 'bed'
  | 'desk'
  | 'chair'
  | 'dresser'
  | 'wardrobe'
  | 'shelves'
  | 'nightstand'
  | 'sofa'
  | 'table'
  | 'microfridge'
  | 'lamp'
  | 'rug'
  | 'box'

/** Width runs left to right as you face the piece, depth runs front to back. In metres. */
export type ItemSize = { width: number; depth: number; height: number }

type KindInfo = {
  label: string
  /** Used when a shop page doesn't give a size. */
  size: ItemSize
  color: string
  /** Words in a product's name that mean this kind. */
  words: RegExp
}

// The bed, desk, dresser, wardrobe and fridge sizes are from the project brief.
// The bed's height and the other sizes are estimates.
// Order matters: the first kind whose words match wins, so "desk chair" has to
// be tested as a chair before it is tested as a desk.
export const KINDS: Record<Kind, KindInfo> = {
  rug: {
    label: 'Rug',
    size: { width: 1.5, depth: 2.1, height: 0.02 },
    color: '#b9a88f',
    words: /\b(rugs?|carpet)\b/,
  },
  lamp: {
    label: 'Lamp',
    size: { width: 0.35, depth: 0.35, height: 1.5 },
    color: '#e8e4da',
    words: /\b(lamps?|torchiere)\b/,
  },
  microfridge: {
    label: 'Fridge',
    size: { width: 0.47, depth: 0.5, height: 1.14 },
    color: '#e9ebec',
    words: /\b(mini-?fridge|fridge|refrigerator|microfridge|freezer)\b/,
  },
  nightstand: {
    label: 'Nightstand',
    size: { width: 0.45, depth: 0.4, height: 0.6 },
    color: '#c9a77c',
    words: /\b(night ?stands?|bedside)\b/,
  },
  chair: {
    label: 'Chair',
    size: { width: 0.55, depth: 0.55, height: 0.9 },
    color: '#6b7f8c',
    words: /\b(chairs?|stools?|recliner|bean ?bag)\b/,
  },
  sofa: {
    label: 'Sofa',
    size: { width: 1.8, depth: 0.85, height: 0.85 },
    color: '#8795a1',
    words: /\b(sofas?|couch(es)?|love ?seats?|futons?|settee|sleeper|sectional)\b/,
  },
  wardrobe: {
    label: 'Wardrobe',
    size: { width: 0.91, depth: 0.6, height: 1.82 },
    color: '#c9a77c',
    words: /\b(wardrobes?|armoires?|closets?|garment rack|clothes rack)\b/,
  },
  shelves: {
    label: 'Shelves',
    size: { width: 0.8, depth: 0.3, height: 1.8 },
    color: '#c9a77c',
    words: /\b(shel(f|ves|ving)( units?)?|book ?(case|shelf|shelves)|etagere|kallax|billy)\b/,
  },
  dresser: {
    label: 'Dresser',
    size: { width: 0.79, depth: 0.48, height: 0.94 },
    color: '#c9a77c',
    words: /\b(dressers?|chest of drawers|drawer (chest|unit)|\d+-drawer chest)\b/,
  },
  desk: {
    label: 'Desk',
    size: { width: 1.24, depth: 0.64, height: 0.76 },
    color: '#c9a77c',
    words: /\b(desks?|workstation|vanity)\b/,
  },
  bed: {
    label: 'Bed',
    size: { width: 0.9, depth: 2.13, height: 0.6 },
    color: '#c9a77c',
    words: /\b(beds?|bed ?frames?|daybeds?|mattress(es)?|headboards?|loft)\b/,
  },
  table: {
    label: 'Table',
    size: { width: 0.9, depth: 0.55, height: 0.45 },
    color: '#c9a77c',
    words: /\b(tables?|console)\b/,
  },
  box: {
    label: 'Something else',
    size: { width: 0.6, depth: 0.5, height: 0.6 },
    color: '#b4bcc2',
    words: /$^/,
  },
}

export const KIND_NAMES = Object.keys(KINDS) as Kind[]

function findKind(text: string) {
  return KIND_NAMES.find((kind) => KINDS[kind].words.test(text))
}

export function guessKind(name: string): Kind {
  const text = name.toLowerCase()
  // What comes after "with" is an extra: a "loft bed with desk" is a bed.
  const [main] = text.split(/\bwith\b|\bw\//)
  return findKind(main) ?? findKind(text) ?? 'box'
}

const INCH = 0.0254

// US mattress sizes in inches. The frame around one is usually a little bigger.
const BED_SIZES: [RegExp, number, number][] = [
  [/\btwin[ -]?(xl|extra[ -]long)\b/, 38, 80],
  [/\b(twin|single)\b/, 38, 75],
  [/\b(full|double)\b/, 54, 75],
  [/\bqueen\b/, 60, 80],
  [/\bking\b/, 76, 80],
]

/** A sensible size for something when its real one isn't known. */
export function typicalSize(kind: Kind, name: string): ItemSize {
  const { size } = KINDS[kind]
  if (kind !== 'bed') return size
  const text = name.toLowerCase()
  const height = text.includes('mattress') ? 0.25 : size.height
  const match = BED_SIZES.find(([words]) => words.test(text))
  if (!match) return { ...size, height }
  return { height, width: match[1] * INCH, depth: match[2] * INCH }
}

// Longer names come first, so "dark brown" isn't read as "brown".
const COLORS: [RegExp, string][] = [
  [/black[ -]brown|espresso|dark brown/, '#4a3a31'],
  [/\bblack\b|ebony/, '#2f3437'],
  [/off[ -]white|cream|ivory|beige|linen/, '#e6dcc8'],
  [/white/, '#f1f1ee'],
  [/charcoal|dark gr[ae]y|anthracite/, '#50585d'],
  [/gr[ae]y|silver|stainless/, '#a3abb0'],
  [/walnut/, '#75543c'],
  [/oak|birch|pine|natural|bamboo|maple|\bash\b/, '#d2b083'],
  [/cherry|mahogany/, '#7c3f2c'],
  [/brown|\bwood(en)?\b/, '#8a6446'],
  [/navy|dark blue/, '#2b3f5f'],
  [/turquoise|teal/, '#3d8a8a'],
  [/blue/, '#5b82ab'],
  [/green|sage|olive/, '#7d9471'],
  [/pink|blush|rose/, '#dba6ab'],
  [/\bred\b|burgundy/, '#a83f3a'],
  [/yellow|mustard/, '#dcb14a'],
  [/orange|terracotta|rust/, '#c8713f'],
  [/purple|lavender|lilac/, '#9583b0'],
  [/gold|brass/, '#c4a052'],
]

/** Reads a colour out of words such as "black-brown". Null if there isn't one. */
export function guessColor(text: string) {
  const match = COLORS.find(([words]) => words.test(text.toLowerCase()))
  return match ? match[1] : null
}
