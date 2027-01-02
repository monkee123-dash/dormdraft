import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  MOUSE,
  TOUCH,
  Vector3,
  type OrthographicCamera as FlatCamera,
  type PerspectiveCamera as Camera3D,
} from 'three'
import { spaceAround, type Space } from '../checks'
import type { DoorHole, Hole, RoomSize, Wall } from '../room'
import { fitItem, footprint, type Item } from '../furniture'
import type { Side } from '../roommates'
import { useRoom } from '../store'
import { formatFootprint, formatLength, type Units } from '../units'
import { Furniture } from './Furniture'
import { ABOVE_FURNITURE, Room3D, type View } from './Room3D'

const FIELD_OF_VIEW = 40
/** Space around the room. There is more above and below, where words lie over the picture. */
const FIT_MARGIN = { aside: 1.1, above: 1.25 }

/** How far back the camera has to be for the whole room to fit in the picture. */
function distanceToFit(size: RoomSize, target: Vector3, position: Vector3, aspect: number) {
  const back = position.clone().sub(target).normalize()
  const right = new Vector3(0, 1, 0).cross(back).normalize()
  const up = back.clone().cross(right)
  const upEdge = Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180))
  const sideEdge = upEdge * aspect

  // Each corner of the room needs the camera to be at least this far away.
  const distances = [0, size.width].flatMap((x) =>
    [0, size.height].flatMap((y) =>
      [0, size.length].map((z) => {
        const corner = new Vector3(x, y, z).sub(target)
        const aside = (Math.abs(corner.dot(right)) / sideEdge) * FIT_MARGIN.aside
        const above = (Math.abs(corner.dot(up)) / upEdge) * FIT_MARGIN.above
        return corner.dot(back) + Math.max(aside, above)
      }),
    ),
  )
  return Math.max(...distances)
}

/**
 * Which corner to look from at first. Walls next to the camera are taken away, so
 * this picks the corner that leaves the door and window walls standing if it can.
 */
function startDirection(openings: Hole[]) {
  const has = (wall: Wall) => openings.some((opening) => opening.wall === wall)
  const fromLeft = has('right') && !has('left')
  const fromTop = has('bottom') && !has('top')
  return new Vector3(fromLeft ? -0.55 : 0.55, 0.75, fromTop ? -1 : 1)
}

type CameraProps = {
  size: RoomSize
  active: boolean
  /** True while furniture is dragged, so the same drag doesn't move the camera. */
  held: boolean
}

/** The 3D camera: it circles the middle of the room and never goes under the floor. */
function Orbit({ size, active, held, openings }: CameraProps & { openings: Hole[] }) {
  const aspect = useThree((state) => state.size.width / state.size.height)
  const invalidate = useThree((state) => state.invalidate)
  const [camera, setCamera] = useState<Camera3D | null>(null)
  const [target] = useState(() => new Vector3(size.width / 2, size.height * 0.25, size.length / 2))
  const [start] = useState(() => startDirection(openings).add(target))
  const farthest = 2 * distanceToFit(size, target, start, aspect)

  // When the window changes shape, keep the angle and only move closer or back.
  useLayoutEffect(() => {
    if (!camera) return
    const distance = distanceToFit(size, target, camera.position, aspect)
    camera.position.sub(target).setLength(distance).add(target)
    invalidate()
  }, [camera, target, size, aspect, invalidate])

  return (
    <>
      <PerspectiveCamera
        ref={setCamera}
        makeDefault={active}
        fov={FIELD_OF_VIEW}
        near={0.1}
        far={200}
        position={start}
      />
      {camera && (
        <OrbitControls
          camera={camera}
          enabled={active && !held}
          enableDamping={false}
          target={target}
          minDistance={1}
          maxDistance={farthest}
          maxPolarAngle={Math.PI * 0.47}
        />
      )}
    </>
  )
}

// Space around the plan for its measurements, in metres for a 4.3 m room. A room
// that is split needs more, for the names of the roommates.
const PLAN_MARGIN = { whole: 0.75, split: 1 }

/** How many pixels one metre takes up when the whole plan is in the picture. */
function planZoom(size: RoomSize, isSplit: boolean, canvas: { width: number; height: number }) {
  const around = 2 * PLAN_MARGIN[isSplit ? 'split' : 'whole'] * planScale(size)
  return Math.min(canvas.width / (size.width + around), canvas.height / (size.length + around))
}

/** The top-down camera: straight above, with no perspective, so sizes stay true. */
function Overhead({ size, active, held, isSplit }: CameraProps & { isSplit: boolean }) {
  const canvas = useThree((state) => state.size)
  const [camera, setCamera] = useState<FlatCamera | null>(null)
  const [target] = useState(() => new Vector3(size.width / 2, 0, size.length / 2))
  const [start] = useState(() => new Vector3(0, 20, 0).add(target))
  const zoom = planZoom(size, isSplit, canvas)

  return (
    <>
      <OrthographicCamera
        ref={setCamera}
        makeDefault={active}
        zoom={zoom}
        position={start}
        up={[0, 0, -1]}
      />
      {camera && (
        <OrbitControls
          camera={camera}
          enabled={active && !held}
          enableDamping={false}
          target={target}
          enableRotate={false}
          mouseButtons={{ LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN }}
          touches={{ ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_PAN }}
          minZoom={zoom / 2}
          maxZoom={zoom * 8}
        />
      )}
    </>
  )
}

/** Bigger rooms are drawn smaller, so the gaps around labels grow to match. */
function planScale({ width, length }: RoomSize) {
  return Math.max(width, length) / 4.3
}

type LabelProps = {
  x: number
  z: number
  text: string
  /** A smaller second line. */
  detail?: string
  turn?: number
  className?: string
  color?: string
  /** In pixels. Longer text is cut short. */
  maxWidth?: number
}

/**
 * Text lying on the plan at a point on the floor. The drawing area can't hold text,
 * so this is an ordinary element over it, moved along with the camera. It is made by
 * hand because drei's `Html` gives each label a React root of its own, and removing
 * many of those while React is drawing makes it throw errors.
 */
function Label({ x, z, text, detail, turn = 0, className = '', color = '', maxWidth }: LabelProps) {
  const get = useThree((state) => state.get)
  const label = useRef<HTMLElement | null>(null)

  const place = useCallback(() => {
    if (!label.current) return
    const { camera, size } = get()
    camera.updateMatrixWorld()
    const point = new Vector3(x, 0, z).project(camera)
    const across = ((point.x + 1) / 2) * size.width
    const down = ((1 - point.y) / 2) * size.height
    label.current.style.transform = `translate(${across}px, ${down}px) translate(-50%, -50%) rotate(${turn}deg)`
  }, [get, x, z, turn])

  useLayoutEffect(() => {
    const element = document.createElement('span')
    element.className = `plan-label ${className}`
    element.style.color = color
    if (maxWidth !== undefined) element.style.maxWidth = `${maxWidth}px`
    element.append(text)
    if (detail) {
      const small = document.createElement('small')
      small.append(detail)
      element.append(small)
    }
    get().gl.domElement.parentElement?.append(element)
    label.current = element
    return () => element.remove()
  }, [get, text, detail, className, color, maxWidth])

  useLayoutEffect(place)
  useFrame(place)
  return null
}

type OpeningLabelProps = { name: string; hole: Hole; size: RoomSize; items: Item[] }

/** The name of the door or window, just inside it. Left out where furniture covers it. */
function OpeningLabel({ name, hole, size, items }: OpeningLabelProps) {
  const { wall } = hole
  const along = hole.offset + hole.width / 2
  const gap = 0.24 * planScale(size)
  const { x, z, turn } = {
    top: { x: along, z: gap, turn: 0 },
    bottom: { x: along, z: size.length - gap, turn: 0 },
    left: { x: gap, z: along, turn: -90 },
    right: { x: size.width - gap, z: along, turn: 90 },
  }[wall]
  const isCovered = items.some((item) => {
    const { width, length } = footprint(item)
    const reach = 0.2 * planScale(size) // about half the length of the word
    return Math.abs(item.x - x) < width / 2 + reach && Math.abs(item.z - z) < length / 2 + reach
  })
  if (isCovered) return null
  return <Label {...{ x, z, turn }} text={name} />
}

// Roughly how much room the size takes up under a name, in pixels.
const SIZE_LETTER = 7.5
const TWO_LINES = 44

type ItemLabelProps = { item: Item; units: Units; zoom: number; selected: boolean }

/**
 * The name of a piece, along its longer side, with its size if there is space for it.
 * On a small plan, names much longer than their piece only show while it is selected.
 */
function ItemLabel({ item, units, zoom, selected }: ItemLabelProps) {
  const { width, length } = footprint(item)
  const nameFits = Math.max(width, length) * zoom * 1.3 > item.name.length * SIZE_LETTER
  if (!nameFits && !selected) return null
  const sizeText = formatFootprint(item, units)
  const sizeFits =
    Math.max(width, length) * zoom > sizeText.length * SIZE_LETTER &&
    Math.min(width, length) * zoom > TWO_LINES
  return (
    <Label
      className="plan-item"
      x={item.x}
      z={item.z}
      turn={length > width ? -90 : 0}
      text={item.name}
      detail={sizeFits ? sizeText : undefined}
    />
  )
}

/** A measured line from the selected piece to whatever is next to it. */
function SpaceLine({ space, units }: { space: Space; units: Units }) {
  const { side, from, to, distance } = space
  const x = (from.x + to.x) / 2
  const z = (from.z + to.z) / 2
  const sideways = side === 'left' || side === 'right'
  const [thin, tick] = [0.015, 0.12]
  const strips: [x: number, z: number, along: number, across: number][] = [
    [x, z, distance, thin],
    [from.x, from.z, thin, tick],
    [to.x, to.z, thin, tick],
  ]
  return (
    <>
      {strips.map(([stripX, stripZ, along, across], index) => (
        <mesh
          key={index}
          position={[stripX, ABOVE_FURNITURE + 0.1, stripZ]}
          rotation-x={-Math.PI / 2}
        >
          <planeGeometry args={sideways ? [along, across] : [across, along]} />
          <meshBasicMaterial color="#17303f" />
        </mesh>
      ))}
      <Label className="plan-space" x={x} z={z} text={formatLength(distance, units)} />
    </>
  )
}

/** The names and measurements on the top-down view. */
function PlanLabels({ size, door, window, items, units, sides, selectedId }: LabelsProps) {
  const isSplit = sides.length > 0
  const zoom = useThree((state) => planZoom(size, isSplit, state.size))
  const selected = items.find((item) => item.id === selectedId)
  const { width, length } = size
  const scale = planScale(size)
  const gap = -0.4 * scale
  // Names of roommates side by side go between the wall and the room's width.
  const namesOnTop = isSplit && sides[0].area.bottom === length
  const fitted = items.map((item) => fitItem(item, size))
  return (
    <>
      <Label
        className="plan-size"
        x={width / 2}
        z={namesOnTop ? -0.72 * scale : gap}
        text={formatLength(width, units)}
      />
      {sides.map(({ name, color, area }, index) => (
        <Label
          key={index}
          className="plan-side"
          x={namesOnTop ? (area.left + area.right) / 2 : width - gap}
          z={namesOnTop ? -0.33 * scale : (area.top + area.bottom) / 2}
          turn={namesOnTop ? 0 : 90}
          text={name}
          color={color}
          // No longer than the part of the room it belongs to.
          maxWidth={zoom * (namesOnTop ? area.right - area.left : area.bottom - area.top) * 0.95}
        />
      ))}
      <Label
        className="plan-size"
        x={gap}
        z={length / 2}
        turn={-90}
        text={formatLength(length, units)}
      />
      <OpeningLabel name="Door" hole={door} size={size} items={fitted} />
      <OpeningLabel name="Window" hole={window} size={size} items={fitted} />
      {fitted.map((item) => (
        <ItemLabel key={item.id} {...{ item, units, zoom }} selected={item.id === selectedId} />
      ))}
      {selected &&
        spaceAround(selected, items, size).map((space) => (
          <SpaceLine key={space.side} {...{ space, units }} />
        ))}
    </>
  )
}

type RoomProps = { size: RoomSize; door: DoorHole; window: Hole }

type LabelsProps = RoomProps & {
  items: Item[]
  units: Units
  sides: Side[]
  selectedId: number | null
}

type Props = LabelsProps & {
  view: View
  /** The pieces that warnings are about. */
  problemIds: Set<number>
  doorBlocked: boolean
  /** False when the room is only for looking at, as in a shared link. */
  editable: boolean
  /** Changing this number puts both cameras back where they started. */
  resets: number
}

/** The 3D drawing area. It only redraws when something changes, to save battery. */
export function RoomCanvas(props: Props) {
  const { size, door, window, items, units, sides, selectedId } = props
  const { view, problemIds, doorBlocked, editable, resets } = props
  const select = useRoom((state) => state.select)
  const [dragging, setDragging] = useState(false)
  // The floor fades to white in the distance instead of ending at an edge.
  const reach = Math.hypot(size.width, size.length)
  return (
    <Canvas flat frameloop="demand" dpr={[1, 2]} onPointerMissed={() => select(null)}>
      <color attach="background" args={['#ffffff']} />
      {view === '3D' && <fog attach="fog" args={['#ffffff', reach * 3, reach * 7]} />}
      {/* Both cameras stay, so each view is as you left it when you switch back. */}
      <Orbit
        key={`3D ${resets}`}
        size={size}
        active={view === '3D'}
        held={dragging}
        openings={[door, window]}
      />
      <Overhead
        key={`top-down ${resets}`}
        size={size}
        active={view === 'top-down'}
        held={dragging}
        isSplit={sides.length > 0}
      />
      <Room3D {...{ size, door, window, sides, view, doorBlocked }} />
      <Furniture {...{ items, size, selectedId, problemIds, editable }} onDragging={setDragging} />
      {view === 'top-down' && <PlanLabels {...{ size, door, window, items, units, sides, selectedId }} />}
    </Canvas>
  )
}
