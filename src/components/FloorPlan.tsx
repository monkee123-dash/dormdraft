import {
  describeRoom,
  doorSwing,
  fitOpening,
  solidStretches,
  wallLength,
  WALLS,
  type Door,
  type Opening,
  type RoomSize,
  type Wall,
} from '../room'
import type { Side } from '../roommates'
import { FOOT, formatLength, type Units } from '../units'

type Props = { size: RoomSize; door: Door; window: Opening; units: Units; sides: Side[] }

// The floor carries on past the drawing so it fills a panel of any shape.
const FAR = 60

/** Turns "this far along that wall" into a point on the plan. */
function pointOn(wall: Wall, along: number, size: RoomSize) {
  if (wall === 'top') return { x: along, y: 0 }
  if (wall === 'bottom') return { x: along, y: size.length }
  if (wall === 'left') return { x: 0, y: along }
  return { x: size.width, y: along }
}

function Strip(props: { wall: Wall; from: number; to: number; size: RoomSize; className: string }) {
  const start = pointOn(props.wall, props.from, props.size)
  const end = pointOn(props.wall, props.to, props.size)
  return <line className={props.className} x1={start.x} y1={start.y} x2={end.x} y2={end.y} />
}

/** The quarter circle of floor the door needs to open. */
function Swing({ door, size, strokeWidth }: { door: Door; size: RoomSize; strokeWidth: number }) {
  const { hinge, shut, open, radius, clockwise } = doorSwing(door, size)
  const arc = `A${radius} ${radius} 0 0 ${clockwise ? 1 : 0} ${open.x} ${open.z}`
  return (
    <path
      className="swing"
      strokeWidth={strokeWidth}
      d={`M${shut.x} ${shut.z}${arc}L${hinge.x} ${hinge.z}`}
    />
  )
}

/** A name just inside the room, next to its door or window. */
function OpeningLabel({ name, opening, size, gap }: {
  name: string
  opening: Opening
  size: RoomSize
  gap: number
}) {
  const { x, y } = pointOn(opening.wall, opening.offset + opening.width / 2, size)
  const inward = { top: [0, gap], bottom: [0, -gap], left: [gap, 0], right: [-gap, 0] }[
    opening.wall
  ]
  const turn = { top: 0, bottom: 0, left: -90, right: 90 }[opening.wall]
  return (
    <text transform={`translate(${x + inward[0]} ${y + inward[1]}) rotate(${turn})`}>{name}</text>
  )
}

/** Each roommate's part of the floor in their colour, with their name outside the walls. */
function Sides({ sides, size, scale }: { sides: Side[]; size: RoomSize; scale: number }) {
  return sides.map(({ name, color, area }, index) => {
    const { left, right, top, bottom } = area
    const runsAcross = bottom - top === size.length
    const place = runsAcross
      ? `translate(${(left + right) / 2} ${-0.32 * scale})`
      : `translate(${size.width + 0.32 * scale} ${(top + bottom) / 2}) rotate(90)`
    // A long name gets smaller letters, so it stays next to its own part.
    const available = runsAcross ? right - left : bottom - top
    const fontSize = Math.min(0.2 * scale, available / (name.length * 0.6))
    return (
      <g key={index}>
        <rect className="side" x={left} y={top} width={right - left} height={bottom - top} fill={color} />
        {index > 0 && (
          <line
            className="tape"
            strokeWidth={0.04 * scale}
            x1={left}
            y1={top}
            x2={runsAcross ? left : right}
            y2={runsAcross ? bottom : top}
          />
        )}
        <text className="side-name" transform={place} fontSize={fontSize} style={{ fill: color }}>
          {name}
        </text>
      </g>
    )
  })
}

/** The room from above, marked out in tape on a floor of one-foot tiles. */
export function FloorPlan({ size, door, window, units, sides }: Props) {
  const { width, length } = size
  const openings = { door: fitOpening(door, size), window: fitOpening(window, size) }

  // Text and tape scale with the room, so they look the same size on screen.
  const scale = Math.max(width, length) / 4.3
  const margin = (sides.length > 0 ? 1 : 0.75) * scale
  // Names of roommates go between the wall and the room's width.
  const widthGap = sides.length > 0 && sides[0].area.bottom === length ? 0.7 : 0.36
  const viewBox = [-margin, -margin, width + margin * 2, length + margin * 2].join(' ')

  const summary = `Room plan, ${describeRoom(size, door, window, units)}`

  return (
    <svg className="plan" viewBox={viewBox} role="img" aria-label={summary}>
      <defs>
        <pattern id="tiles" width={FOOT * 2} height={FOOT * 2} patternUnits="userSpaceOnUse">
          <rect className="tile-light" width={FOOT * 2} height={FOOT * 2} />
          <rect className="tile-dark" width={FOOT} height={FOOT} />
          <rect className="tile-dark" x={FOOT} y={FOOT} width={FOOT} height={FOOT} />
        </pattern>
      </defs>
      <rect x={-FAR} y={-FAR} width={FAR * 2} height={FAR * 2} fill="url(#tiles)" />
      <path
        className="outside"
        fillRule="evenodd"
        d={`M${-FAR} ${-FAR}H${FAR}V${FAR}H${-FAR}Z M0 0H${width}V${length}H0Z`}
      />

      <Sides {...{ sides, size, scale }} />
      <Swing door={openings.door} size={size} strokeWidth={0.025 * scale} />
      <g strokeWidth={0.1 * scale}>
        {WALLS.map((wall) => {
          const cuts = Object.values(openings).filter((opening) => opening.wall === wall)
          return solidStretches(wallLength(wall, size), cuts).map(([from, to]) => (
            <Strip className="tape" key={`${wall}-${from}`} {...{ wall, from, to, size }} />
          ))
        })}
        <Strip
          className="window"
          wall={openings.window.wall}
          from={openings.window.offset}
          to={openings.window.offset + openings.window.width}
          size={size}
        />
        <Strip
          className="door"
          wall={openings.door.wall}
          from={openings.door.offset}
          to={openings.door.offset + openings.door.width}
          size={size}
        />
      </g>

      <g className="opening-labels" fontSize={0.22 * scale}>
        <OpeningLabel name="Door" opening={openings.door} size={size} gap={0.26 * scale} />
        <OpeningLabel name="Window" opening={openings.window} size={size} gap={0.26 * scale} />
      </g>
      <g className="dimensions" fontSize={0.24 * scale}>
        <text x={width / 2} y={-widthGap * scale}>
          {formatLength(width, units)}
        </text>
        <text transform={`translate(${-0.36 * scale} ${length / 2}) rotate(-90)`}>
          {formatLength(length, units)}
        </text>
      </g>
    </svg>
  )
}
