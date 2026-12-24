import type { Problem } from '../checks'

// More than this would cover the room on a phone.
const MOST_SHOWN = 3

/** What is wrong with the layout, in words. Also read out by screen readers. */
export function Warnings({ problems }: { problems: Problem[] }) {
  // Two beds on one desk give the same words twice, so those share a line.
  const counts = new Map<string, number>()
  for (const { text } of problems) counts.set(text, (counts.get(text) ?? 0) + 1)
  const lines = [...counts].map(([text, count]) => (count > 1 ? `${text} (${count} times)` : text))
  const hidden = lines.length - MOST_SHOWN
  return (
    <div role="status">
      {lines.length > 0 && (
        <ul className="warnings">
          {lines.slice(0, MOST_SHOWN).map((line) => (
            <li key={line}>{line}</li>
          ))}
          {hidden > 0 && <li>and {hidden} more</li>}
        </ul>
      )}
    </div>
  )
}
