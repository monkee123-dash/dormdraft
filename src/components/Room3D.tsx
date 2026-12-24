import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  Color,
  DataTexture,
  LinearMipmapLinearFilter,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  type Camera,
  type Group,
} from 'three'
import {
  doorSwing,
  solidStretches,
  wallLength,
  wallPieces,
  WALLS,
  type DoorHole,
  type Hole,
  type RoomSize,
  type Wall,
  type WallPiece,
} from '../room'
import type { Side } from '../roommates'
import { FOOT } from '../units'

export type View = '3D' | 'top-down'

type Props = { size: RoomSize; door: DoorHole; window: Hole }

/** How strongly a roommate's part of the floor takes on their colour. */
const SIDE_TINT = 0.32

// The scene uses the plan's own numbers: x runs left to right, z runs top to
// bottom, and y is height. The room's top left corner is at 0, 0.

/** Walls stand outside the room, so the floor inside is exactly the size typed in. */
const WALL_THICKNESS = 0.1
const CAP = 0.02
// Pieces of one wall overlap by a millimetre, so no light shows between them.
const OVERLAP = 0.001
// The floor carries on past the room, like the plan on the setup screen.
const FAR = 60

const COLORS = {
  tape: '#1f66b0',
  door: '#f0b429',
  window: '#9fd3ea',
}
export const WARNING = '#b3261e'

/** On the plan, marks are drawn above all furniture so nothing hides them. */
export const ABOVE_FURNITURE = 6

// Each wall has one flat shade, picked so that walls that meet look different.
// Shading them with lights would show the joins between the pieces of a wall.
const WALL_SHADES: Record<Wall, string> = {
  top: '#f6f7f5',
  right: '#eaecea',
  bottom: '#dadddb',
  left: '#e3e6e4',
}

/** Four pixels, repeated: a checkerboard where each pixel is one floor tile. */
function makeTiles(light: number[], dark: number[]) {
  const pixels = [dark, light, light, dark].flatMap((rgb) => [...rgb, 255])
  const texture = new DataTexture(new Uint8Array(pixels), 2, 2)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  // Blend tiles together in the distance so they don't shimmer.
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

const roomTiles = makeTiles([0xdf, 0xe7, 0xe2], [0xcf, 0xda, 0xd3])
// The same tiles, paler, for the floor outside the room.
const outsideTiles = makeTiles([0xf2, 0xf5, 0xf3], [0xec, 0xf0, 0xed])

/** A stretch of floor whose tiles line up with the room's top left corner. */
function Floor(props: { x: number; z: number; width: number; length: number; children: ReactNode }) {
  const { x, z, width, length, children } = props
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(width, length)
    plane.rotateX(-Math.PI / 2).translate(x + width / 2, 0, z + length / 2)
    const { position, uv } = plane.attributes
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, position.getX(i) / (FOOT * 2), position.getZ(i) / (FOOT * 2))
    }
    return plane
  }, [x, z, width, length])
  return <mesh geometry={geometry}>{children}</mesh>
}

type WallBoxProps = WallPiece & {
  wall: Wall
  size: RoomSize
  /** How far out from the room's edge the box starts, and how thick it is. */
  out?: number
  thickness?: number
  children: ReactNode
}

/** A box placed by how far along a wall it is, instead of by x and z. */
function WallBox(props: WallBoxProps) {
  const { wall, size, from, to, bottom, top, children } = props
  const { out = 0, thickness = WALL_THICKNESS } = props
  const along = (from + to) / 2
  const outward = out + thickness / 2
  const [x, z] = {
    top: [along, -outward],
    bottom: [along, size.length + outward],
    left: [-outward, along],
    right: [size.width + outward, along],
  }[wall]
  const runsAcross = wall === 'top' || wall === 'bottom'
  const height = top - bottom
  return (
    <mesh position={[x, (bottom + top) / 2, z]}>
      <boxGeometry
        args={runsAcross ? [to - from, height, thickness] : [thickness, height, to - from]}
      />
      {children}
    </mesh>
  )
}

/** Where a wall starts and ends. The top and bottom walls also fill the corners. */
function wallEnds(wall: Wall, size: RoomSize): [number, number] {
  const corner = wall === 'top' || wall === 'bottom' ? WALL_THICKNESS : 0
  return [-corner, wallLength(wall, size) + corner]
}

/** Tape on the floor where a wall stands, in a different colour at the door and window. */
function Tape({ wall, size, door, window }: WallProps) {
  const [start, end] = wallEnds(wall, size)
  const length = wallLength(wall, size)
  const holes = [door, window].filter((hole) => hole.wall === wall)
  const solid = solidStretches(length, holes)
  if (start < 0) solid.push([start, 0], [length, end])
  const strips = [
    ...solid.map(([from, to]) => ({ from, to, color: COLORS.tape, top: 0.004 })),
    ...holes.map((hole) => ({
      from: hole.offset,
      to: hole.offset + hole.width,
      color: hole === door ? COLORS.door : COLORS.window,
      top: hole === door ? 0.006 : 0.005,
    })),
  ]
  return strips.map(({ from, to, color, top }) => (
    <WallBox key={`${color}${from}`} {...{ wall, size, from, to, top }} bottom={0}>
      <meshBasicMaterial color={color} />
    </WallBox>
  ))
}

function DoorLeaf({ hole, size, ghost }: { hole: DoorHole; size: RoomSize; ghost: boolean }) {
  const { wall, offset, width, bottom, top } = hole
  // The handle is at the free edge, and reaches back towards the hinges.
  const [handleFrom, handleTo] =
    hole.hinge === 'start'
      ? [offset + width - 0.16, offset + width - 0.08]
      : [offset + 0.08, offset + 0.16]
  const material = { transparent: ghost, opacity: ghost ? 0.4 : 1, depthWrite: !ghost }
  return (
    <>
      <WallBox
        {...{ wall, size, bottom, top }}
        from={offset}
        to={offset + width}
        out={0.005}
        thickness={0.05}
      >
        <meshLambertMaterial color={COLORS.door} {...material} />
      </WallBox>
      <WallBox
        {...{ wall, size }}
        from={handleFrom}
        to={handleTo}
        bottom={0.98}
        top={1.01}
        out={-0.02}
        thickness={0.05}
      >
        <meshLambertMaterial color="#17303f" {...material} />
      </WallBox>
    </>
  )
}

/** The quarter circle of floor the door needs to open. Red when something is in it. */
function Swing({ door, size, view, blocked }: {
  door: DoorHole
  size: RoomSize
  view: View
  blocked: boolean
}) {
  const { hinge, shut, open, radius, clockwise } = doorSwing(door, size)
  // Circles are drawn anticlockwise, so start from the edge that comes first.
  const first = clockwise ? open : shut
  const start = Math.atan2(hinge.z - first.z, first.x - hinge.x)
  const color = blocked ? WARNING : COLORS.door
  const line = 0.025
  return (
    <group
      position={[hinge.x, view === 'top-down' ? ABOVE_FURNITURE : 0.002, hinge.z]}
      rotation-x={-Math.PI / 2}
    >
      <mesh>
        <circleGeometry args={[radius, 48, start, Math.PI / 2]} />
        <meshBasicMaterial color={color} transparent opacity={0.25} depthWrite={false} />
      </mesh>
      <mesh>
        <ringGeometry args={[radius - line, radius, 48, 1, start, Math.PI / 2]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  )
}

function Window({ hole, size, ghost }: { hole: Hole; size: RoomSize; ghost: boolean }) {
  const { wall, offset, width, bottom, top } = hole
  const end = offset + width
  const middle = (offset + end) / 2
  const bar = 0.04
  const bars: WallPiece[] = [
    { from: offset, to: end, bottom, top: bottom + bar },
    { from: offset, to: end, bottom: top - bar, top },
    ...[offset, middle - bar / 2, end - bar].map((from) => ({
      from,
      to: from + bar,
      bottom: bottom + bar,
      top: top - bar,
    })),
  ]
  return (
    <>
      <WallBox
        {...{ wall, size, bottom, top }}
        from={offset}
        to={end}
        out={0.045}
        thickness={0.01}
      >
        <meshBasicMaterial
          color={COLORS.window}
          transparent
          opacity={ghost ? 0.3 : 0.75}
          depthWrite={false}
        />
      </WallBox>
      {bars.map((piece, index) => (
        <WallBox key={index} {...piece} {...{ wall, size }} out={0.02} thickness={0.06}>
          <meshLambertMaterial
            color="#ffffff"
            transparent={ghost}
            opacity={ghost ? 0.5 : 1}
            depthWrite={!ghost}
          />
        </WallBox>
      ))}
    </>
  )
}

/** True when the camera is behind this wall, so the wall would block the view. */
function isInTheWay(wall: Wall, size: RoomSize, { position }: Camera) {
  if (wall === 'top') return position.z < 0
  if (wall === 'bottom') return position.z > size.length
  if (wall === 'left') return position.x < 0
  return position.x > size.width
}

type WallProps = Props & { wall: Wall }

/**
 * A wall with its door and window. When it stands between the camera and the
 * room it is taken away, leaving its tape and a see-through door or window.
 * The top-down view is a flat plan, so there only the tape is left.
 */
function StandingWall({ wall, size, door, window, view }: WallProps & { view: View }) {
  const solid = useRef<Group>(null)
  const ghost = useRef<Group>(null)
  // Runs before every frame, so walls come and go while the room is turned.
  useFrame(({ camera }) => {
    const hidden = view === 'top-down' || isInTheWay(wall, size, camera)
    if (solid.current) solid.current.visible = !hidden
    if (ghost.current) ghost.current.visible = hidden
  })

  const [start, end] = wallEnds(wall, size)
  const length = wallLength(wall, size)
  const { height } = size
  const holes = [door, window].filter((hole) => hole.wall === wall)
  const pieces = wallPieces(length, height, holes)
  if (start < 0) {
    pieces.push({ from: start, to: 0, bottom: 0, top: height })
    pieces.push({ from: length, to: end, bottom: 0, top: height })
  }
  const openings = (isGhost: boolean) => (
    <>
      {door.wall === wall && <DoorLeaf hole={door} size={size} ghost={isGhost} />}
      {window.wall === wall && <Window hole={window} size={size} ghost={isGhost} />}
    </>
  )

  return (
    <>
      <group ref={solid}>
        {pieces.map((piece) => (
          <WallBox
            key={`${piece.from} ${piece.bottom}`}
            {...piece}
            {...{ wall, size }}
            from={piece.from - OVERLAP}
            to={piece.to + OVERLAP}
          >
            <meshBasicMaterial color={WALL_SHADES[wall]} />
          </WallBox>
        ))}
        <WallBox {...{ wall, size }} from={start} to={end} bottom={height} top={height + CAP}>
          <meshBasicMaterial color={COLORS.tape} />
        </WallBox>
        {openings(false)}
      </group>
      <group ref={ghost}>
        <Tape {...{ wall, size, door, window }} />
        {view === '3D' && openings(true)}
      </group>
    </>
  )
}

/** The floor of the room, tinted for each roommate, with tape where their parts meet. */
function RoomFloor({ size, sides }: { size: RoomSize; sides: Side[] }) {
  if (sides.length === 0) {
    return (
      <Floor x={0} z={0} width={size.width} length={size.length}>
        <meshBasicMaterial map={roomTiles} />
      </Floor>
    )
  }
  return sides.map(({ color, area }, index) => {
    const { left, right, top, bottom } = area
    const width = right - left
    const length = bottom - top
    const runsAcross = length === size.length
    const line = 0.05
    return (
      <group key={index}>
        <Floor x={left} z={top} width={width} length={length}>
          <meshBasicMaterial
            map={roomTiles}
            color={new Color('#ffffff').lerp(new Color(color), SIDE_TINT)}
          />
        </Floor>
        {index > 0 && (
          <mesh
            position={runsAcross ? [left, 0.0015, size.length / 2] : [size.width / 2, 0.0015, top]}
            rotation-x={-Math.PI / 2}
          >
            <planeGeometry args={runsAcross ? [line, length] : [width, line]} />
            <meshBasicMaterial color={COLORS.tape} />
          </mesh>
        )}
      </group>
    )
  })
}

type RoomProps = Props & { sides: Side[]; view: View; doorBlocked: boolean }

/** The empty room: tiled floor, tape, walls, door and window. */
export function Room3D(props: RoomProps) {
  const { size, door, window, sides, view, doorBlocked } = props
  return (
    <>
      <ambientLight intensity={1.9} />
      <directionalLight position={[3, 5, 6]} intensity={1.5} />
      <directionalLight position={[-6, 5, -2]} intensity={1.1} />

      <RoomFloor {...{ size, sides }} />
      <group position-y={-0.01}>
        <Floor x={-FAR} z={-FAR} width={FAR * 2} length={FAR * 2}>
          <meshBasicMaterial map={outsideTiles} />
        </Floor>
      </group>

      <Swing {...{ door, size, view }} blocked={doorBlocked} />
      {WALLS.map((wall) => (
        <StandingWall key={wall} {...{ wall, size, door, window, view }} />
      ))}
    </>
  )
}
