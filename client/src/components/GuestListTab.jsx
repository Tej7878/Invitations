import { useEffect, useState } from 'react'
import { apiJson } from '../api.js'
import { effective, gaam, names, parseCSV, printed, record, types } from '../utils/gujarati.js'

const getInitials = name =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || '?'

export default function GuestListTab({ state, onUpdateGuests, onAdd, onEdit, onGenerateSingle, onViewAvatar, onError }) {
  const [search, setSearch] = useState('')
  const [avatars, setAvatars] = useState({})

  useEffect(() => {
    apiJson('whatsapp/status')
      .then(s => setAvatars(s?.avatars || {}))
      .catch(() => { })
  }, [])

  const q = search.toLowerCase()
  const filtered = state.guests
    .map((g, i) => ({ g, i }))
    .filter(({ g }) => [g.name, printed(g), g.phone, g.place].join(' ').toLowerCase().includes(q))

  async function exportList() {
    let waResults = {}
    try {
      const wa = await apiJson('whatsapp/status')
      waResults = wa?.results || {}
    } catch {
      // fallback to guest.sender if server status unavailable
    }

    const csvHeaders = [
      '',
      'S. No',
      'Name',
      'Number',
      'Saab',
      '10',
      'Sufi Night',
      '12',
      'Mandap Murat',
      '14',
      'Sangeet Sandhya',
      '16',
      'Jaan',
      '16',
      'Place',
      'Sender',
      'PDF Laguage'
    ]
    const toLabel = v => (v === 'સર્વો' ? 'Sarvo' : v === 'સજોડે' ? 'Sajode' : v === 'આપશ્રી' ? 'Apshri' : v)
    const toTenDigit = num => {
      const clean = String(num || '').replace(/[^\d]/g, '')
      return clean.startsWith('91') && clean.length === 12 ? clean.slice(2) : clean
    }
    const table = [
      csvHeaders,
      ...state.guests.map((g, idx) => {
        const sentFrom = waResults[g.phone]?.sentFrom || g.sender || ''
        return [
          '',
          idx + 1,
          g.name,
          toTenDigit(g.phone),
          g.count > 0 ? 'Sarvo' : 'None',
          g.count || 0,
          toLabel(effective(g, 0)),
          effective(g, 0) === 'None' ? 0 : g.count || 3,
          toLabel(effective(g, 1)),
          effective(g, 1) === 'None' ? 0 : g.count || 3,
          toLabel(effective(g, 2)),
          effective(g, 2) === 'None' ? 0 : g.count || 3,
          toLabel(effective(g, 3)),
          effective(g, 3) === 'None' ? 0 : g.count || 3,
          g.place || '',
          toTenDigit(sentFrom),
          g.pdfLang || 'gujarati'
        ]
      })
    ]
    const csv = '\uFEFF' + table.map(r => r.map(x => '"' + String(x).replaceAll('"', '""') + '"').join(',')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'guests.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  }

  async function handleImport(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const table = parseCSV((await file.text()).replace(/^\uFEFF/, ''))
      const rawHeader = table.shift()
      if (!rawHeader) throw new Error('Empty CSV file.')
      const h = rawHeader.map(x => x.toLowerCase().trim())
      const findCol = (...aliases) => aliases.map(a => h.indexOf(a)).find(i => i >= 0) ?? -1

      const nameCol = findCol('name')
      const phoneCol = findCol('number', 'phone')
      const placeCol = findCol('place')
      const saabCol = findCol('saab')
      const senderCol = findCol('sender')
      const langCol = findCol('pdf laguage', 'pdf language', 'language')
      const eventCols = [
        findCol('sufi night'),
        findCol('mandap murat', 'mandap muhrat'),
        findCol('sangeet sandhya'),
        findCol('jaan')
      ]

      if (nameCol < 0 || phoneCol < 0) {
        throw new Error('CSV must include Name and Number (or Phone) columns.')
      }

      const list = []
      const seen = new Set()
      const previous = new Map(state.guests.map(g => [g.phone, g]))
      for (const [i, row] of table.entries()) {
        if (row.every(x => !x.trim())) continue
        try {
          const n = row[nameCol] ?? ''
          const p = row[phoneCol] ?? ''
          const l = placeCol >= 0 ? (row[placeCol] ?? '') : ''

          let c = '0'
          if (saabCol >= 0) {
            const saabVal = (row[saabCol] ?? '').trim()
            if (/^\d+$/.test(saabVal)) {
              c = saabVal
            } else if (/^(sarvo|sajode|family|couple|સર્વો|સજોડે)$/i.test(saabVal)) {
              const nextVal = (row[saabCol + 1] ?? '').trim()
              c = /^\d+$/.test(nextVal) ? nextVal : '1'
            }
          }

          const flags = eventCols.map(col => (col >= 0 ? (row[col] ?? '') : 'None'))
          const g = record(n, p, l, c, flags)
          if (senderCol >= 0) {
            const rawSender = (row[senderCol] ?? '').replace(/[^\d]/g, '')
            if (rawSender) {
              g.sender = /^\d{10}$/.test(rawSender) ? `91${rawSender}` : rawSender
            }
          }
          if (langCol >= 0) {
            const rawLang = (row[langCol] ?? '').trim().toLowerCase()
            g.pdfLang = rawLang.startsWith('en') ? 'english' : 'gujarati'
          }
          if (seen.has(g.phone)) throw new Error('Duplicate phone')
          seen.add(g.phone)
          const prior = previous.get(g.phone)
          const guCol = findCol('gujaratiname')
          const revCol = findCol('reviewed')
          const custom = guCol >= 0 ? (row[guCol] || '').trim() : ''
          if (custom) {
            g.gu = custom
            g.checked = revCol >= 0 ? /^(yes|true|1)$/i.test(row[revCol] || '') : true
          } else if (prior?.name === g.name) {
            g.gu = prior.gu
            g.checked = prior.checked
          }
          list.push(g)
        } catch (err) {
          throw new Error(`Row ${i + 2}: ${err.message}`)
        }
      }
      if (list.length && confirm(`Replace the current guest list with ${list.length} guests? Export first to keep a copy.`)) {
        onUpdateGuests(list, true)
      }
    } catch (err) {
      onError(err.message)
    }
  }

  return (
    <div>
      <div className="bar">
        <h2>Guest list · {state.guests.length}</h2>
        <div className="actions">
          <label className="btn" style={{ margin: 0, cursor: 'pointer' }}>
            Import CSV
            <input type="file" accept=".csv" style={{ display: 'none' }} onChange={handleImport} />
          </label>
          <button type="button" className="btn" onClick={exportList}>Export CSV</button>
          <button type="button" className="btn primary" onClick={onAdd}>Add guest</button>
        </div>
      </div>
      <p>
        Enter Gaam or ગામ in Place to invite everyone to all four functions as સર્વો. Saab is separate. Leave the count blank or enter 0 to skip it.
      </p>
      <input
        id="search"
        placeholder="Search name, phone or place"
        value={search}
        onChange={e => setSearch(e.target.value)}
        style={{ width: 'min(420px, 100%)' }}
      />
      <div className="card tablewrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Place</th>
              <th>Saab count</th>
              {names.map(n => <th key={n}>{n}</th>)}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(({ g, i }) => (
              <tr key={g.phone + '-' + i}>
                <td>
                  <div className="person">
                    {avatars[g.phone] ? (
                      <img
                        src={avatars[g.phone]}
                        alt={g.name}
                        className="wa-avatar wa-avatar-clickable"
                        referrerPolicy="no-referrer"
                        onClick={() => onViewAvatar?.(g, avatars[g.phone])}
                      />
                    ) : (
                      <span className="initials">{getInitials(g.name)}</span>
                    )}
                    <div>
                      <b>{g.name}</b>
                      <span className="gu">{printed(g)}</span>
                    </div>
                  </div>
                </td>
                <td>{g.phone}</td>
                <td>{g.place}</td>
                <td>{g.count}</td>
                {names.map((n, j) => (
                  <td key={n}>
                    <select
                      aria-label={`${g.name} ${n}`}
                      disabled={gaam(g)}
                      className={gaam(g) ? 'gaam' : ''}
                      value={effective(g, j)}
                      onChange={e => {
                        const nextGuests = state.guests.map((item, idx) => {
                          if (idx !== i) return item
                          const nextFlags = item.flags.slice()
                          nextFlags[j] = e.target.value
                          return { ...item, flags: nextFlags }
                        })
                        onUpdateGuests(nextGuests, false)
                      }}
                    >
                      {types.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </td>
                ))}
                <td>
                  <div className="actions">
                    <button type="button" className="btn small" onClick={() => onEdit(i)}>Edit</button>
                    <button type="button" className="btn small" onClick={() => onGenerateSingle(g)}>
                      Generate PDF
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
