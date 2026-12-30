import { useEffect } from 'react'
import type { Item } from '../furniture'
import { ownerOf, roomSides } from '../roommates'
import { useRoom } from '../store'
import { formatFootprint } from '../units'

/** What you can do with the selected piece, by button or by key. */
export function SelectedBar({ item }: { item: Item }) {
  const room = useRoom()
  const { units, size, rotateItem, removeItem, select, setShared } = room
  const { id, name } = item
  const sides = roomSides(room, size)
  const owner = ownerOf(item, sides, size)

  useEffect(() => {
    function press(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
      // Letters and Backspace belong to a text box while someone types in it.
      const { target } = event
      if (target instanceof HTMLInputElement && target.type !== 'radio') return

      if (event.key === 'r' || event.key === 'R') rotateItem(id)
      else if (event.key === 'Delete' || event.key === 'Backspace') removeItem(id)
      else if (event.key === 'Escape') select(null)
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [id, rotateItem, removeItem, select])

  return (
    <div className="floor-note selected-bar" role="group" aria-label={`${name}, selected`}>
      <span className="selected-piece">
        <b>{name}</b>
        <small>{formatFootprint(item, units)}</small>
        {sides.length > 0 && <small>{owner ? `On ${owner.name}'s side` : 'Shared'}</small>}
      </span>
      {sides.length > 0 && (
        <button
          className="button button-quiet"
          type="button"
          aria-pressed={Boolean(item.shared)}
          onClick={() => setShared(id, !item.shared)}
        >
          Shared
        </button>
      )}
      <button className="button button-quiet rotate" type="button" onClick={() => rotateItem(id)}>
        Rotate <kbd>R</kbd>
      </button>
      <button className="button button-quiet" type="button" onClick={() => removeItem(id)}>
        Remove <kbd>Del</kbd>
      </button>
    </div>
  )
}
