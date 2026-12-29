import { useLayoutEffect, useState } from 'react'
import { Html, OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import {
  MOUSE,
  TOUCH,
  Vector3,
  type OrthographicCamera as FlatCamera,
  type PerspectiveCamera as Camera3D,
} from 'three'
import type { Hole, RoomSize, Wall } from '../room'
import { formatLength, type Units } from '../units'
import { Room3D, type View } from './Room3D'

const FIELD_OF_VIEW = 40

/** How far back the camera has to be for the whole room to fit in the picture. */
function distanceToFit({ width, length, height }: RoomSize, aspect: number) {
  const radius = (Math.hypot(width, length, height) / 2) * 1.08
  const halfAngle = (FIELD_OF_VIEW / 2) * (Math.PI / 180)
  const narrowest = Math.min(halfAngle, Math.atan(Math.tan(halfAngle) * aspect))
  return radius / Math.sin(narrowest)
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

type CameraProps = { size: RoomSize; active: boolean }

/** The 3D camera: it circles the middle of the room and never goes under the floor. */
function Orbit({ size, active, openings }: CameraProps & { openings: Hole[] }) {
  const aspect = useThree((state) => state.size.width / state.size.height)
  const invalidate = useThree((state) => state.invalidate)
  const [camera, setCamera] = useState<Camera3D | null>(null)
  const [target] = useState(() => new Vector3(size.width / 2, size.height * 0.25, size.length / 2))
  const [start] = useState(() => startDirection(openings).add(target))
  const distance = distanceToFit(size, aspect)

  // When the window changes shape, keep the angle and only move closer or back.
  useLayoutEffect(() => {
    if (!camera) return
    camera.position.sub(target).setLength(distance).add(target)
    invalidate()
  }, [camera, target, distance, invalidate])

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
          enabled={active}
          enableDamping={false}
          target={target}
          minDistance={1}
          maxDistance={distance * 2}
          maxPolarAngle={Math.PI * 0.47}
        />
      )}
    </>
  )
}

// Space around the plan for its measurements, in metres for a 4.3 m room.
const PLAN_MARGIN = 0.75

/** The top-down camera: straight above, with no perspective, so sizes stay true. */
function Overhead({ size, active }: CameraProps) {
  const canvas = useThree((state) => state.size)
  const [camera, setCamera] = useState<FlatCamera | null>(null)
  const [target] = useState(() => new Vector3(size.width / 2, 0, size.length / 2))
  const [start] = useState(() => new Vector3(0, 20, 0).add(target))
  const around = 2 * PLAN_MARGIN * planScale(size)
  // Zoom is how many pixels one metre takes up.
  const zoom = Math.min(
    canvas.width / (size.width + around),
    canvas.height / (size.length + around),
  )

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
          enabled={active}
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

type LabelProps = { x: number; z: number; turn?: number; className?: string; children: string }

/** Text lying on the plan at a point on the floor. */
function Label({ x, z, turn = 0, className = '', children }: LabelProps) {
  return (
    <Html position={[x, 0, z]} center pointerEvents="none" zIndexRange={[0, 0]}>
      <span className={`plan-label ${className}`} style={{ rotate: `${turn}deg` }}>
        {children}
      </span>
    </Html>
  )
}

function OpeningLabel({ name, hole, size }: { name: string; hole: Hole; size: RoomSize }) {
  const { wall } = hole
  const along = hole.offset + hole.width / 2
  const gap = 0.24 * planScale(size)
  if (wall === 'top') return <Label x={along} z={gap}>{name}</Label>
  if (wall === 'bottom') return <Label x={along} z={size.length - gap}>{name}</Label>
  if (wall === 'left') return <Label x={gap} z={along} turn={-90}>{name}</Label>
  return <Label x={size.width - gap} z={along} turn={90}>{name}</Label>
}

/** The names and measurements on the top-down view. */
function PlanLabels({ size, door, window, units }: RoomProps & { units: Units }) {
  const { width, length } = size
  const gap = -0.4 * planScale(size)
  return (
    <>
      <Label className="plan-size" x={width / 2} z={gap}>
        {formatLength(width, units)}
      </Label>
      <Label className="plan-size" x={gap} z={length / 2} turn={-90}>
        {formatLength(length, units)}
      </Label>
      <OpeningLabel name="Door" hole={door} size={size} />
      <OpeningLabel name="Window" hole={window} size={size} />
    </>
  )
}

type RoomProps = { size: RoomSize; door: Hole; window: Hole }

type Props = RoomProps & {
  units: Units
  view: View
  /** Changing this number puts both cameras back where they started. */
  resets: number
}

/** The 3D drawing area. It only redraws when something changes, to save battery. */
export function RoomCanvas({ size, door, window, units, view, resets }: Props) {
  // The floor fades to white in the distance instead of ending at an edge.
  const reach = Math.hypot(size.width, size.length)
  return (
    <Canvas flat frameloop="demand" dpr={[1, 2]}>
      <color attach="background" args={['#ffffff']} />
      {view === '3D' && <fog attach="fog" args={['#ffffff', reach * 3, reach * 7]} />}
      {/* Both cameras stay, so each view is as you left it when you switch back. */}
      <Orbit
        key={`3D ${resets}`}
        size={size}
        active={view === '3D'}
        openings={[door, window]}
      />
      <Overhead key={`top-down ${resets}`} size={size} active={view === 'top-down'} />
      <Room3D {...{ size, door, window, view }} />
      {view === 'top-down' && <PlanLabels {...{ size, door, window, units }} />}
    </Canvas>
  )
}
