import { useRoom } from '../store'
import { ListScreen } from './ListScreen'
import { ShareButton } from './ShareButton'

/** The packing list of your own room. */
export function MyList() {
  const room = useRoom()
  return (
    <ListScreen
      layout={room}
      onChange={room.setListing}
      actions={
        <>
          <a className="button button-quiet" href="#planner">
            Back to room
          </a>
          <ShareButton />
        </>
      }
    />
  )
}
