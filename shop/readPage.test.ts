import { expect, test } from 'vitest'
import { guessKind, typicalSize } from './kinds.js'
import { readAddress, readPage } from './readPage.js'

const PAGE = 'https://shop.example/p/desk'

function pageWith(data: object, body = '') {
  return `<html><head><title>Shop</title>
    <script type="application/ld+json">${JSON.stringify(data)}</script>
    </head><body>${body}</body></html>`
}

test('reads a product from the data shops publish for search engines', () => {
  const html = pageWith({
    '@graph': [
      { '@type': 'BreadcrumbList' },
      {
        '@type': 'Product',
        name: 'Study desk',
        color: 'Walnut',
        image: ['/desk.jpg'],
        width: { '@type': 'QuantitativeValue', value: 120, unitCode: 'CMT' },
        depth: '60 cm',
        additionalProperty: [{ name: 'Overall Height', value: '75 cm' }],
        offers: { price: '1,129.00', priceCurrency: 'USD' },
      },
    ],
  })
  expect(readPage(html, PAGE)).toEqual({
    name: 'Study desk',
    kind: 'desk',
    size: { width: 1.2, depth: 0.6, height: 0.75 },
    color: '#75543c',
    image: 'https://shop.example/desk.jpg',
    price: { amount: 1129, currency: 'USD' },
  })
})

test("fills in the size from the page's text", () => {
  const html = pageWith(
    { '@type': ['Product'], name: 'MICKE Desk - white 28 3/4x19 5/8 "' },
    '<ul><li><span>Width:</span> <span>28 3/4 &quot;</span></li><li><b>Depth:</b> 19 5/8 &#34;</li></ul>',
  )
  const { name, size } = readPage(html, PAGE)!
  expect(name).toBe('MICKE Desk - white')
  expect(size.width).toBeCloseTo(0.73, 2)
  expect(size.depth).toBeCloseTo(0.498, 2)
  expect(size.height).toBeUndefined()
})

test('uses the first of several variants', () => {
  const html = pageWith({
    '@type': 'ProductGroup',
    name: 'Bookcase',
    hasVariant: [{ '@type': 'Product', name: 'Bookcase, black', offers: [{ price: 50, priceCurrency: 'GBP' }] }],
  })
  expect(readPage(html, PAGE)).toMatchObject({
    name: 'Bookcase, black',
    kind: 'shelves',
    price: { amount: 50, currency: 'GBP' },
  })
})

test('copes without product data, or with broken data', () => {
  const html = `<head><meta content="Mini fridge, black - Coolmart" property="og:title">
    <meta property='og:site_name' content='Coolmart'>
    <script type="application/ld+json">{ broken </script></head>`
  expect(readPage(html, PAGE)).toMatchObject({ name: 'Mini fridge, black', kind: 'microfridge', price: null })
})

test('says no to pages that are not about a product', () => {
  expect(readPage('<title>Our story</title>', PAGE)).toBeNull()
})

test.each(['Products', 'Desks &amp; Computer Desks'])(
  'says no to a page that lists many products, such as "%s"',
  (title) => {
    // IKEA sends links to products it no longer sells to a page like this.
    const html = `<title>${title} - IKEA</title><meta property="og:title" content="${title}"/>
      <meta property="og:type" content="product.group"/>`
    expect(readPage(html, PAGE)).toBeNull()
  },
)

test.each([
  ['Mesh office desk chair', 'chair'],
  ['Twin XL platform bed frame', 'bed'],
  ['5-shelf bookcase', 'shelves'],
  ['Bedside table', 'nightstand'],
  ['Desk lamp', 'lamp'],
  ['Loft bed with desk and shelves', 'bed'],
  ['Desk w/ bookcase', 'desk'],
  ['Set with 2 chairs', 'chair'],
  ['Wall poster', 'box'],
])('takes "%s" for a %s', (name, kind) => {
  expect(guessKind(name)).toBe(kind)
})

test('knows how big a twin XL bed is', () => {
  const { width, depth } = typicalSize('bed', 'Metal bed frame, Twin XL')
  expect([width, depth].map((side) => Math.round(side * 100))).toEqual([97, 203])
})

test('reads what it can from the link alone', () => {
  expect(readAddress('https://www.target.com/p/twin-xl-metal-platform-bed-black/-/A-1006016432')).toEqual({
    name: 'Twin xl metal platform bed black',
    kind: 'bed',
    color: '#2f3437',
  })
  expect(readAddress('https://shop.example/dp/B0C1234567').name).toBe('')
})
