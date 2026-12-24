import { expect, test } from 'vitest'
import { isPublicAddress, parseLink } from './fetchPage.js'

test.each([
  'ftp://shop.example/desk',
  'http://localhost/desk',
  'http://127.0.0.1/',
  'http://2130706433/',
  'http://169.254.169.254/latest/meta-data',
  'http://[::1]/',
  'http://[::ffff:10.0.0.1]/',
  'https://shop.example:8080/',
  'https://user:pass@shop.example/',
  'not a link',
])('refuses %s', (link) => {
  expect(() => parseLink(link)).toThrow('bad-link')
})

test('allows ordinary shop links', () => {
  expect(parseLink('https://www.shop.example/p/desk?color=white').hostname).toBe('www.shop.example')
})

test('tells public addresses from private ones', () => {
  expect(isPublicAddress('93.184.216.34')).toBe(true)
  expect(isPublicAddress('2606:2800:220:1::1')).toBe(true)
  expect(isPublicAddress('192.168.1.1')).toBe(false)
  expect(isPublicAddress('fd00::1')).toBe(false)
  expect(isPublicAddress('2002:a00:1::')).toBe(false)
})
