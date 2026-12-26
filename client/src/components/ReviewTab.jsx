import { useState } from 'react'
import { printed, reviewed } from '../utils/gujarati.js'

export default function ReviewTab({ state, onUpdateGuests, onPreview, onGoGenerate }) {
  const [query, setQuery] = useState('')
  const [onlyPending, setOnlyPending] = useState(false)

  const pendingCount = state.guests.filter(g => !reviewed(g)).length
  const q = query.toLowerCase().trim()

  const filtered = state.guests
    .map((g, i) => ({ g, i }))
    .filter(({ g }) => {
      if (onlyPending && reviewed(g)) return false
      return [g.name, printed(g), g.phone].join(' ').toLowerCase().includes(q)
    })

  function updateGuest(index, patch) {
    const next = state.guests.map((g, i) => (i === index ? { ...g, ...patch } : g))
    onUpdateGuests(next, false)
  }

  return (
    <div>
      <div className="bar">
        <h2>Review Gujarati names</h2>
        <div className="actions">
          <button type="button" className="btn primary" onClick={onGoGenerate}>
            Generate invitations
          </button>
        </div>
      </div>
      <p>
        Check the suggested spelling. Edit a name and press Tab to save it, or tick the box to approve it as shown.
      </p>
      <div className="bar">
        <input
          placeholder="Search either name or phone"
          value={query}
          onChange={e => setQuery(e.target.value)}
          style={{ minWidth: 240 }}
        />
        <span>{pendingCount} names to check</span>
        <select value={onlyPending ? 'pending' : 'all'} onChange={e => setOnlyPending(e.target.value === 'pending')}>
          <option value="all">All guests</option>
          <option value="pending">Needs review</option>
        </select>
      </div>
      <div className="card tablewrap">
        <table>
          <thead>
            <tr>
              <th>Original name</th>
              <th>Gujarati name on PDF</th>
              <th>Reviewed</th>
              <th>Invitation</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(({ g, i }) => (
              <tr key={g.phone + '-' + i}>
                <td>
                  {g.name}
                  <br />
                  <small>{g.phone}</small>
                </td>
                <td>
                  <input
                    lang="gu"
                    className="gu"
                    defaultValue={printed(g)}
                    key={g.phone + '-' + (g.gu || '')}
                    aria-label={`Gujarati name for ${g.name}`}
                    onBlur={e => {
                      const val = e.target.value.trim()
                      const nextGu = val
                      const nextChecked = Boolean(nextGu)
                      if (nextGu !== (g.gu || '') || nextChecked !== g.checked) {
                        updateGuest(i, { gu: nextGu, checked: nextChecked })
                      }
                      e.target.value = printed({ ...g, gu: nextGu })
                    }}
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    data-ok="1"
                    checked={reviewed(g)}
                    aria-label={`Reviewed ${g.name}`}
                    onChange={e => updateGuest(i, { checked: e.target.checked })}
                  />
                </td>
                <td>
                  <button type="button" className="btn small" onClick={() => onPreview(i)}>
                    Preview
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
