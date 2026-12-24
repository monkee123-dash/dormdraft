import { useState } from 'react'
import { describeRoom, roomHoles } from '../room'
import { useRoom } from '../store'
import { Choice } from './Choice'
import type { View } from './Room3D'
import { RoomCanvas } from './RoomCanvas'

// Loaded with lazy() in App.tsx, which needs a default export.
/** The second screen: the room in 3D or from above. */
export default function Planner() {
  const { units, size, door, window } = useRoom()
  const description = describeRoom(size, door, window, units)
  const holes = roomHoles(size, door, window)
  const [view, setView] = useState<View>('3D')
  const [resets, setResets] = useState(0)

  return (
    <div className="planner">
      <header className="planner-bar">
        <h1>DormDraft</h1>
        <Choice
          label="View"
          options={['3D', 'top-down'] as const}
          value={view}
          onChange={setView}
        />
        <a className="button button-quiet" href="#room">
          Edit room
        </a>
        <button
          className="button button-quiet"
          type="button"
          onClick={() => setResets(resets + 1)}
        >
          Reset view
        </button>
      </header>
      <main className="scene">
        <div
          className="scene-canvas"
          role="img"
          aria-label={`${view === '3D' ? '3D room' : 'Room from above'}, ${description}`}
        >
          <RoomCanvas {...{ size, units, view, resets }} {...holes} />
        </div>
        <p className="floor-note">
          {view === '3D' ? 'Drag to turn the room.' : 'Drag to move the plan.'} Scroll or pinch
          to zoom.
        </p>
      </main>
    </div>
  )
}
