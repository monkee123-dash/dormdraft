import { useId, type ReactNode } from 'react'
import { fitOpening, wallLength, WALLS, type Opening, type Range, type RoomSize } from '../room'
import { formatLength, type Units } from '../units'
import { Choice } from './Choice'
import { LengthField } from './LengthField'

type Props = {
  title: string
  opening: Opening
  widthRange: Range
  size: RoomSize
  units: Units
  onChange: (change: Partial<Opening>) => void
  /** Controls that only one kind of opening has. */
  children?: ReactNode
}

/** The controls for the door or the window: which wall, how wide, how far along. */
export function OpeningFields(props: Props) {
  const { title, opening, widthRange, size, units, onChange, children } = props
  const sliderId = useId()
  const available = wallLength(opening.wall, size)
  const fitted = fitOpening(opening, size)
  const corner = opening.wall === 'top' || opening.wall === 'bottom' ? 'left' : 'top'
  const furthest = available - fitted.width

  return (
    <section className="group">
      <h2>{title}</h2>
      <Choice
        label={`${title} wall`}
        options={WALLS}
        value={opening.wall}
        onChange={(wall) => onChange({ wall })}
      />
      <LengthField
        label={`${title} width`}
        value={fitted.width}
        range={{ min: widthRange.min, max: Math.min(widthRange.max, available) }}
        units={units}
        onChange={(width) => onChange({ width })}
      />
      <div className="slider">
        <label className="field-label" htmlFor={sliderId}>
          Distance from {corner} corner
        </label>
        <output htmlFor={sliderId}>{formatLength(fitted.offset, units)}</output>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={furthest}
          step="any"
          disabled={furthest === 0}
          value={fitted.offset}
          aria-valuetext={formatLength(fitted.offset, units)}
          onChange={(event) => onChange({ offset: Number(event.target.value) })}
        />
      </div>
      {children}
    </section>
  )
}
