// Reading, showing and adding up prices. Nothing is converted between currencies:
// that needs exchange rates, which change every day.

export type Money = { amount: number; currency: string }

/** The currencies to choose from. A shop's price can be in any other one too. */
export const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD'] as const

export type Currency = (typeof CURRENCIES)[number]

export const MOST_MONEY = 10_000_000

function formatter(currency: string) {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    trailingZeroDisplay: 'stripIfInteger',
  })
}

/** "$49.99", or "$50" when there are no cents. */
export function formatMoney({ amount, currency }: Money) {
  return formatter(currency).format(amount)
}

/** One amount for each currency: "$120 + €45". */
export function formatTotal(total: Money[]) {
  return total.map(formatMoney).join(' + ')
}

/** "$" for USD. Currencies without a sign of their own give their code. */
export function currencySign(currency: string) {
  const parts = formatter(currency).formatToParts(0)
  return parts.find(({ type }) => type === 'currency')?.value ?? currency
}

/** What a price looks like in a box someone can type in. */
export function amountText(amount: number) {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2)
}

/**
 * Reads a typed price. A comma is a decimal point in "49,99" but only groups
 * digits in "1,299" and "1,20,000". Null if it isn't a price.
 */
export function parseMoney(text: string) {
  const trimmed = text.trim()
  let digits = trimmed
  if (/^\d+,\d{1,2}$/.test(trimmed)) digits = trimmed.replace(',', '.')
  else if (/^\d{1,3}(,\d{2,3})*,\d{3}(\.\d*)?$/.test(trimmed)) digits = trimmed.replaceAll(',', '')
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(digits)) return null
  const amount = Number(digits)
  return amount <= MOST_MONEY ? amount : null
}

/** Adds prices up, apart for each currency, with `first` at the front. */
export function addUp(prices: Money[], first: string): Money[] {
  const sums = new Map<string, number>()
  for (const { amount, currency } of prices) sums.set(currency, (sums.get(currency) ?? 0) + amount)
  return [...sums]
    .map(([currency, sum]) => ({ currency, amount: toCents(sum) }))
    .sort((a, b) => Number(b.currency === first) - Number(a.currency === first))
}

/** Adding decimals leaves tiny errors, which would make 0.1 + 0.2 more than 0.3. */
export function toCents(amount: number) {
  return Math.round(amount * 100) / 100
}
