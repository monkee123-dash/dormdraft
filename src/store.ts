import { create } from 'zustand'
import { placeNew, rotateItem, snapItem, type Item, type Piece } from './furniture'
import { fitOpening, PRESETS, type Door, type Opening, type RoomSize } from './room'
import type { Units } from './units'

type RoomStore = {
  units: Units
  size: RoomSize
  door: Door
  window: Opening
  items: Item[]
  selectedId: number | null
  setUnits: (units: Units) => void
  setSize: (change: Partial<RoomSize>) => void
  setDoor: (change: Partial<Door>) => void
  setWindow: (change: Partial<Opening>) => void
  /** Puts a new piece in a free spot and selects it. */
  addItem: (piece: Piece) => void
  /** Moves a piece, snapping it to walls it is close to. */
  moveItem: (id: number, x: number, z: number) => void
  rotateItem: (id: number) => void
  removeItem: (id: number) => void
  select: (id: number | null) => void
}

/** Changes one item in a list and leaves the others as they are. */
function changeItem(items: Item[], id: number, change: (item: Item) => Item) {
  return items.map((item) => (item.id === id ? change(item) : item))
}

const double = PRESETS[1].size

/** The room being planned. Every screen reads from here. */
export const useRoom = create<RoomStore>()((set) => ({
  units: 'metres',
  size: double,
  door: { wall: 'bottom', width: 0.9, offset: 0.3, hinge: 'start' },
  window: { wall: 'top', width: 1.5, offset: 1.4 },
  items: [],
  selectedId: null,
  setUnits: (units) => set({ units }),
  setSize: (change) => set((state) => ({ size: { ...state.size, ...change } })),
  setDoor: (change) => set((state) => ({ door: { ...state.door, ...change } })),
  setWindow: (change) => set((state) => ({ window: { ...state.window, ...change } })),
  addItem: (piece) =>
    set(({ items, door, size }) => {
      const id = Math.max(0, ...items.map((item) => item.id)) + 1
      const item = { ...placeNew(piece, items, fitOpening(door, size), size), id }
      return { items: [...items, item], selectedId: id }
    }),
  moveItem: (id, x, z) =>
    set(({ items, size }) => ({
      items: changeItem(items, id, (item) => snapItem({ ...item, x, z }, size)),
    })),
  rotateItem: (id) =>
    set(({ items, size }) => ({
      items: changeItem(items, id, (item) => rotateItem(item, size)),
    })),
  removeItem: (id) =>
    set(({ items, selectedId }) => ({
      items: items.filter((item) => item.id !== id),
      selectedId: selectedId === id ? null : selectedId,
    })),
  select: (id) => set({ selectedId: id }),
}))
