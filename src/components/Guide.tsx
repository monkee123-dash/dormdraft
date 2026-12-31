import { useEffect } from 'react'
import { GUIDE_STEPS, stepAfter, stepDone, useGuide, type GuideStep } from '../guide'
import { useRoom } from '../store'
import type { View } from './Room3D'

const WORDS: Record<GuideStep, { title: string; text: string }> = {
  add: {
    title: 'Add a piece of furniture',
    text: 'Pick one under "Add furniture". It goes to a free spot by a wall, at its real size.',
  },
  move: {
    title: 'Drag it where you want it',
    text: 'It snaps to walls. If it turns red, it overlaps something or blocks the door.',
  },
  turn: {
    title: 'Turn it around',
    text: 'Select a piece, then press Rotate under the room.',
  },
  view: {
    title: 'Look from above',
    text: 'Switch to "Top-down" for a plan with sizes and the space around each piece.',
  },
  next: {
    title: "You're ready to plan",
    text:
      'Add roommates in "Edit room", see what to pack and buy in "Packing list", ' +
      'and send the room to someone with "Share".',
  },
}

/** One step of the tour. It moves on by itself when the visitor does what it says. */
export function Guide({ step, view }: { step: GuideStep; view: View }) {
  const goTo = useGuide((state) => state.goTo)
  const isEmpty = useRoom((state) => state.items.length === 0)
  const next = stepAfter(step)

  useEffect(() => {
    const finish = () => goTo(stepAfter(step))
    const unsubscribe = useRoom.subscribe((after, before) => {
      if (stepDone(before.items, after.items) !== step) return
      // A drag moves a piece many times. The step is done when it is let go.
      if (step === 'move') window.addEventListener('pointerup', finish, { once: true })
      else finish()
    })
    return () => {
      unsubscribe()
      window.removeEventListener('pointerup', finish)
    }
  }, [step, goTo])

  useEffect(() => {
    if (step === 'view' && view === 'top-down') goTo(stepAfter(step))
  }, [step, view, goTo])

  const { title, text } = WORDS[step]
  return (
    <section className="guide" aria-label="Quick tour">
      <div aria-live="polite">
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <div className="guide-actions">
        <span>
          {GUIDE_STEPS.indexOf(step) + 1} of {GUIDE_STEPS.length}
        </span>
        {next && (
          <button type="button" onClick={() => goTo(null)}>
            Skip tour
          </button>
        )}
        {/* The steps after the first need a piece to try them on. */}
        {!(step === 'add' && isEmpty) && (
          <button className="guide-next" type="button" onClick={() => goTo(next)}>
            {next ? 'Next' : 'Done'}
          </button>
        )}
      </div>
    </section>
  )
}
