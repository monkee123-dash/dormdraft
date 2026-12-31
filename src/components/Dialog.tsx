import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type Props = { title: string; children: ReactNode; onClose: () => void }

/**
 * A window over the page. Take it off the page to close it. Escape calls `onClose`.
 * It goes straight into the page's body: inside something hidden, such as the closed
 * link form on a phone, it would be unseen and still stop every other button.
 */
export function Dialog({ title, children, onClose }: Props) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  return createPortal(
    <dialog
      className="dialog"
      ref={dialog}
      aria-labelledby={id}
      onClose={onClose}
      // R and Delete act on furniture in the room, so keys stay in here.
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className="dialog-body">
        <h2 id={id}>{title}</h2>
        {children}
      </div>
    </dialog>,
    document.body,
  )
}
