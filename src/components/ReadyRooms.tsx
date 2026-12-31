import { areaOf } from '../furniture'
import { isUntouched } from '../layout'
import { fillFrom, isReadyRoom, READY_ROOMS, type ReadyRoom } from '../readyRooms'
import { doorSwing, type Opening } from '../room'
import { roomSides } from '../roommates'
import { useRoom } from '../store'
import { formatLength } from '../units'
import { ReplaceButton } from './ReplaceButton'

/** A small picture of a ready-made room from above. The words next to it say the rest. */
function SmallPlan({ room }: { room: ReadyRoom }) {
  const { size, door, window, items, split, people } = room
  const { width, length } = size
  const sides = roomSides({ roommates: Array<string>(people).fill(''), split }, size)
  // A window has no hinges, but the two ends of its opening are found the same way.
  const ends = (opening: Opening) => {
    const { hinge, shut } = doorSwing({ ...opening, hinge: 'start' }, size)
    return { x1: hinge.x, y1: hinge.z, x2: shut.x, y2: shut.z }
  }
  return (
    <svg className="small-plan" viewBox={`-0.1 -0.1 ${width + 0.2} ${length + 0.2}`} aria-hidden="true">
      <rect className="tile-light" width={width} height={length} />
      {sides.map(({ color, area }, index) => (
        <rect
          className="side"
          key={index}
          x={area.left}
          y={area.top}
          width={area.right - area.left}
          height={area.bottom - area.top}
          fill={color}
        />
      ))}
      {/* Rugs first, so they lie under the rest. */}
      {[...items]
        .sort((a, b) => Number(b.kind === 'rug') - Number(a.kind === 'rug'))
        .map((item) => {
          const { left, right, top, bottom } = areaOf(item)
          return (
            <rect
              className="small-piece"
              key={item.id}
              x={left}
              y={top}
              width={right - left}
              height={bottom - top}
              fill={item.color}
            />
          )
        })}
      <g strokeWidth={0.14}>
        <rect className="tape" width={width} height={length} />
        <line className="window" {...ends(window)} />
        <line className="door" {...ends(door)} />
      </g>
    </svg>
  )
}

/** Furnished rooms to start from. Picking one opens it in the planner. */
export function ReadyRooms() {
  const room = useRoom()
  return (
    <section className="group">
      <h2>Start from a ready-made room</h2>
      <ul className="ready-rooms">
        {READY_ROOMS.map((ready) => {
          const lostNames = room.roommates.slice(ready.people).filter((name) => name.trim())
          return (
            <li key={ready.name}>
              <ReplaceButton
                className="ready-room"
                label={
                  <>
                    <SmallPlan room={ready} />
                    <span>
                      <b>{ready.name}</b>
                      <small>{ready.people === 1 ? 'For 1 person' : `For ${ready.people} people`}</small>
                      <small>
                        {formatLength(ready.size.width, room.units)} by{' '}
                        {formatLength(ready.size.length, room.units)}
                      </small>
                    </span>
                  </>
                }
                question={`Replace your room with "${ready.name}"?`}
                explanation={
                  'This replaces the furniture, room size, door and window you have saved here.' +
                  (lostNames.length > 0 ? ` It also removes ${lostNames.join(' and ')} from the roommates.` : '')
                }
                confirm="Replace my room"
                needsAsking={lostNames.length > 0 || (!isUntouched(room) && !isReadyRoom(room))}
                onReplace={() => {
                  room.setLayout(fillFrom(ready, room))
                  window.location.hash = '#planner'
                }}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
