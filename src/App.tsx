import { lazy, Suspense, useSyncExternalStore } from 'react'
import { ErrorNotice } from './components/ErrorNotice'
import { MyList } from './components/MyList'
import { RoomSetup } from './components/RoomSetup'
import { SHARE_HASH } from './shareLink'

// The 3D code is large, so it is only downloaded when the planner is opened.
const Planner = lazy(() => import('./components/Planner'))
const SharedRoom = lazy(() => import('./components/SharedRoom'))

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** The screen is part of the address, so the browser's back button works. */
function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const isShared = hash.startsWith(SHARE_HASH)
  if (hash === '#list') return <MyList />
  if (hash !== '#planner' && !isShared) return <RoomSetup />

  return (
    <ErrorNotice>
      <Suspense fallback={<p className="notice">Loading the 3D view</p>}>
        {isShared ? (
          // A different link is a different room, so it starts fresh.
          <SharedRoom key={hash} code={hash.slice(SHARE_HASH.length)} />
        ) : (
          <Planner />
        )}
      </Suspense>
    </ErrorNotice>
  )
}

export default App
