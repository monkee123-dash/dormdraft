import { useRoom } from '../store'
import { FurniturePanel } from './FurniturePanel'
import { RoomScreen } from './RoomScreen'
import { SelectedBar } from './SelectedBar'
import { ShareButton } from './ShareButton'

// Loaded with lazy() in App.tsx, which needs a default export.
/** The second screen: your room, with furniture to add and move. */
export default function Planner() {
  const room = useRoom()
  const selected = room.items.find((item) => item.id === room.selectedId)
  return (
    <RoomScreen
      layout={room}
      selectedId={room.selectedId}
      editable
      actions={
        <>
          <a className="button button-quiet" href="#room">
            Edit room
          </a>
          <a className="button button-quiet" href="#list">
            Packing list
          </a>
          <ShareButton />
        </>
      }
      panel={<FurniturePanel />}
      footer={selected && <SelectedBar item={selected} />}
    />
  )
}
