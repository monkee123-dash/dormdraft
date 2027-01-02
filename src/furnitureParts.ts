// Builds a recognisable piece of furniture out of simple shapes, at its real size.
// Nothing here is a fixed model: every part is worked out from the piece's own
// width, depth and height, so a 73 cm desk and a 142 cm desk both look right.

import type { Piece } from './furniture'

/** How a part is coloured, starting from the piece's own colour. */
export type Tone = 'main' | 'light' | 'dark' | 'cloth' | 'metal'

/**
 * One shape. x is measured from the piece's left side, y from the floor and z
 * from its back, all to the part's nearest edge. In metres.
 */
export type Part = {
  shape: 'box' | 'cylinder' | 'lampshade'
  x: number
  y: number
  z: number
  width: number
  height: number
  depth: number
  tone: Tone
}

type Size = Pick<Piece, 'width' | 'depth' | 'height'>
/** What there is to draw. Where a piece comes from doesn't change its shape. */
type Body = Omit<Piece, 'source' | 'shop'>

function box(
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  tone: Tone = 'main',
): Part {
  return { shape: 'box', x, y, z, width, height, depth, tone }
}

/** Splits a length into equal cells with a gap around each: [start, size] pairs. */
function cells(length: number, count: number, gap: number): [number, number][] {
  const size = (length - gap * (count + 1)) / count
  return Array.from({ length: count }, (_, i) => [gap + i * (size + gap), size])
}

const atLeastOne = (value: number) => Math.max(1, Math.round(value))

/** Four legs under something, set in a little from its corners. */
function legs({ width, depth }: Size, height: number, tone: Tone = 'dark') {
  const thick = Math.min(0.05, width / 6, depth / 6)
  const inset = thick * 0.3
  return [inset, width - thick - inset].flatMap((x) =>
    [inset, depth - thick - inset].map((z) => box(x, 0, z, thick, height, thick, tone)),
  )
}

// Doors and drawers stand out from the body by this much, handles included.
const FRONT = 0.03

/** A body with a grid of doors or drawers on its front. */
function cabinet(size: Size, rows: number, columns: number, lift: number, isDoors: boolean) {
  const { width, height } = size
  const depth = size.depth - FRONT
  const tall = height - lift
  const parts = [box(0, lift, 0, width, tall, depth)]
  const gap = Math.min(0.02, width / 20)
  cells(width, columns, gap).forEach(([x, across], column) => {
    for (const [y, up] of cells(tall, rows, gap)) {
      parts.push(box(x, lift + y, depth, across, up, 0.015, 'light'))
      if (isDoors) {
        // Neighbouring doors open away from each other, so their handles meet.
        const isLeftDoor = column % 2 === 0
        const handle = Math.min(0.015, across / 6)
        const handleX = isLeftDoor ? x + across - handle * 2.5 : x + handle * 1.5
        parts.push(box(handleX, lift + y + up * 0.42, depth + 0.015, handle, up * 0.16, 0.015, 'dark'))
      } else {
        const long = across * 0.3
        parts.push(
          box(x + (across - long) / 2, lift + y + up * 0.6, depth + 0.015, long, 0.015, 0.015, 'dark'),
        )
      }
    }
  })
  return parts
}

/** The heights of a bed's frame and what lies on it, worked out from its full height. */
function bedLevels(height: number) {
  // Shops give the height to the top of the headboard, or of a loft's rails.
  const isLoft = height > 1.4
  const hasHeadboard = height > 0.75
  const top = isLoft ? height - 0.25 : hasHeadboard ? 0.55 : height
  const pillow = Math.min(0.08, top * 0.15)
  const mattressTop = top - pillow
  const mattress = Math.min(0.2, mattressTop * 0.4)
  const rail = Math.min(0.14, mattressTop * 0.25)
  const frameTop = mattressTop - mattress
  return { isLoft, hasHeadboard, pillow, mattressTop, mattress, rail, frameTop }
}

/** How high furniture under a bed can be. Only a loft leaves space, and a bunk has a bed there. */
export function spaceUnderBed({ height, name }: Pick<Piece, 'height' | 'name'>) {
  const { isLoft, frameTop, rail } = bedLevels(height)
  return isLoft && !/\bbunk/i.test(name) ? frameTop - rail : 0
}

function bed({ width, depth, height, name }: Body) {
  if (/\bmattress\b/i.test(name) && height < 0.5) return [box(0, 0, 0, width, height, depth, 'cloth')]

  const { isLoft, hasHeadboard, pillow, mattressTop, mattress, rail, frameTop } = bedLevels(height)
  const board = 0.05

  const back = hasHeadboard ? board : 0
  const parts = [
    ...legs({ width, depth, height }, isLoft ? height : frameTop - rail, 'main'),
    box(0, frameTop - rail, back, width, rail, depth - back),
    box(0.02, frameTop, back + 0.02, width - 0.04, mattress, depth - back - 0.04, 'cloth'),
    // The blanket covers the mattress from below the pillow to the foot.
    box(0.01, frameTop + 0.02, depth * 0.35, width - 0.02, mattress - 0.01, depth * 0.65 - 0.01, 'light'),
    ...cells(width, width > 1.25 ? 2 : 1, Math.min(0.1, width / 8)).map(([x, across]) =>
      box(x, mattressTop, back + 0.08, across, pillow, Math.min(0.38, depth * 0.2), 'cloth'),
    ),
  ]
  if (hasHeadboard) parts.push(box(0, isLoft ? frameTop - rail : 0, 0, width, isLoft ? height - frameTop + rail : height, board))
  return parts
}

function table(size: Size) {
  const thick = Math.min(0.03, size.height / 5)
  return [
    box(0, size.height - thick, 0, size.width, thick, size.depth),
    ...legs(size, size.height - thick),
  ]
}

function desk(size: Size) {
  const { width, depth, height } = size
  if (width < 0.9) return [...table(size), box(0.05, height * 0.55, 0.03, width - 0.1, height * 0.3, 0.015)]
  // A wider desk has room for drawers on one side.
  const drawers = Math.min(0.4, width * 0.32)
  const topThick = 0.03
  const under = height - topThick
  const inset = 0.02
  return [
    box(0, under, 0, width, topThick, depth),
    box(inset, 0, inset, 0.03, under, depth - inset * 2),
    box(inset + 0.03, under * 0.5, inset, width - drawers - inset * 2 - 0.03, under * 0.5, 0.015),
    ...cabinet({ width: drawers, depth: depth - inset * 2, height: under }, 3, 1, 0, false).map(
      (part) => ({ ...part, x: part.x + width - drawers - inset, z: part.z + inset }),
    ),
  ]
}

function chair(size: Size) {
  const { width, depth, height } = size
  const isStool = height < 0.65
  const seatTop = isStool ? height : Math.min(0.47, height * 0.55)
  const seat = Math.min(0.07, seatTop / 3)
  const parts = [
    ...legs(size, seatTop - seat),
    box(0, seatTop - seat, 0, width, seat, depth),
  ]
  if (!isStool) {
    const gap = (height - seatTop) * 0.2
    const post = Math.min(0.04, width / 8)
    parts.push(
      box(width * 0.2, seatTop, 0.01, post, gap, 0.03, 'dark'),
      box(width * 0.8 - post, seatTop, 0.01, post, gap, 0.03, 'dark'),
      box(width * 0.05, seatTop + gap, 0, width * 0.9, height - seatTop - gap, 0.05),
    )
  }
  return parts
}

function shelves({ width, depth, height }: Size) {
  const board = Math.min(0.025, width / 12, height / 12)
  const rows = atLeastOne(height / 0.36)
  const columns = atLeastOne(width / 0.7)
  return [
    // The darker back shows between the shelves.
    box(board, board, 0, width - board * 2, height - board * 2, 0.01, 'dark'),
    ...Array.from({ length: columns + 1 }, (_, i) =>
      box((i * (width - board)) / columns, 0, 0, board, height, depth),
    ),
    ...Array.from({ length: rows + 1 }, (_, i) =>
      box(0, (i * (height - board)) / rows, 0, width, board, depth - 0.002, 'light'),
    ),
  ]
}

function sofa({ width, depth, height }: Size) {
  const arm = Math.min(0.18, width * 0.12)
  const back = Math.min(0.22, depth * 0.28)
  const seatTop = Math.min(0.44, height * 0.55)
  const cushion = seatTop * 0.35
  const inner = width - arm * 2
  const foot = 0.05
  const seats = cells(inner, atLeastOne(inner / 0.65), 0.01)
  return [
    ...legs({ width, depth, height }, foot),
    box(0, foot, 0, width, seatTop - cushion - foot, depth - 0.01),
    box(0, foot, 0, arm, seatTop + 0.14 - foot, depth),
    box(width - arm, foot, 0, arm, seatTop + 0.14 - foot, depth),
    box(arm, foot, 0, inner, height - foot, back * 0.5),
    ...seats.flatMap(([x, across]) => [
      box(arm + x, seatTop - cushion, back, across, cushion, depth - back - 0.02, 'light'),
      box(arm + x, seatTop, back * 0.5, across, (height - seatTop) * 0.9, back * 0.5, 'light'),
    ]),
  ]
}

function fridge(size: Size) {
  const { width, height } = size
  const depth = size.depth - FRONT
  // Tall ones have a freezer door above the main one.
  const split = height > 0.7 ? height * 0.68 : height
  const doors: [number, number][] = split < height ? [[0.03, split - 0.03], [split + 0.01, height - split - 0.01]] : [[0.03, height - 0.03]]
  return [
    box(0, 0, 0, width, height, depth - 0.02, 'dark'),
    ...doors.flatMap(([y, up]) => [
      box(0, y, depth - 0.02, width, up, 0.03),
      box(width * 0.88, y + up * 0.3, depth + 0.01, width * 0.04, up * 0.4, 0.02, 'metal'),
    ]),
  ]
}

function lamp({ width, depth, height }: Size) {
  // Everything stands on the middle of the floor space, stretched to fill it.
  const round = (shape: Part['shape'], share: number, y: number, tall: number, tone: Tone): Part => ({
    shape,
    x: (width * (1 - share)) / 2,
    y,
    z: (depth * (1 - share)) / 2,
    width: width * share,
    height: tall,
    depth: depth * share,
    tone,
  })
  const shade = Math.min(Math.min(width, depth) * 0.8, height * 0.45)
  const base = Math.min(0.03, height / 10)
  return [
    round('cylinder', 0.65, 0, base, 'metal'),
    round('cylinder', 0.08, base, height - base - shade * 0.5, 'metal'),
    round('lampshade', 1, height - shade, shade, 'main'),
  ]
}

function rug({ width, depth, height }: Size) {
  const border = Math.min(0.08, width / 8, depth / 8)
  return [
    box(0, 0, 0, width, height * 0.8, depth, 'dark'),
    box(border, 0, border, width - border * 2, height, depth - border * 2),
  ]
}

function plainBox({ width, depth, height }: Size) {
  const lid = height * 0.12
  return [
    box(width * 0.01, 0, depth * 0.01, width * 0.98, height - lid, depth * 0.98),
    box(0, height - lid, 0, width, lid, depth, 'light'),
  ]
}

/** The shapes that make up a piece of furniture. They never stick out of its size. */
export function furnitureParts(piece: Body): Part[] {
  const { width, depth, height } = piece
  // Too small for legs, doors or cushions, so it is drawn as a plain block.
  const isTiny = Math.min(width, depth, height) < 0.15
  if (isTiny && piece.kind !== 'rug') return plainBox(piece)

  switch (piece.kind) {
    case 'bed':
      return bed(piece)
    case 'desk':
      return desk(piece)
    case 'chair':
      return chair(piece)
    case 'dresser':
      return cabinet(piece, Math.max(2, Math.round(height / 0.24)), atLeastOne(width / 0.8), 0, false)
    case 'nightstand': {
      const lift = height * 0.25
      return [...legs(piece, lift), ...cabinet(piece, height > 0.55 ? 2 : 1, 1, lift, false)]
    }
    case 'wardrobe':
      return cabinet(piece, 1, atLeastOne(width / 0.5), 0, true)
    case 'shelves':
      return shelves(piece)
    case 'sofa':
      return sofa(piece)
    case 'table':
      return table(piece)
    case 'microfridge':
      return fridge(piece)
    case 'lamp':
      return lamp(piece)
    case 'rug':
      return rug(piece)
    case 'box':
      return plainBox(piece)
  }
}
