import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { placeNew, rotateItem, snapItem, type Item, type Piece } from './furniture'
import { layoutOf, readLayout, START, type Layout } from './layout'
import { changeCount, type Split } from './roommates'
import type { Currency } from './money'
import { fitOpening, type Door, type Opening, type RoomSize } from './room'
import type { Units } from './units'

/** The parts of an item that are filled in on the packing list. */
export type Listing = Partial<Pick<Item, 'source' | 'price' | 'done'>>

type RoomStore = Layout & {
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
  setShared: (id: number, shared: boolean) => void
  /** Changes what the packing list says about a piece. */
  setListing: (id: number, change: Listing) => void
  setCurrency: (currency: Currency) => void
  setBudget: (budget: number | null) => void
  setRoommateCount: (count: number) => void
  renameRoommate: (index: number, name: string) => void
  setSplit: (split: Split) => void
  /** Replaces the whole room. */
  setLayout: (layout: Layout) => void
}

/** Changes one item in a list and leaves the others as they are. */
function changeItem(items: Item[], id: number, change: (item: Item) => Item) {
  return items.map((item) => (item.id === id ? change(item) : item))
}

/**
 * The room being planned. Every screen reads from here. `persist` saves it in this
 * browser (localStorage) after each change and reads it back when the page opens.
 */
export const useRoom = create<RoomStore>()(
  persist<RoomStore, [], [], Layout>(
    (set) => ({
      ...START,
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
      setShared: (id, shared) =>
        set(({ items }) => ({ items: changeItem(items, id, (item) => ({ ...item, shared })) })),
      setListing: (id, change) =>
        set(({ items }) => ({ items: changeItem(items, id, (item) => ({ ...item, ...change })) })),
      setCurrency: (currency) => set({ currency }),
      setBudget: (budget) => set({ budget }),
      setRoommateCount: (count) =>
        set(({ roommates }) => ({ roommates: changeCount(roommates, count) })),
      renameRoommate: (index, name) =>
        set(({ roommates }) => ({ roommates: roommates.with(index, name) })),
      setSplit: (split) => set({ split }),
      setLayout: (layout) => set({ ...layout, selectedId: null }),
    }),
    {
      name: 'dormdraft-room',
      // Only the room is saved, not which piece is selected.
      partialize: layoutOf,
      merge: (saved, current) => ({ ...current, ...readLayout(saved) }),
    },
  ),
)
