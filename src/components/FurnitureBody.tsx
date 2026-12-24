import { Edges } from '@react-three/drei'
import type { Piece } from '../furniture'

/**
 * What a piece looks like: for now, a plain block. It stands on the floor in the
 * middle of its own space, with its width along x and its back towards -z.
 */
export function FurnitureBody({ item }: { item: Piece }) {
  const { width, depth, height, color } = item
  return (
    <mesh position-y={height / 2}>
      <boxGeometry args={[width, height, depth]} />
      <meshLambertMaterial color={color} />
      {/* A touch bigger than the block, so the lines aren't half buried in it. */}
      <Edges scale={1.003} lineWidth={1} color="#17303f" />
    </mesh>
  )
}
