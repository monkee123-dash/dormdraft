import { useMemo } from 'react'
import { Edges } from '@react-three/drei'
import { Color, DoubleSide } from 'three'
import type { Piece } from '../furniture'
import { furnitureParts, type Part, type Tone } from '../furnitureParts'

const WHITE = new Color('#ffffff')
const INK = new Color('#17303f')

function shades(color: string): Record<Tone, string> {
  const main = new Color(color)
  const mix = (other: Color, amount: number) => `#${main.clone().lerp(other, amount).getHexString()}`
  return {
    main: color,
    light: mix(WHITE, 0.22),
    dark: mix(INK, 0.4),
    cloth: '#f4f2ec',
    metal: '#8d979d',
  }
}

function Shape({ part, color }: { part: Part; color: string }) {
  const { shape, x, y, z, width, height, depth } = part
  // Every shape is one unit big and stretched, so round ones can be ovals too.
  return (
    <mesh
      position={[x + width / 2, y + height / 2, z + depth / 2]}
      scale={[width, height, depth]}
    >
      {shape === 'box' && <boxGeometry />}
      {shape === 'cylinder' && <cylinderGeometry args={[0.5, 0.5, 1, 32]} />}
      {shape === 'lampshade' && <cylinderGeometry args={[0.32, 0.5, 1, 32, 1, true]} />}
      <meshLambertMaterial color={color} side={DoubleSide} />
      <Edges lineWidth={1} color="#17303f" transparent opacity={0.45} />
    </mesh>
  )
}

/**
 * What a piece looks like, built to its own size. It stands on the floor in the
 * middle of its own space, with its width along x and its back towards -z.
 */
export function FurnitureBody({ item }: { item: Piece }) {
  const { kind, name, width, depth, height, color } = item
  // Dragging only changes where a piece is, so its parts are worked out once.
  const parts = useMemo(
    () => furnitureParts({ kind, name, width, depth, height, color }),
    [kind, name, width, depth, height, color],
  )
  const tones = useMemo(() => shades(color), [color])
  return (
    <group position={[-width / 2, 0, -depth / 2]}>
      {parts.map((part, index) => (
        <Shape key={index} part={part} color={tones[part.tone]} />
      ))}
    </group>
  )
}
