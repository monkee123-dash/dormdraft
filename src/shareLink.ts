// Packs a layout into a link and unpacks it again. The layout is the part of the
// address after the #, which browsers never send to a server.

import { layoutOf, readLayout, type Layout } from './layout'

export const SHARE_HASH = '#view='

// Far longer than any real layout. Stops a made-up link from freezing the page.
const LONGEST_CODE = 50_000

/** Runs bytes through a browser stream, such as one that compresses them. */
async function pipe(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) {
  const output = new Blob([bytes]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(output).arrayBuffer())
}

/**
 * Shorter numbers make a shorter link. Rounding to millimetres would be too much:
 * pieces that only touch would overlap by a hair, and the link would show warnings.
 */
function roundNumbers(_key: string, value: unknown) {
  return typeof value === 'number' ? Math.round(value * 1e7) / 1e7 : value
}

export async function packLayout(layout: Layout) {
  const json = JSON.stringify(layoutOf(layout), roundNumbers)
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw'))
  const base64 = btoa(Array.from(packed, (byte) => String.fromCharCode(byte)).join(''))
  // + / and = have other meanings in an address, so they are swapped or left out.
  return base64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

/** Null when the code is damaged, for example because part of the link is missing. */
export async function unpackLayout(code: string): Promise<Layout | null> {
  if (code.length > LONGEST_CODE) return null
  try {
    const base64 = code.replaceAll('-', '+').replaceAll('_', '/')
    const packed = Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0))
    const bytes = await pipe(packed, new DecompressionStream('deflate-raw'))
    return readLayout(JSON.parse(new TextDecoder().decode(bytes)))
  } catch {
    return null
  }
}

export async function makeShareLink(layout: Layout) {
  const { origin, pathname } = window.location
  return `${origin}${pathname}${SHARE_HASH}${await packLayout(layout)}`
}
