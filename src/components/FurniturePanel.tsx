import { useState } from 'react'
import { CATALOG } from '../furniture'
import { useRoom } from '../store'
import { formatFootprint } from '../units'
import { ShopLink } from './ShopLink'

/** Ways to add furniture: a link to a shop, or a typical piece from the list. */
export function FurniturePanel() {
  const { units, addItem } = useRoom()
  // A phone has no space to spare, so there the link form waits behind a button.
  const [showsLink, setShowsLink] = useState(false)
  return (
    <section className="furniture-panel" aria-labelledby="furniture-title">
      <div className="furniture-title">
        <h2 id="furniture-title">Add furniture</h2>
        <button
          className="text-button"
          type="button"
          aria-expanded={showsLink}
          onClick={() => setShowsLink(!showsLink)}
        >
          {showsLink ? 'Close' : 'Shop link or own size'}
        </button>
      </div>
      <div className="furniture-link" data-open={showsLink}>
        <ShopLink onAdded={() => setShowsLink(false)} />
      </div>
      <ul>
        {CATALOG.map((piece) => (
          <li key={piece.name}>
            <button type="button" onClick={() => addItem(piece)}>
              <i className="swatch" style={{ background: piece.color }} />
              <span>
                <b>{piece.name}</b>
                <small>{formatFootprint(piece, units)}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
