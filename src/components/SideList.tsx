import type { Item } from '../furniture'
import type { RoomSize } from '../room'
import { ownerOf, type Side } from '../roommates'

type Props = { sides: Side[]; items: Item[]; size: RoomSize }

function pieces(count: number) {
  return count === 1 ? '1 piece' : `${count} pieces`
}

/** Each roommate with their colour and how many pieces they have. */
export function SideList({ sides, items, size }: Props) {
  if (sides.length === 0) return null
  const owners = items.map((item) => ownerOf(item, sides, size))
  const shared = owners.filter((owner) => owner === null).length
  return (
    <ul className="side-list" aria-label="Roommates">
      {sides.map((side, index) => (
        <li key={index}>
          <i className="dot" style={{ background: side.color }} />
          <b>{side.name}</b>
          <span>{pieces(owners.filter((owner) => owner === side).length)}</span>
        </li>
      ))}
      {shared > 0 && (
        <li>
          <b>Shared</b>
          <span>{pieces(shared)}</span>
        </li>
      )}
    </ul>
  )
}
