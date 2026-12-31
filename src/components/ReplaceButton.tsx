import { useState, type ReactNode } from 'react'
import { Dialog } from './Dialog'

type Props = {
  className: string
  label: ReactNode
  question: string
  explanation: string
  /** The words on the button that goes ahead. */
  confirm: string
  /** False when nothing would be lost, so there is no need to ask. */
  needsAsking: boolean
  onReplace: () => void
}

/** A button that replaces the saved room, and asks first if there is work to lose. */
export function ReplaceButton(props: Props) {
  const { className, label, question, explanation, confirm, needsAsking, onReplace } = props
  const [isAsking, setIsAsking] = useState(false)
  return (
    <>
      <button
        className={className}
        type="button"
        onClick={() => (needsAsking ? setIsAsking(true) : onReplace())}
      >
        {label}
      </button>
      {isAsking && (
        <Dialog title={question} onClose={() => setIsAsking(false)}>
          <p>{explanation}</p>
          <div className="dialog-actions">
            <button
              className="button button-quiet"
              type="button"
              onClick={() => setIsAsking(false)}
            >
              Cancel
            </button>
            <button
              className="button"
              type="button"
              onClick={() => {
                setIsAsking(false)
                onReplace()
              }}
            >
              {confirm}
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}
