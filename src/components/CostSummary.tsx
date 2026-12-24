import type { Layout } from '../layout'
import { CURRENCIES, currencySign, formatMoney, formatTotal, toCents, type Currency } from '../money'
import type { makeList } from '../packingList'
import { useRoom } from '../store'
import { MoneyField } from './MoneyField'

type Props = { layout: Layout; list: ReturnType<typeof makeList>; editable: boolean }

const CURRENCY_NAMES = new Intl.DisplayNames('en', { type: 'currency' })

/** The rough total, how it compares with the budget, and what each roommate pays. */
export function CostSummary({ layout, list, editable }: Props) {
  const { setCurrency, setBudget } = useRoom()
  const { currency, budget } = layout
  const { total, shares, unpriced, hasSharedCosts } = list
  const none = formatMoney({ amount: 0, currency })
  const spent = total.find((money) => money.currency === currency)?.amount ?? 0
  const left = toCents((budget ?? 0) - spent)
  const isMixed = total.some((money) => money.currency !== currency)

  return (
    <section className="costs" aria-labelledby="costs-title">
      <h2 id="costs-title">Rough cost</h2>
      <p className="costs-total">{formatTotal(total) || none}</p>
      {unpriced > 0 && (
        <p className="hint">
          {unpriced === 1 ? '1 piece to buy has' : `${unpriced} pieces to buy have`} no price yet.
        </p>
      )}
      {budget !== null && (
        <p className={left < 0 ? 'costs-over' : undefined} role="status">
          {formatMoney({ amount: Math.abs(left), currency })} {left < 0 ? 'over' : 'left in'} your
          budget
        </p>
      )}
      {isMixed && (
        <p className="hint">
          Some shops use another currency. Those prices are added up apart
          {budget !== null && ' and left out of the budget'}.
        </p>
      )}

      {shares.length > 0 && total.length > 0 && (
        <>
          <ul className="costs-shares" aria-label="What each roommate pays">
            {shares.map(({ side, total: share }, index) => (
              <li key={index}>
                <i className="dot" style={{ background: side.color }} />
                <span>{side.name}</span>
                <b>{formatTotal(share) || none}</b>
              </li>
            ))}
          </ul>
          {hasSharedCosts && <p className="hint">Shared pieces are split equally.</p>}
        </>
      )}

      {editable && (
        <div className="costs-settings">
          <div className="costs-setting">
            <span className="field-label">Budget</span>
            <MoneyField
              label="Budget for the whole room"
              value={budget}
              currency={currency}
              onChange={setBudget}
            />
          </div>
          <label className="costs-setting">
            <span className="field-label">Currency</span>
            <select
              value={currency}
              onChange={(event) => setCurrency(event.target.value as Currency)}
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {CURRENCY_NAMES.of(code)} ({currencySign(code)})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
    </section>
  )
}
