import { CATALOG } from '../furniture'
import { useRoom } from '../store'
import { formatLength } from '../units'

/** The list of furniture. Clicking a piece puts it in the room. */
export function FurniturePanel() {
  const { units, addItem } = useRoom()
  return (
    <section className="furniture-panel" aria-labelledby="furniture-title">
      <h2 id="furniture-title">Add furniture</h2>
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
