import { useEffect, useState } from 'react'
import { isUntouched, type Layout } from '../layout'
import { unpackLayout } from '../shareLink'
import { useRoom } from '../store'
import { ReplaceButton } from './ReplaceButton'
import { ListScreen } from './ListScreen'
import { RoomScreen } from './RoomScreen'

// Loaded with lazy() in App.tsx, which needs a default export.
/**
 * A room someone shared, unpacked from the link. It is only for looking at, and
 * stays out of the store, so opening a link never touches the visitor's own room.
 */
export default function SharedRoom({ code }: { code: string }) {
  const room = useRoom()
  const [layout, setLayout] = useState<Layout | 'loading' | null>('loading')
  const [showsList, setShowsList] = useState(false)

  useEffect(() => {
    let isCurrent = true
    unpackLayout(code).then((unpacked) => {
      if (isCurrent) setLayout(unpacked)
    })
    return () => {
      isCurrent = false
    }
  }, [code])

  if (layout === 'loading') return <p className="notice">Opening the shared room</p>
  if (!layout) {
    return (
      <div className="notice" role="alert">
        <p>
          This link doesn't open a room. Part of it may be missing, so ask for it again and copy
          all of it.
        </p>
        <a className="button" href="#room">
          Plan your own room
        </a>
      </div>
    )
  }

  function editCopy(copy: Layout) {
    room.setLayout(copy)
    window.location.hash = '#planner'
  }

  const note = 'Shared room, view only'
  const actions = (
    <>
      <button
        className="button button-quiet"
        type="button"
        onClick={() => setShowsList(!showsList)}
      >
        {showsList ? 'Back to room' : 'Packing list'}
      </button>
      <ReplaceButton
        className="button"
        label="Edit a copy"
        question="Replace your own room?"
        explanation="You already have a room saved in this browser. Editing a copy of this one replaces it."
        confirm="Replace my room"
        needsAsking={!isUntouched(room)}
        onReplace={() => editCopy(layout)}
      />
    </>
  )
  if (showsList) return <ListScreen {...{ layout, note, actions }} />
  return <RoomScreen {...{ layout, note, actions }} selectedId={null} editable={false} />
}
