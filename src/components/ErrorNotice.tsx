import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode }

/** Shows a message in place of the 3D view if it can't load or can't be drawn. */
export class ErrorNotice extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="notice" role="alert">
        <p>
          The 3D view couldn't open. Check your connection and that your browser has WebGL
          turned on, then reload the page.
        </p>
        <a className="button" href="#room">
          Back to room setup
        </a>
      </div>
    )
  }
}
