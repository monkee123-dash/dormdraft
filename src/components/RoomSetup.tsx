import {
  DOOR_WIDTH,
  fitOpening,
  openingsOverlap,
  PRESETS,
  SIZE_LIMITS,
  WINDOW_WIDTH,
  type Door,
  type RoomSize,
} from '../room'
import { isUntouched, START } from '../layout'
import { roomSides } from '../roommates'
import { useRoom } from '../store'
import { formatLength } from '../units'
import { Choice } from './Choice'
import { FloorPlan } from './FloorPlan'
import { LengthField } from './LengthField'
import { OpeningFields } from './OpeningFields'
import { ReadyRooms } from './ReadyRooms'
import { ReplaceButton } from './ReplaceButton'
import { RoommateFields } from './RoommateFields'

const DIMENSIONS: { key: keyof RoomSize; label: string }[] = [
  { key: 'width', label: 'Width' },
  { key: 'length', label: 'Length' },
  { key: 'height', label: 'Ceiling height' },
]

/** Keeps a length such as "3.4 m" together on one line. */
function unbroken(text: string) {
  return text.replaceAll(' ', '\u00a0')
}

function isSameSize(a: RoomSize, b: RoomSize) {
  return DIMENSIONS.every(({ key }) => Math.abs(a[key] - b[key]) < 0.005)
}

/** Which side the door hangs on, named the way it looks on the plan. */
function HingeChoice({ door, onChange }: { door: Door; onChange: (hinge: Door['hinge']) => void }) {
  const runsAcross = door.wall === 'top' || door.wall === 'bottom'
  const [start, end] = runsAcross ? ['left', 'right'] : ['top', 'bottom']
  return (
    <Choice
      label="Hinges, seen on the plan"
      options={[start, end]}
      value={door.hinge === 'start' ? start : end}
      onChange={(side) => onChange(side === start ? 'start' : 'end')}
    />
  )
}

/** The first screen: the size of the room, and where its door and window are. */
export function RoomSetup() {
  const room = useRoom()
  const { units, size, door, window, setUnits, setSize, setDoor, setWindow, setLayout } = room
  const overlapping = openingsOverlap(fitOpening(door, size), fitOpening(window, size))

  return (
    <div className="setup">
      <main className="controls">
        <header>
          <h1>DormDraft</h1>
          <p>
            Plan your dorm room in 3D before move-in day. Drop in real-size
            furniture, calculate costs, split the space with roommates, and share
            the layout with one link.
          </p>
        </header>

        <ReadyRooms />

        <section className="group">
          <h2>Or set up your own</h2>
          <Choice
            label="Measure in"
            options={['metres', 'feet'] as const}
            value={units}
            onChange={setUnits}
          />
          <div className="presets" role="group" aria-label="Typical rooms">
            {PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                aria-pressed={isSameSize(preset.size, size)}
                onClick={() => setSize(preset.size)}
              >
                <strong>{preset.name}</strong>
                <span>
                  {unbroken(formatLength(preset.size.width, units))} by{' '}
                  {unbroken(formatLength(preset.size.length, units))}
                </span>
              </button>
            ))}
          </div>
          {DIMENSIONS.map(({ key, label }) => (
            <LengthField
              key={key}
              label={label}
              value={size[key]}
              range={SIZE_LIMITS[key]}
              units={units}
              onChange={(metres) => setSize({ [key]: metres })}
            />
          ))}
        </section>

        <OpeningFields
          title="Door"
          opening={door}
          widthRange={DOOR_WIDTH}
          size={size}
          units={units}
          onChange={setDoor}
        >
          <HingeChoice door={door} onChange={(hinge) => setDoor({ hinge })} />
        </OpeningFields>
        <OpeningFields
          title="Window"
          opening={window}
          widthRange={WINDOW_WIDTH}
          size={size}
          units={units}
          onChange={setWindow}
        />
        <RoommateFields />

        <p className="saved-note hint">
          Your room is saved in this browser as you go.{' '}
          <ReplaceButton
            className="text-button"
            label="Start over"
            question="Start over with an empty room?"
            explanation="This removes the furniture, room size and names you have saved here."
            confirm="Start over"
            needsAsking={!isUntouched(room)}
            onReplace={() => setLayout({ ...START, units, currency: room.currency })}
          />
        </p>

        <div className="next-step">
          <a className="button" href="#planner">
            See this room in 3D
          </a>
        </div>
      </main>

      <aside className="floor" aria-label="Floor plan">
        <FloorPlan {...{ size, door, window, units }} sides={roomSides(room, size)} />
        <p className="floor-note" role="status">
          {overlapping
            ? 'The door and window overlap. Move one of them along the wall.'
            : 'Each floor tile is 1 foot (30 cm) across.'}
        </p>
      </aside>
    </div>
  )
}
