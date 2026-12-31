// The tour a first-time visitor gets in the planner, and how far they are in it.

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Item } from './furniture'

export type GuideStep = 'add' | 'move' | 'turn' | 'view' | 'next'

export const GUIDE_STEPS: GuideStep[] = ['add', 'move', 'turn', 'view', 'next']

type GuideStore = {
  /** Null once the tour is finished or skipped. */
  step: GuideStep | null
  goTo: (step: GuideStep | null) => void
}

export function stepAfter(step: GuideStep): GuideStep | null {
  return GUIDE_STEPS[GUIDE_STEPS.indexOf(step) + 1] ?? null
}

/** Saved apart from the room, so starting a new room doesn't start the tour again. */
export const useGuide = create<GuideStore>()(
  persist<GuideStore, [], [], Pick<GuideStore, 'step'>>(
    (set) => ({ step: 'add', goTo: (step) => set({ step }) }),
    {
      name: 'dormdraft-guide',
      partialize: ({ step }) => ({ step }),
      merge: (saved, current) => {
        const { step } = (saved ?? {}) as { step?: unknown }
        const known = GUIDE_STEPS.find((option) => option === step)
        return { ...current, step: step === null ? null : (known ?? current.step) }
      },
    },
  ),
)

/** What someone just did with the furniture, as the step of the tour it completes. */
export function stepDone(before: Item[], after: Item[]): GuideStep | null {
  if (after.length > before.length) return 'add'
  if (after.length < before.length) return null
  // Turning a piece against a wall also moves it a little, so look for turns first.
  if (after.some((item, index) => item.turn !== before[index].turn)) return 'turn'
  const moved = after.some(({ x, z }, index) => x !== before[index].x || z !== before[index].z)
  return moved ? 'move' : null
}
