import { useId, useState } from 'react'
import { amountText, currencySign, parseMoney } from '../money'

type Props = {
  /** Read out by screen readers, such as "Price of Desk". */
  label: string
  value: number | null
  currency: string
  onChange: (value: number | null) => void
}

/** A box for an amount of money. Empty means there is none. */
export function MoneyField({ label, value, currency, onChange }: Props) {
  const id = useId()
  // While someone is typing, the box shows their text exactly as typed.
  const [draft, setDraft] = useState<string | null>(null)
  const isInvalid = draft !== null && draft.trim() !== '' && parseMoney(draft) === null

  function type(text: string) {
    setDraft(text)
    const amount = parseMoney(text)
    if (amount !== null || text.trim() === '') onChange(amount)
  }

  return (
    <div className="money-field">
      <label className="money-box">
        <span aria-hidden="true">{currencySign(currency)}</span>
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label={`${label} in ${currency}`}
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? id : undefined}
          value={draft ?? (value === null ? '' : amountText(value))}
          onChange={(event) => type(event.target.value)}
          onBlur={() => setDraft(null)}
        />
      </label>
      {isInvalid && (
        <span className="hint hint-error" id={id} role="status">
          Type a number, such as 49.99
        </span>
      )}
    </div>
  )
}
