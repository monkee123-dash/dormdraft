// Asks the server what is on a shop page. If the shop won't let its page be read,
// the link's own words still give a name and a kind to start from.

import { guessKind } from '../shop/kinds'
import { readAddress, type Product } from '../shop/readPage'

export type Lookup = Product & {
  link: string
  /** Why the page couldn't be read, or null if it was. */
  problem: string | null
}

const PROBLEMS: Record<string, string> = {
  blocked: "This shop doesn't let other apps read its pages.",
  missing: 'The shop says this page no longer exists.',
  'not-a-product': "This page doesn't look like it is about one product.",
}
const CANT_REACH = "The shop's page couldn't be opened just now."

/** Finds the link in pasted text. Null if there isn't one. */
export function findLink(text: string) {
  const inText = text.match(/https?:\/\/[^\s"'<>]+/i)?.[0]
  const link = inText ?? `https://${text.trim()}`
  if (!URL.canParse(link)) return null
  return new URL(link).hostname.includes('.') ? link : null
}

export async function lookUp(link: string): Promise<Lookup> {
  let error: string
  try {
    const response = await fetch(`/api/product?url=${encodeURIComponent(link)}`)
    const answer = await response.json()
    if (response.ok) return { ...answer, link, problem: null }
    error = answer.error
  } catch {
    error = 'unreachable'
  }
  const words = readAddress(link)
  return {
    ...words,
    kind: guessKind(words.name),
    size: {},
    image: null,
    price: null,
    link,
    problem: PROBLEMS[error] ?? CANT_REACH,
  }
}
