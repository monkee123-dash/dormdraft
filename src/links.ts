// Reading web addresses that were typed, pasted or saved.

/** The address, or null if it isn't one. `URL.canParse` is missing on iPhones before iOS 17. */
export function readUrl(text: string) {
  try {
    return new URL(text)
  } catch {
    return null
  }
}
