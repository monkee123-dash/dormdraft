import { create } from 'zustand'
import { PRESETS, type Opening, type RoomSize } from './room'
import type { Units } from './units'

type RoomStore = {
  units: Units
  size: RoomSize
  door: Opening
  window: Opening
  setUnits: (units: Units) => void
  setSize: (change: Partial<RoomSize>) => void
  setDoor: (change: Partial<Opening>) => void
  setWindow: (change: Partial<Opening>) => void
}

const double = PRESETS[1].size

/** The room being planned. Every screen reads from here. */
export const useRoom = create<RoomStore>()((set) => ({
  units: 'metres',
  size: double,
  door: { wall: 'bottom', width: 0.9, offset: 0.3 },
  window: { wall: 'top', width: 1.5, offset: 1.4 },
  setUnits: (units) => set({ units }),
  setSize: (change) => set((state) => ({ size: { ...state.size, ...change } })),
  setDoor: (change) => set((state) => ({ door: { ...state.door, ...change } })),
  setWindow: (change) => set((state) => ({ window: { ...state.window, ...change } })),
}))
