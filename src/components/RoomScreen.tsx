import { useState, type ReactNode } from 'react'
import { findProblems } from '../checks'
import { describeItems } from '../furniture'
import { useGuide } from '../guide'
import type { Layout } from '../layout'
import { describeRoom, roomHoles } from '../room'
import { describeSides, roomSides } from '../roommates'
import { Choice } from './Choice'
import { Guide } from './Guide'
import type { View } from './Room3D'
import { RoomCanvas } from './RoomCanvas'
import { SideList } from './SideList'
import { Warnings } from './Warnings'

type Props = {
  layout: Layout
  selectedId: number | null
  /** False when the room is only for looking at. */
  editable: boolean
  /** Shown next to the app's name. */
  note?: ReactNode
  /** The buttons that only this screen has. */
  actions: ReactNode
  /** What is beside the room, if anything. */
  panel?: ReactNode
  /** Takes the place of the hint under the room. */
  footer?: ReactNode
}

/** A room in 3D or from above. The planner and a shared link both use it. */
export function RoomScreen(props: Props) {
  const { layout, selectedId, editable, note, actions, panel, footer } = props
  const { units, size, door, window, items, split } = layout
  const [view, setView] = useState<View>('3D')
  const [resets, setResets] = useState(0)
  const guide = useGuide()
  const step = editable ? guide.step : null

  const holes = roomHoles(size, door, window)
  const sides = roomSides(layout, size)
  const problems = findProblems(items, door, size)
  const problemIds = new Set(problems.flatMap(({ ids }) => ids))
  const doorBlocked = problems.some((problem) => problem.blocksDoor)
  const description = [
    describeRoom(size, door, window, units),
    describeSides(sides, split),
    describeItems(items),
  ].join(' ')

  return (
    <div className="planner" data-guide={step}>
      <header className="planner-bar">
        <h1>DormDraft</h1>
        {note && <p className="planner-note">{note}</p>}
        <Choice
          label="View"
          options={['3D', 'top-down'] as const}
          value={view}
          onChange={setView}
        />
        <button
          className="button button-quiet reset-view"
          type="button"
          onClick={() => setResets(resets + 1)}
        >
          Reset view
        </button>
        {actions}
      </header>
      <main className="planner-body">
        {panel}
        <div className="scene">
          <div
            className="scene-canvas"
            role="img"
            aria-label={`${view === '3D' ? '3D room' : 'Room from above'}, ${description}`}
          >
            <RoomCanvas
              {...{ size, units, items, sides, selectedId, editable }}
              {...{ view, resets, problemIds, doorBlocked }}
              {...holes}
            />
          </div>
          <div className="scene-top">
            {step && <Guide {...{ step, view }} />}
            <Warnings problems={problems} />
            {/* The plan has the names on it, and this would cover the room's width. */}
            {view === '3D' && <SideList {...{ sides, items, size }} />}
          </div>
          {footer || (
            <p className="floor-note">
              {editable && items.length > 0 && 'Drag furniture to move it. '}
              {view === '3D' ? 'Drag the floor to turn the room.' : 'Drag the floor to move the plan.'}{' '}
              Scroll or pinch to zoom.
              {editable && !step && (
                <>
                  {' '}
                  <button className="text-button" type="button" onClick={() => guide.goTo('add')}>
                    Show the tour
                  </button>
                </>
              )}
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
