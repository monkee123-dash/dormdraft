import { useLayoutEffect, useState } from 'react'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Vector3, type PerspectiveCamera as Camera3D } from 'three'
import type { Hole, RoomSize } from '../room'
import { Room3D } from './Room3D'

const FIELD_OF_VIEW = 40

/** How far back the camera has to be for the whole room to fit in the picture. */
function distanceToFit({ width, length, height }: RoomSize, aspect: number) {
  const radius = (Math.hypot(width, length, height) / 2) * 1.08
  const halfAngle = (FIELD_OF_VIEW / 2) * (Math.PI / 180)
  const narrowest = Math.min(halfAngle, Math.atan(Math.tan(halfAngle) * aspect))
  return radius / Math.sin(narrowest)
}

/** The 3D camera: it circles the middle of the room and never goes under the floor. */
function Orbit({ size }: { size: RoomSize }) {
  const aspect = useThree((state) => state.size.width / state.size.height)
  const invalidate = useThree((state) => state.invalidate)
  const [camera, setCamera] = useState<Camera3D | null>(null)
  const [target] = useState(() => new Vector3(size.width / 2, size.height * 0.25, size.length / 2))
  const [start] = useState(() => new Vector3(0.55, 0.75, 1).add(target))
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
        makeDefault
        fov={FIELD_OF_VIEW}
        near={0.1}
        far={200}
        position={start}
      />
      {camera && (
        <OrbitControls
          camera={camera}
          target={target}
          minDistance={1}
          maxDistance={distance * 2}
          maxPolarAngle={Math.PI * 0.47}
        />
      )}
    </>
  )
}

type Props = { size: RoomSize; door: Hole; window: Hole }

/** The 3D drawing area. It only redraws when something changes, to save battery. */
export function RoomCanvas({ size, door, window }: Props) {
  // The floor fades to white in the distance instead of ending at an edge.
  const reach = Math.hypot(size.width, size.length)
  return (
    <Canvas flat frameloop="demand" dpr={[1, 2]}>
      <color attach="background" args={['#ffffff']} />
      <fog attach="fog" args={['#ffffff', reach * 3, reach * 7]} />
      <Orbit size={size} />
      <Room3D size={size} door={door} window={window} />
    </Canvas>
  )
}
