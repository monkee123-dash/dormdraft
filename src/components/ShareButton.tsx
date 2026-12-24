import { useEffect, useRef, useState } from 'react'
import { layoutOf } from '../layout'
import { makeShareLink } from '../shareLink'
import { useRoom } from '../store'
import { Dialog } from './Dialog'

/** Opens a window with a link to the room as it is now. */
export function ShareButton() {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button className="button" type="button" onClick={() => setIsOpen(true)}>
        Share
      </button>
      {isOpen && <ShareDialog onClose={() => setIsOpen(false)} />}
    </>
  )
}

function ShareDialog({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLInputElement>(null)
  const [link, setLink] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    // The budget is nobody else's business, so it stays out of the link.
    makeShareLink({ ...layoutOf(useRoom.getState()), budget: null }).then(setLink, () =>
      setMessage("The link couldn't be made. Update your browser and try again."),
    )
  }, [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setMessage('Link copied.')
    } catch {
      // Some browsers don't allow it, so leave the link ready to copy by hand.
      box.current?.select()
      setMessage('Your browser blocked copying. The link is selected, so copy it from the box.')
    }
  }

  return (
    <Dialog title="Share this room" onClose={onClose}>
      <p>
        Anyone with this link can look at the room as it is now, including the names and the
        packing list with its prices, but not your budget. They can't
        change yours. If you change the room later, share a new link.
      </p>
      <input
        className="share-link"
        ref={box}
        type="text"
        readOnly
        aria-label="Link to this room"
        value={link}
        onFocus={(event) => event.target.select()}
      />
      <p className="hint" role="status">
        {message}
      </p>
      <div className="dialog-actions">
        <button className="button button-quiet" type="button" onClick={onClose}>
          Close
        </button>
        <button className="button" type="button" disabled={!link} onClick={copy}>
          Copy link
        </button>
      </div>
    </Dialog>
  )
}
