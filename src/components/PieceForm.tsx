import { useState, type FormEvent } from 'react'
import { KIND_NAMES, KINDS, typicalSize, type ItemSize, type Kind } from '../../shop/kinds'
import { PIECE_LIMITS } from '../furniture'
import { PIECE_NAME_LENGTH } from '../layout'
import type { Range } from '../room'
import type { Lookup } from '../shopLink'
import { useRoom } from '../store'
import { Dialog } from './Dialog'
import { LengthField } from './LengthField'

type Props = { start: Lookup | null; onClose: (wasAdded: boolean) => void }

const SIDES: { key: keyof ItemSize; label: string; range: Range }[] = [
  { key: 'width', label: 'Width', range: PIECE_LIMITS.width },
  { key: 'depth', label: 'Depth', range: PIECE_LIMITS.depth },
  { key: 'height', label: 'Height', range: PIECE_LIMITS.height },
]

function clampSize(size: Partial<ItemSize>) {
  const inRange = SIDES.filter(({ key, range }) => {
    const side = size[key]
    return side !== undefined && side >= range.min && side <= range.max
  })
  return Object.fromEntries(inRange.map(({ key }) => [key, size[key]])) as Partial<ItemSize>
}

/** "width and height", or "width, depth and height". */
function list(words: string[]) {
  return words.length < 2 ? words.join() : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
}

/** Shows what is known about a piece so it can be checked before it goes in the room. */
export function PieceForm({ start, onClose }: Props) {
  const { units, addItem } = useRoom()
  const [name, setName] = useState(start?.name ?? '')
  const [kind, setKind] = useState<Kind>(start?.kind ?? 'desk')
  // Sides from the shop or typed in. The others follow the kind's usual size.
  const [known, setKnown] = useState(() => clampSize(start?.size ?? {}))
  const [color, setColor] = useState(start?.color ?? null)
  const [hasPhoto, setHasPhoto] = useState(Boolean(start?.image))

  const label = KINDS[kind].label.toLowerCase()
  const size = { ...typicalSize(kind, name), ...known }
  const guessed = SIDES.filter(({ key }) => known[key] === undefined).map(({ key }) => key)
  const shade = color ?? KINDS[kind].color

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Adding it now would quietly use another size than the one in the box.
    const mistake = event.currentTarget.querySelector<HTMLInputElement>('[aria-invalid="true"]')
    if (mistake) return mistake.focus()
    addItem({
      kind,
      name: name.trim().slice(0, PIECE_NAME_LENGTH) || KINDS[kind].label,
      ...size,
      color: shade,
      source: 'buy',
      ...(start && { shop: { link: start.link, price: start.price } }),
    })
    onClose(true)
  }

  return (
    <Dialog
      title={start ? 'Check the details' : 'Add your own piece'}
      onClose={() => onClose(false)}
    >
      <form onSubmit={add}>
        {start?.problem && (
          <p className="piece-problem">{start.problem} Copy the size from the page to finish.</p>
        )}
        {start?.image && hasPhoto && (
          <img
            src={start.image}
            alt="The shop's photo"
            referrerPolicy="no-referrer"
            onError={() => setHasPhoto(false)}
          />
        )}
        <label className="piece-field">
          <span className="field-label">Name</span>
          <input
            type="text"
            maxLength={PIECE_NAME_LENGTH}
            value={name}
            placeholder={KINDS[kind].label}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <div className="piece-look">
          <label className="piece-field">
            <span className="field-label">Shape</span>
            <select value={kind} onChange={(event) => setKind(event.target.value as Kind)}>
              {[...KIND_NAMES].sort(byLabel).map((option) => (
                <option key={option} value={option}>
                  {KINDS[option].label}
                </option>
              ))}
            </select>
          </label>
          <label className="piece-field">
            <span className="field-label">Colour</span>
            <input type="color" value={shade} onChange={(event) => setColor(event.target.value)} />
          </label>
        </div>
        {SIDES.map(({ key, label: side, range }) => (
          <LengthField
            key={key}
            label={side}
            value={size[key]}
            range={range}
            units={units}
            keepsMistakes
            onChange={(metres) => setKnown((sides) => ({ ...sides, [key]: metres }))}
          />
        ))}
        {guessed.length > 0 && (
          <p className="piece-guess" role="status">
            {start && !start.problem && `The shop page didn't give the ${list(guessed)}. `}
            The {list(guessed)} shown {guessed.length > 1 ? 'are' : 'is'} a guess
            {kind === 'box' ? '' : ` from a typical ${label}`}.
          </p>
        )}
        <div className="dialog-actions">
          <button className="button button-quiet" type="button" onClick={() => onClose(false)}>
            Cancel
          </button>
          <button className="button" type="submit">
            Add to room
          </button>
        </div>
      </form>
    </Dialog>
  )
}

/** Sorts by name, with "Something else" at the end. */
function byLabel(a: Kind, b: Kind) {
  if (a === 'box' || b === 'box') return a === 'box' ? 1 : -1
  return KINDS[a].label.localeCompare(KINDS[b].label)
}
