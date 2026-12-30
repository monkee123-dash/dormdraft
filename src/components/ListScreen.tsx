import type { ReactNode } from 'react'
import type { Layout } from '../layout'
import { formatTotal } from '../money'
import { makeList } from '../packingList'
import type { Listing } from '../store'
import { CostSummary } from './CostSummary'
import { ListRow } from './ListRow'

type Props = {
  layout: Layout
  /** Shown next to the app's name. */
  note?: ReactNode
  /** The buttons at the top. */
  actions: ReactNode
  /** Left out when the list is only for looking at. */
  onChange?: (id: number, change: Listing) => void
}

/** Everything in the room as a list to pack and shop from. */
export function ListScreen({ layout, note, actions, onChange }: Props) {
  const { units, currency, items, roommates } = layout
  const list = makeList(layout)

  return (
    <div className="list-screen">
      <header className="planner-bar">
        <h1>DormDraft</h1>
        {note && <p className="planner-note">{note}</p>}
        {actions}
      </header>
      <main className="list-body">
        <div className="list-main">
          <h2>Packing list</h2>
          {items.length === 0 ? (
            <p>
              There is no furniture in this room yet.
              {onChange && ' Add some in the 3D view and it shows up here.'}
            </p>
          ) : (
            <p className="hint" role="status">
              {list.toDo === 0
                ? 'Nothing to pack or buy.'
                : `${list.done} of ${list.toDo} packed or bought.`}
              {onChange && ' Check with your college what the room comes with.'}
            </p>
          )}
          {list.groups.map(({ side, items: own, total }, index) => (
            <section className="list-group" key={index}>
              {roommates.length > 1 && (
                <h3>
                  {side && <i className="dot" style={{ background: side.color }} />}
                  <span>{side ? side.name : 'Shared'}</span>
                  {total.length > 0 && <small>{formatTotal(total)}</small>}
                </h3>
              )}
              <ul>
                {own.map((item) => (
                  <ListRow
                    key={item.id}
                    {...{ item, units, currency }}
                    onChange={onChange && ((change) => onChange(item.id, change))}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
        {items.length > 0 && <CostSummary {...{ layout, list }} editable={Boolean(onChange)} />}
      </main>
    </div>
  )
}
