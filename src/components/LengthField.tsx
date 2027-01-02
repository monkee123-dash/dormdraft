import { useId, useState, type FocusEvent } from 'react'
import { clamp, type Range } from '../room'
import {
  formatLength,
  fromFeetAndInches,
  metresText,
  parseNumber,
  toFeetAndInches,
  type Units,
} from '../units'

type Props = {
  label: string
  value: number // metres
  range: Range // metres
  units: Units
  /** Leaves a length that is out of range in its box, for forms that check before they send. */
  keepsMistakes?: boolean
  onChange: (metres: number) => void
}

// Limits are shown rounded, so accept a value within a centimetre or so of them.
const TOLERANCE = 0.013

/** What the boxes hold: [metres] or [feet, inches]. */
function boxesFor(metres: number, units: Units) {
  if (units === 'metres') return [metresText(metres)]
  const { feet, inches } = toFeetAndInches(metres)
  return [String(feet), String(inches)]
}

/** The typed length in metres, or null if it isn't a number or is out of range. */
function readBoxes(boxes: string[], range: Range) {
  const [first, inches] = boxes
  const main = parseNumber(first)
  if (main === null) return null

  let metres = main
  if (inches !== undefined) {
    const parsedInches = inches.trim() === '' ? 0 : parseNumber(inches)
    if (parsedInches === null) return null
    metres = fromFeetAndInches(main, parsedInches)
  }
  if (metres < range.min - TOLERANCE || metres > range.max + TOLERANCE) return null
  return clamp(metres, range.min, range.max)
}

/** A length input: one box in metres, or a feet box and an inches box. */
export function LengthField({ label, value, range, units, keepsMistakes, onChange }: Props) {
  const id = useId()
  // While someone is typing, the boxes show their text exactly as typed.
  const [draft, setDraft] = useState<string[] | null>(null)
  const [wasRejected, setWasRejected] = useState(false)

  const boxes = draft ?? boxesFor(value, units)
  const isInvalid = draft !== null && readBoxes(draft, range) === null
  const limits = `${formatLength(range.min, units)} to ${formatLength(range.max, units)}`

  function type(index: number, text: string) {
    const next = boxes.map((box, i) => (i === index ? text : box))
    setDraft(next)
    setWasRejected(false)
    const metres = readBoxes(next, range)
    if (metres !== null) onChange(metres)
  }

  function finish(event: FocusEvent<HTMLDivElement>) {
    // Moving from the feet box to the inches box isn't finishing.
    if (event.currentTarget.contains(event.relatedTarget)) return
    if (isInvalid && keepsMistakes) return
    setWasRejected(isInvalid)
    setDraft(null)
  }

  let hint = limits
  if (isInvalid) hint = `Enter ${limits}`
  else if (wasRejected) hint = `Must be ${limits}. Kept ${formatLength(value, units)}.`

  return (
    <div
      className="length-field"
      role="group"
      aria-labelledby={`${id}-label`}
      onBlur={finish}
    >
      <span className="field-label" id={`${id}-label`}>
        {label}
      </span>
      <div className="length-boxes">
        {boxes.map((box, index) => {
          const unit = units === 'metres' ? 'm' : index === 0 ? 'ft' : 'in'
          const unitName = units === 'metres' ? 'metres' : index === 0 ? 'feet' : 'inches'
          return (
            <label className="length-box" key={unit}>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                aria-label={`${label} in ${unitName}`}
                aria-describedby={`${id}-hint`}
                aria-invalid={isInvalid}
                value={box}
                onChange={(event) => type(index, event.target.value)}
              />
              <span aria-hidden="true">{unit}</span>
            </label>
          )
        })}
      </div>
      <span
        className={isInvalid || wasRejected ? 'hint hint-error' : 'hint'}
        id={`${id}-hint`}
        aria-live="polite"
      >
        {hint}
      </span>
    </div>
  )
}
