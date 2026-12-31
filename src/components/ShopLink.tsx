import { useId, useState, type FormEvent } from 'react'
import { findLink, lookUp, type Lookup } from '../shopLink'
import { PieceForm } from './PieceForm'

/** Paste a link to furniture in a shop, check what was found, and add it. */
export function ShopLink({ onAdded }: { onAdded: () => void }) {
  const id = useId()
  const [text, setText] = useState('')
  const [isLooking, setIsLooking] = useState(false)
  const [error, setError] = useState('')
  // What the form starts from: a shop's product, or 'blank' to type everything.
  const [found, setFound] = useState<Lookup | 'blank' | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const link = findLink(text)
    if (!link) return setError('Paste the full link to one product.')
    setError('')
    setIsLooking(true)
    setFound(await lookUp(link))
    setIsLooking(false)
  }

  return (
    <div className="shop-link">
      <form onSubmit={submit}>
        <label className="field-label" htmlFor={id}>
          Paste a shop link
        </label>
        <div className="shop-link-row">
          <input
            id={id}
            type="text"
            inputMode="url"
            autoComplete="off"
            placeholder="https://"
            value={text}
            aria-describedby={`${id}-hint`}
            aria-invalid={error !== ''}
            onChange={(event) => setText(event.target.value)}
          />
          <button className="button" type="submit" disabled={isLooking || text.trim() === ''}>
            {isLooking ? 'Reading' : 'Get it'}
          </button>
        </div>
        <p className={error ? 'hint hint-error' : 'hint'} id={`${id}-hint`} aria-live="polite">
          {error || (isLooking ? 'Reading the shop page.' : 'It becomes a 3D piece at its real size.')}
        </p>
      </form>
      <button className="text-button" type="button" onClick={() => setFound('blank')}>
        No link? Type the size
      </button>
      {found && (
        <PieceForm
          start={found === 'blank' ? null : found}
          onClose={(wasAdded) => {
            setFound(null)
            if (!wasAdded) return
            setText('')
            onAdded()
          }}
        />
      )}
    </div>
  )
}
