import { CATALOG } from '../furniture'
import { useRoom } from '../store'
import { formatLength } from '../units'
import { ShopLink } from './ShopLink'

/** Ways to add furniture: a link to a shop, or a typical piece from the list. */
export function FurniturePanel() {
  const { units, addItem } = useRoom()
  return (
    <section className="furniture-panel" aria-labelledby="furniture-title">
      <h2 id="furniture-title">Add furniture</h2>
      <ShopLink />
      <ul>
        {CATALOG.map((piece) => (
          <li key={piece.name}>
            <button type="button" onClick={() => addItem(piece)}>
              <i className="swatch" style={{ background: piece.color }} />
              <span>
                <b>{piece.name}</b>
                <small>
                  {formatLength(piece.width, units)} × {formatLength(piece.depth, units)}
                </small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
