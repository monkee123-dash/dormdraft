import { SOURCES, type Item, type Source } from '../furniture'
import { formatMoney } from '../money'
import { DONE_LABELS, priceOf, SOURCE_LABELS } from '../packingList'
import type { Listing } from '../store'
import { formatLength, type Units } from '../units'
import { MoneyField } from './MoneyField'

type Props = {
  item: Item
  units: Units
  currency: string
  /** Left out when the list is only for looking at. */
  onChange?: (change: Listing) => void
}

/** One piece: a tick, its size, where it comes from and what it costs. */
export function ListRow({ item, units, currency, onChange }: Props) {
  const { name, source, shop, width, depth, height } = item
  const doneLabel = DONE_LABELS[source]
  const price = priceOf(item, currency)
  const isDone = Boolean(doneLabel && item.done)
  const size = [width, depth, height].map((side) => formatLength(side, units)).join(' × ')

  return (
    <li className="list-row" data-done={isDone}>
      {doneLabel ? (
        <label className="list-tick">
          <input
            type="checkbox"
            aria-label={`${doneLabel}: ${name}`}
            checked={isDone}
            disabled={!onChange}
            onChange={(event) => onChange?.({ done: event.target.checked })}
          />
        </label>
      ) : (
        <span className="list-tick" />
      )}
      <div className="list-piece">
        <b>{name}</b>
        <small>
          {size}
          {shop && (
            <>
              {' · '}
              <a href={shop.link} target="_blank" rel="noreferrer">
                Open shop page
              </a>
            </>
          )}
        </small>
      </div>
      <div className="list-source">
        {onChange ? (
          <select
            aria-label={`Where ${name} comes from`}
            value={source}
            // Packed and bought are different things, so the tick starts again.
            onChange={(event) => onChange({ source: event.target.value as Source, done: false })}
          >
            {SOURCES.map((option) => (
              <option key={option} value={option}>
                {SOURCE_LABELS[option]}
              </option>
            ))}
          </select>
        ) : (
          SOURCE_LABELS[source]
        )}
      </div>
      <div className="list-price">
        {source === 'buy' &&
          (onChange ? (
            <MoneyField
              label={`Price of ${name}`}
              value={price?.amount ?? null}
              currency={price?.currency ?? currency}
              onChange={(amount) => onChange({ price: amount ?? undefined })}
            />
          ) : price ? (
            formatMoney(price)
          ) : (
            'No price yet'
          ))}
      </div>
    </li>
  )
}
