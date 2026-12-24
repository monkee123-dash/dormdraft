import { lazy, Suspense, useSyncExternalStore } from 'react'
import { ErrorNotice } from './components/ErrorNotice'
import { RoomSetup } from './components/RoomSetup'

// The 3D code is large, so it is only downloaded when the planner is opened.
const Planner = lazy(() => import('./components/Planner'))

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** The screen is part of the address, so the browser's back button works. */
function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  if (hash !== '#planner') return <RoomSetup />

  return (
    <ErrorNotice>
      <Suspense fallback={<p className="notice">Loading the 3D view</p>}>
        <Planner />
      </Suspense>
    </ErrorNotice>
  )
}

export default App
