import { useEffect, useRef, useState } from 'react'
import { Edges, useCursor } from '@react-three/drei'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import { fitItem, footprint, type Item } from '../furniture'
import type { RoomSize } from '../room'
import { useRoom } from '../store'
import { FurnitureBody } from './FurnitureBody'
import { WARNING } from './Room3D'

/** How many pixels the pointer has to travel before a press counts as a drag. */
const DRAG_START = 5
const TAPE = '#1f66b0'
const TAPE_WIDTH = 0.05

/** Tape on the floor around the selected piece. It lies just under the walls' own tape. */
function Outline({ width, length }: { width: number; length: number }) {
  const across = width + TAPE_WIDTH * 2
  const sides: [x: number, z: number, width: number, length: number][] = [
    [0, -(length + TAPE_WIDTH) / 2, across, TAPE_WIDTH],
    [0, (length + TAPE_WIDTH) / 2, across, TAPE_WIDTH],
    [-(width + TAPE_WIDTH) / 2, 0, TAPE_WIDTH, length],
    [(width + TAPE_WIDTH) / 2, 0, TAPE_WIDTH, length],
  ]
  return sides.map(([x, z, sideWidth, sideLength], index) => (
    <mesh key={index} position={[x, 0.003, z]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[sideWidth, sideLength]} />
      <meshBasicMaterial color={TAPE} />
    </mesh>
  ))
}

type PieceProps = {
  item: Item
  selected: boolean
  /** True when a warning is about this piece, which turns it red. */
  hasProblem: boolean
  editable: boolean
  onGrab: (item: Item, event: ThreeEvent<PointerEvent>) => void
}

function PieceInRoom({ item, selected, hasProblem, editable, onGrab }: PieceProps) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered && editable, 'grab')
  const { width, length } = footprint(item)
  return (
    <group position={[item.x, 0, item.z]}>
      <group rotation-y={(-item.turn * Math.PI) / 2}>
        <FurnitureBody item={item} />
        {/* An unseen box the size of the piece. It is what the pointer grabs, so
            any shape is easy to pick up, even by a gap between its legs. */}
        <mesh
          position-y={item.height / 2}
          onPointerDown={(event) => onGrab(item, event)}
          onPointerOver={(event) => {
            event.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
        >
          <boxGeometry args={[item.width, item.height, item.depth]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
          {selected && <Edges scale={1.004} lineWidth={3} color={TAPE} />}
        </mesh>
        {hasProblem && (
          // A touch bigger than the piece, so the red covers its sides cleanly.
          <mesh position-y={item.height / 2} scale={1.006}>
            <boxGeometry args={[item.width, item.height, item.depth]} />
            <meshBasicMaterial color={WARNING} transparent opacity={0.4} depthWrite={false} />
            {!selected && <Edges lineWidth={2.5} color={WARNING} />}
          </mesh>
        )}
      </group>
      {selected && <Outline width={width} length={length} />}
    </group>
  )
}

type Props = {
  items: Item[]
  size: RoomSize
  selectedId: number | null
  /** The pieces that warnings are about. */
  problemIds: Set<number>
  /** False when the furniture can only be looked at. */
  editable: boolean
  /** Told when a drag starts and ends, so the camera can hold still. */
  onDragging: (dragging: boolean) => void
}

/** All the furniture. Press on a piece to select it, and keep pressing to drag it. */
export function Furniture(props: Props) {
  const { items, size, selectedId, problemIds, editable, onDragging } = props
  const { select, moveItem } = useRoom()
  const get = useThree((state) => state.get)
  const stopDrag = useRef<(() => void) | null>(null)

  // Leaving the planner in the middle of a drag ends it.
  useEffect(() => () => stopDrag.current?.(), [])

  function grab(item: Item, event: ThreeEvent<PointerEvent>) {
    // The press then goes to the camera, as if there was only floor.
    if (!editable) return
    // Only the nearest piece under the pointer is picked up.
    event.stopPropagation()
    if (event.button !== 0 || stopDrag.current) return
    select(item.id)

    const { camera, gl } = get()
    // The piece slides along a level plane through the point that was grabbed, so
    // that point stays under the pointer. The plane is kept well below the camera,
    // because a plane at eye level is seen edge-on and would make it jump.
    const plane = new Plane(new Vector3(0, 1, 0), -Math.min(event.point.y, camera.position.y / 2))
    const raycaster = new Raycaster()
    const pointOnPlane = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
      const box = gl.domElement.getBoundingClientRect()
      const x = ((clientX - box.left) / box.width) * 2 - 1
      const y = 1 - ((clientY - box.top) / box.height) * 2
      raycaster.setFromCamera(new Vector2(x, y), camera)
      return raycaster.ray.intersectPlane(plane, new Vector3())
    }

    const start = pointOnPlane(event.nativeEvent)
    if (!start) return
    const { pointerId, clientX, clientY } = event.nativeEvent
    let hasMoved = false

    // Listening on the window keeps the drag going when the pointer leaves the piece.
    const move = (moved: PointerEvent) => {
      if (moved.pointerId !== pointerId) return
      // Hands shake a little. Without this, a click could push a piece into its neighbour.
      hasMoved ||= Math.hypot(moved.clientX - clientX, moved.clientY - clientY) >= DRAG_START
      if (!hasMoved) return
      const point = pointOnPlane(moved)
      if (point) moveItem(item.id, item.x + point.x - start.x, item.z + point.z - start.z)
    }
    const stop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      stopDrag.current = null
      onDragging(false)
    }
    const end = (ended: PointerEvent) => {
      if (ended.pointerId === pointerId) stop()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    stopDrag.current = stop
    onDragging(true)
  }

  return items.map((item) => (
    <PieceInRoom
      key={item.id}
      item={fitItem(item, size)}
      selected={item.id === selectedId}
      hasProblem={problemIds.has(item.id)}
      editable={editable}
      onGrab={grab}
    />
  ))
}
