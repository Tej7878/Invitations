import { useEffect, useRef, useState } from 'react'
import { PDFDocument } from 'pdf-lib'
import { apiText } from '../api.js'
import { events, makeDoc, plan, roles } from '../utils/gujarati.js'
import { createLabelCanvas, renderMasterPage } from '../utils/pdf.js'

export default function MasterPdfsTab({ state, idx, setIdx, guestIdx, setGuestIdx, onUpdateDocs, onError }) {
  const [activeCanvas, setActiveCanvas] = useState(null)
  const canvasRef = useRef(null)
  const seqRef = useRef(0)

  const safeIdx = Math.min(idx, Math.max(0, state.docs.length - 1))
  const d = state.docs[safeIdx]
  const safeGuest = Math.min(guestIdx, Math.max(0, state.guests.length - 1))
  const g = state.guests[safeGuest]

  useEffect(() => {
    if (!d) return
    const id = ++seqRef.current
    setActiveCanvas(null)
    renderMasterPage(d)
      .then(res => {
        if (seqRef.current === id) setActiveCanvas(res)
      })
      .catch(err => onError(err.message))
  }, [d?.file, d?.page])

  useEffect(() => {
    if (!activeCanvas || !d || !canvasRef.current) return
    let cancelled = false
    const { c, w, h } = activeCanvas
    const canvas = canvasRef.current
    canvas.width = c.width
    canvas.height = c.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(c, 0, 0)

    if (d.role !== 'Common') {
      const match = g && plan(state.docs, g).find(t => t.file === d.file && t.title === d.title)
      const text = match?.text || (d.role === 'Guest name' ? 'Guest name' : d.event === 'Saab' ? '4' : 'સર્વો')
      createLabelCanvas(d, text, w, h).then(m => {
        if (!cancelled) {
          ctx.drawImage(m.c, (m.x * c.width) / w, (m.y * c.height) / h, (m.a * c.width) / w, (m.b * c.height) / h)
        }
      })
    }
    return () => {
      cancelled = true
    }
  }, [activeCanvas, d, g, state.docs])

  function updateDoc(patch) {
    const next = state.docs.map((item, i) => (i === safeIdx ? { ...item, ...patch } : item))
    onUpdateDocs(next)
  }

  function moveDoc(i, delta) {
    const j = i + delta
    if (!state.docs[j]) return
    const next = state.docs.slice()
    const [moved] = next.splice(i, 1)
    next.splice(j, 0, moved)
    setIdx(j)
    onUpdateDocs(next)
  }

  async function cleanupMasterFile(file, remainingDocs) {
    if (!/^[a-f0-9]{32}\.pdf$/.test(file)) return
    if (remainingDocs.some(item => item.file === file)) return
    try {
      await fetch(`/api/master/${encodeURIComponent(file)}`, { method: 'DELETE' })
    } catch {
      // ignore cleanup error
    }
  }

  async function handleDeleteDoc(targetIdx) {
    const target = state.docs[targetIdx]
    if (!target) return
    if (!confirm(`Delete "${target.title}" from Master PDFs?`)) return
    const next = state.docs.filter((_, i) => i !== targetIdx)
    if (safeIdx >= next.length) setIdx(Math.max(0, next.length - 1))
    onUpdateDocs(next)
    await cleanupMasterFile(target.file, next)
  }

  async function handleUpload(e, replace) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const raw = new Uint8Array(await file.arrayBuffer())
      const pdf = await PDFDocument.load(raw)
      const count = pdf.getPageCount()
      if (!count) throw new Error('Empty PDF')
      const id = await apiText('master', raw)
      if (replace && d) {
        const oldFile = d.file
        const next = state.docs.map((item, i) =>
          i === safeIdx ? { ...item, file: id, count, page: Math.min(d.page, count) } : item
        )
        onUpdateDocs(next)
        await cleanupMasterFile(oldFile, next)
      } else {
        const next = [...state.docs, makeDoc(id, file.name.replace(/\.pdf$/i, ''), 'Always', 'Common', count)]
        setIdx(next.length - 1)
        onUpdateDocs(next)
      }
    } catch (err) {
      onError(err.message)
    }
  }

  const match = d && g && plan(state.docs, g).find(t => t.file === d.file && t.title === d.title)

  return (
    <div>
      <div className="bar">
        <h2>Master PDFs</h2>
        <label className="btn primary" style={{ margin: 0, cursor: 'pointer' }}>
          Add PDF
          <input type="file" accept=".pdf" style={{ display: 'none' }} onChange={e => handleUpload(e, false)} />
        </label>
      </div>
      <div className="layout">
        <div>
          <div className="card">
            <b>Merge order</b>
            <p><small>Use the arrows to move a complete PDF.</small></p>
            {state.docs.map((p, i) => (
              <div className="item" key={p.file + '-' + i}>
                <button
                  type="button"
                  className={`btn ${i === safeIdx ? 'primary' : ''}`}
                  onClick={() => setIdx(i)}
                >
                  {i + 1}. {p.title}
                  {p.lang && p.lang !== 'both' ? ` · ${p.lang === 'english' ? 'EN' : 'GU'}` : ''}
                  {p.file.startsWith('sample') ? ' · Sample' : ''}
                </button>
                <button type="button" className="btn" onClick={() => moveDoc(i, -1)}>↑</button>
                <button type="button" className="btn" onClick={() => moveDoc(i, 1)}>↓</button>
                <button
                  type="button"
                  className="btn danger"
                  title={`Delete ${p.title}`}
                  onClick={() => handleDeleteDoc(i)}
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>

          {d && (
            <div className="card" style={{ marginTop: 16 }}>
              <div className="actions">
                <label className="btn" style={{ margin: 0, cursor: 'pointer' }}>
                  Replace PDF
                  <input type="file" accept=".pdf" style={{ display: 'none' }} onChange={e => handleUpload(e, true)} />
                </label>
                <button
                  type="button"
                  className="btn danger"
                  onClick={() => handleDeleteDoc(safeIdx)}
                >
                  Delete PDF
                </button>
              </div>

              <label>
                Label
                <input
                  value={d.title}
                  onChange={e => updateDoc({ title: e.target.value })}
                  onBlur={e => {
                    if (!e.target.value.trim()) updateDoc({ title: 'Untitled' })
                  }}
                />
              </label>

              <label>
                Page type
                <select
                  value={d.role}
                  onChange={e => {
                    const role = e.target.value
                    const event = role === 'Invitation' && d.event === 'Always' ? 'Saab' : role !== 'Invitation' ? 'Always' : d.event
                    updateDoc({ role, event })
                  }}
                >
                  {roles.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </label>

              <label>
                Include for
                <select value={d.event} onChange={e => updateDoc({ event: e.target.value })}>
                  {events.map(ev => (
                    <option key={ev} value={ev} disabled={d.role === 'Invitation' && ev === 'Always'}>
                      {ev}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                PDF Language
                <select value={d.lang || 'both'} onChange={e => updateDoc({ lang: e.target.value })}>
                  <option value="both">Both (Gujarati &amp; English)</option>
                  <option value="gujarati">Gujarati only</option>
                  <option value="english">English only</option>
                </select>
              </label>

              <label>
                Page to preview or stamp
                <input
                  type="number"
                  min={1}
                  max={d.count}
                  value={d.page}
                  onChange={e => updateDoc({ page: Math.max(1, Math.min(d.count, Math.round(+e.target.value || 1))) })}
                />
              </label>

              {d.role === 'Common' ? (
                <p>Keep this PDF unchanged.</p>
              ) : (
                <div className="coords">
                  {[
                    { k: 'x', label: 'Left %', min: 0, max: 100 },
                    { k: 'y', label: 'Top %', min: 0, max: 100 },
                    { k: 'size', label: 'Size (pt)', min: 6, max: 96 }
                  ].map(cfg => (
                    <label key={cfg.k}>
                      {cfg.label}
                      <input
                        type="number"
                        step="any"
                        min={cfg.min}
                        max={cfg.max}
                        value={d[cfg.k]}
                        onChange={e => updateDoc({ [cfg.k]: Math.max(cfg.min, Math.min(cfg.max, +e.target.value || cfg.min)) })}
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="card">
          {d && (
            <>
              <b>{d.title}</b>
              <p>
                {d.role === 'Common'
                  ? 'Preview the original page.'
                  : 'Click or tap the blank to position the center of the text. Changes save automatically.'}
              </p>
              <select value={safeGuest} onChange={e => setGuestIdx(+e.target.value)}>
                {state.guests.map((item, i) => (
                  <option key={item.phone + '-' + i} value={i}>{item.name}</option>
                ))}
              </select>
              <p className="muted" style={{ marginTop: 8 }}>
                {g && !match ? 'Excluded for this guest. Sample placement shown. ' : ''}
                Page {d.page} of {d.count}
              </p>
              <canvas
                ref={canvasRef}
                onClick={e => {
                  if (d.role === 'Common' || !activeCanvas) return
                  const b = e.target.getBoundingClientRect()
                  const x = +(((e.clientX - b.left) * 100) / b.width).toFixed(2)
                  const y = +(((e.clientY - b.top) * 100) / b.height).toFixed(2)
                  updateDoc({ x, y })
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
