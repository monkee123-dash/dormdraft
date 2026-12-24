import { defaultName, MOST_ROOMMATES, NAME_LENGTH, roomSides, SPLITS } from '../roommates'
import { useRoom } from '../store'
import { Choice } from './Choice'

const COUNTS = Array.from({ length: MOST_ROOMMATES }, (_, index) => String(index + 1))

/** How many people share the room, what they are called and how it is split. */
export function RoommateFields() {
  const room = useRoom()
  const { size, roommates, split, setRoommateCount, renameRoommate, setSplit } = room
  const sides = roomSides(room, size)

  return (
    <section className="group">
      <h2>Roommates</h2>
      <Choice
        label="People in this room"
        options={COUNTS}
        value={String(roommates.length)}
        onChange={(count) => setRoommateCount(Number(count))}
      />
      {sides.length > 0 && (
        <>
          <Choice label="Split the floor" options={SPLITS} value={split} onChange={setSplit} />
          {sides.map(({ color }, index) => (
            <label className="roommate" key={index}>
              <i className="dot" style={{ background: color }} />
              <input
                type="text"
                autoComplete="off"
                aria-label={`Name of roommate ${index + 1}`}
                maxLength={NAME_LENGTH}
                placeholder={defaultName(index)}
                value={roommates[index]}
                onChange={(event) => renameRoommate(index, event.target.value)}
              />
            </label>
          ))}
          <span className="hint">
            Furniture belongs to whoever's part of the floor it stands on. You can mark a piece as
            shared in the 3D view.
          </span>
        </>
      )}
    </section>
  )
}
