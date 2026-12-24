import { useState } from 'react'
import { describeRoom, roomHoles } from '../room'
import { useRoom } from '../store'
import { RoomCanvas } from './RoomCanvas'

/** The second screen: the room in 3D. */
export default function Planner() {
  const { units, size, door, window } = useRoom()
  const holes = roomHoles(size, door, window)
  // Changing this number rebuilds the canvas, which puts the camera back.
  const [resets, setResets] = useState(0)

  return (
    <div className="planner">
      <header className="planner-bar">
        <h1>DormDraft</h1>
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
          aria-label={`3D room, ${describeRoom(size, door, window, units)}`}
        >
          <RoomCanvas key={resets} size={size} door={holes.door} window={holes.window} />
        </div>
        <p className="floor-note">Drag to turn the room. Scroll or pinch to zoom.</p>
      </main>
    </div>
  )
}
