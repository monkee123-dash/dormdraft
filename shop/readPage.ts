// Reads a shop's product page: name, photo, price, colour and size.
// Most shops describe their products for search engines in a block of data
// called JSON-LD, so that is read first and the page's own text fills the gaps.

import { guessColor, guessKind, type Kind } from './kinds.js'
import { findSize, readLength, type FoundSize } from './sizes.js'

export type Product = {
  name: string
  kind: Kind
  /** Whatever the page gave, in metres. Sides it didn't give are left out. */
  size: FoundSize
  color: string | null
  image: string | null
  price: { amount: number; currency: string } | null
}

type Data = Record<string, unknown>

const ENTITIES: Record<string, string> = {
  amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', times: '×',
  frac12: '½', frac14: '¼', frac34: '¾', Prime: '″', prime: '′', rdquo: '”', rsquo: '’',
}

function decode(text: string) {
  return text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, code: string) => {
    if (code[0] !== '#') return ENTITIES[code] ?? whole
    const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : +code.slice(1)
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : whole
  })
}

/** The words on a page, one line for each separate bit of text. */
function pageText(html: string) {
  const visible = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|head|nav|footer)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/?(b|strong|em|i|span|sup|sub)\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, '\n')
  return decode(visible)
}

/** The value of a <meta> tag, whichever way round its attributes are written. */
function meta(html: string, key: string) {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (!new RegExp(`(?:property|name|itemprop)\\s*=\\s*["']?${key}["'\\s/>]`, 'i').test(tag)) continue
    const content = tag.match(/content\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    if (content) return decode(content[1] ?? content[2]).trim()
  }
  return ''
}

const isData = (value: unknown): value is Data => typeof value === 'object' && value !== null
const asText = (value: unknown) => (typeof value === 'string' ? decode(value).trim() : '')
const first = (value: unknown) => (Array.isArray(value) ? value[0] : value)

function hasType(data: Data, type: string) {
  return [data['@type']].flat().includes(type)
}

/** Looks through nested JSON-LD for the product. */
function findProduct(value: unknown, depth = 0): Data | null {
  if (!isData(value) || depth > 6) return null
  if (!Array.isArray(value) && hasType(value, 'Product')) return value
  if (!Array.isArray(value) && hasType(value, 'ProductGroup')) {
    // A group is one product in several colours or sizes. Use the first.
    const variant = first(value.hasVariant)
    return isData(variant) ? { ...value, ...variant } : value
  }
  const nested = Array.isArray(value) ? value : [value['@graph'], value.mainEntity]
  for (const item of nested) {
    const found = findProduct(item, depth + 1)
    if (found) return found
  }
  return null
}

function readProductData(html: string): Data {
  const blocks = html.matchAll(
    /<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi,
  )
  for (const [, json] of blocks) {
    try {
      const found = findProduct(JSON.parse(json))
      if (found) return found
    } catch {
      // Some shops publish broken JSON. The rest of the page can still be read.
    }
  }
  return {}
}

// Unit codes from the UN list that schema.org uses.
const UNIT_CODES: Record<string, string> = {
  INH: 'in', CMT: 'cm', MMT: 'mm', MTR: 'm', FOT: 'ft',
}

/** A side given as '30 in' or as { value: 30, unitCode: 'INH' }. */
function readSideData(data: unknown) {
  if (typeof data === 'string') return readLength(decode(data))
  if (!isData(data)) return null
  const unit = asText(data.unitText) || UNIT_CODES[asText(data.unitCode)] || ''
  return readLength(decode(`${String(data.value)} ${unit}`))
}

function sizeFromData(product: Data): FoundSize {
  const size: FoundSize = {}
  const properties = [product.additionalProperty].flat().filter(isData)
  for (const side of ['width', 'depth', 'height'] as const) {
    const property = properties.find((item) =>
      new RegExp(`^((overall|product|assembled|item) )*${side}$`, 'i').test(asText(item.name)),
    )
    const metres = readSideData(product[side]) ?? readSideData(property)
    if (metres && metres >= 0.005 && metres <= 5) size[side] = metres
  }
  return size
}

function readPrice(html: string, product: Data): Product['price'] {
  const offer = first(product.offers)
  const data = isData(offer) ? offer : {}
  const specified = first(data.priceSpecification)
  const spec = isData(specified) ? specified : {}
  const amount = Number(
    String(
      data.price ?? data.lowPrice ?? spec.price ??
        (meta(html, 'product:price:amount') || meta(html, 'og:price:amount')),
    ).replace(/,(?=\d{3})/g, ''),
  )
  const currency =
    asText(data.priceCurrency) || asText(spec.priceCurrency) ||
    meta(html, 'product:price:currency') || meta(html, 'og:price:currency')
  return amount > 0 && /^[A-Z]{3}$/.test(currency) ? { amount, currency } : null
}

function readImage(html: string, product: Data, pageUrl: string) {
  const data = first(product.image)
  const address = isData(data)
    ? asText(data.contentUrl) || asText(data.url)
    : asText(data) || meta(html, 'og:image')
  if (!address) return null
  const url = URL.canParse(address, pageUrl) ? new URL(address, pageUrl) : null
  return url?.protocol === 'https:' ? url.href : null
}

/** Shops put their own name on the end of a title: "Desk, white - IKEA". */
function withoutShopName(title: string, html: string) {
  const site = meta(html, 'og:site_name')
  const end = title.match(/\s+[-–|:]\s+([^-–|:]+)$/)
  if (!end) return title
  const isShop = /ikea|target|walmart|wayfair|amazon/i.test(end[1]) || end[1].trim() === site
  return isShop ? title.slice(0, end.index) : title
}

/** Takes a size off the end of a name: 'Desk - white 28 3/4x19 5/8 "'. */
function withoutSize(name: string) {
  return name.replace(/[\s,]+\d[\d\s/.,x×-]*(?:"|″|cm|mm|in)\s*$/i, '') || name
}

/** Null when the page doesn't look like it is about one product. */
export function readPage(html: string, pageUrl: string): Product | null {
  const data = readProductData(html)
  // A list of many products. IKEA sends links to things it no longer sells to one.
  if (!('name' in data) && meta(html, 'og:type') === 'product.group') return null
  const isProduct = 'name' in data || meta(html, 'og:type').includes('product')
  const title = meta(html, 'og:title') || decode(html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? '')
  const name = withoutShopName((asText(data.name) || title).replace(/\s+/g, ' ').trim(), html)
  const kind = guessKind(name) !== 'box' ? guessKind(name) : guessKind(title)
  if (!name || (!isProduct && kind === 'box')) return null

  const description = [
    asText(data.description),
    meta(html, 'description'),
    meta(html, 'og:description'),
  ].join('\n')
  return {
    name: withoutSize(name).slice(0, 120),
    kind,
    // Later ones win, so this goes from the least sure to the surest.
    size: {
      ...findSize(name, kind),
      ...findSize(title, kind),
      ...findSize(pageText(html), kind),
      ...findSize(description, kind),
      ...sizeFromData(data),
    },
    color: guessColor(asText(data.color)) ?? guessColor(name) ?? guessColor(title),
    image: readImage(html, data, pageUrl),
    price: readPrice(html, data),
  }
}

/** What a link's own words say, for shops that don't let the app read their pages. */
export function readAddress(address: string): Pick<Product, 'name' | 'kind' | 'color'> {
  const words = (part: string) => part.replace(/\.\w+$/, '').split(/[-_+]|%20/).filter(Boolean)
  const parts = new URL(address).pathname.split('/').map(words)
  // The product's name is the part with the most words in it, leaving out ids.
  const isWord = (word: string) => /^[a-z]{2,}$/i.test(word)
  const best = parts
    .map((part) => part.filter((word) => isWord(word) || /^\d{1,2}$/.test(word)))
    .reduce((longest, part) => (part.length > longest.length ? part : longest), [])
  const name = best.some(isWord) && best.length > 1 ? best.join(' ') : ''
  return {
    name: (name.charAt(0).toUpperCase() + name.slice(1)).slice(0, 120),
    kind: guessKind(name),
    color: guessColor(name),
  }
}
