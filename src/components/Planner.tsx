import { useState } from 'react'
import { findProblems } from '../checks'
import { describeItems } from '../furniture'
import { describeRoom, roomHoles } from '../room'
import { useRoom } from '../store'
import { Choice } from './Choice'
import { FurniturePanel } from './FurniturePanel'
import type { View } from './Room3D'
import { RoomCanvas } from './RoomCanvas'
import { SelectedBar } from './SelectedBar'
import { Warnings } from './Warnings'

// Loaded with lazy() in App.tsx, which needs a default export.
/** The second screen: the room in 3D or from above. */
export default function Planner() {
  const { units, size, door, window, items, selectedId } = useRoom()
  const description = `${describeRoom(size, door, window, units)} ${describeItems(items)}`
  const selected = items.find((item) => item.id === selectedId)
  const holes = roomHoles(size, door, window)
  const problems = findProblems(items, door, size)
  const problemIds = new Set(problems.flatMap(({ ids }) => ids))
  const doorBlocked = problems.some((problem) => problem.blocksDoor)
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
      <main className="planner-body">
        <FurniturePanel />
        <div className="scene">
          <div
            className="scene-canvas"
            role="img"
            aria-label={`${view === '3D' ? '3D room' : 'Room from above'}, ${description}`}
          >
            <RoomCanvas
              {...{ size, units, items, view, resets, problemIds, doorBlocked }}
              {...holes}
            />
          </div>
          <Warnings problems={problems} />
          {selected ? (
            <SelectedBar item={selected} />
          ) : (
            <p className="floor-note">
              {items.length > 0 && 'Drag furniture to move it. '}
              {view === '3D' ? 'Drag the floor to turn the room.' : 'Drag the floor to move the plan.'}{' '}
              Scroll or pinch to zoom.
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
