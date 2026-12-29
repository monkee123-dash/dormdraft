import { useId } from 'react'

type Props<T extends string> = {
  label: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
}

/** A row of joined buttons where exactly one is picked. Radio buttons underneath. */
export function Choice<T extends string>({ label, options, value, onChange }: Props<T>) {
  const name = useId()
  return (
    <fieldset className="choice">
      <legend className="field-label">{label}</legend>
      <div className="choice-options">
        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={name}
              checked={option === value}
              onChange={() => onChange(option)}
            />
            <span>{option[0].toUpperCase() + option.slice(1)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
