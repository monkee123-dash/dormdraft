import { useEffect, useId, useRef, type ReactNode } from 'react'

type Props = { title: string; children: ReactNode; onClose: () => void }

/** A window over the page. Take it off the page to close it. Escape calls `onClose`. */
export function Dialog({ title, children, onClose }: Props) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  return (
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
    </dialog>
  )
}
