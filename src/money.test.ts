import { expect, test } from 'vitest'
import { addUp, amountText, currencySign, formatMoney, formatTotal, parseMoney } from './money'

test('reads prices the way people type them', () => {
  expect(parseMoney(' 49.99 ')).toBe(49.99)
  expect(parseMoney('49,99')).toBe(49.99)
  expect(parseMoney('1,299')).toBe(1299)
  expect(parseMoney('1,299.50')).toBe(1299.5)
  expect(parseMoney('1,20,000')).toBe(120000)
  expect(parseMoney('0')).toBe(0)
})

test('refuses what is not a price', () => {
  for (const wrong of ['', 'free', '-5', '1.2.3', '1.299', '1,2,3', '99999999999']) {
    expect(parseMoney(wrong)).toBeNull()
  }
})

test('shows prices with their sign, and cents only when there are some', () => {
  expect(formatMoney({ amount: 1299, currency: 'USD' })).toBe('$1,299')
  expect(formatMoney({ amount: 49.5, currency: 'EUR' })).toBe('€49.50')
  expect(currencySign('INR')).toBe('₹')
  expect([amountText(49.5), amountText(50)]).toEqual(['49.50', '50'])
})

test('adds up each currency apart, the chosen one first', () => {
  const total = addUp(
    [
      { amount: 45, currency: 'EUR' },
      { amount: 0.1, currency: 'USD' },
      { amount: 0.2, currency: 'USD' },
    ],
    'USD',
  )
  expect(total).toEqual([
    { amount: 0.3, currency: 'USD' },
    { amount: 45, currency: 'EUR' },
  ])
  expect(formatTotal(total)).toBe('$0.30 + €45')
})
