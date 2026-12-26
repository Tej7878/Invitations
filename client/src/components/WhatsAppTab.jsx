import { useEffect, useState } from 'react'
import { apiJson, uploadBatchPdf, apiText } from '../api.js'
import { formatCaption, guestPdfFilename, printed } from '../utils/gujarati.js'
import { generateGuestPdf } from '../utils/pdf.js'

const DEFAULT_CAPTION = `જય શ્રી કૃષ્ણ *{gu_name}* 🙏

આપને સહર્ષ જણાવવાનું કે અમારા શુભ પ્રસંગે આપની ઉપસ્થિતિ અમારા માટે અત્યંત આનંદદાયક રહેશે.

આપનું આમંત્રણ: *{events}*
સ્થળ/ગામ: {place}

કૃપા કરીને સાથે જોડેલ આમંત્રણ પત્રિકા (PDF) સ્વીકારશો.`

const PLACEHOLDERS = ['{gu_name}', '{name}', '{place}', '{saab}', '{events}', '{sufi}', '{mandap}', '{sangeet}', '{jaan}']

const normalizeTen = num => {
  const clean = String(num || '').replace(/[^\d]/g, '')
  return clean.length >= 10 ? clean.slice(-10) : clean
}

const getInitials = name =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || '?'

export default function WhatsAppTab({ state, selectedBatch, setSelectedBatch, onGenerateSingle, onChangeGuestLang, onViewAvatar, onError }) {
  const [waState, setWaState] = useState({ accounts: [], results: {}, avatars: {} })
  const [rowAccountMap, setRowAccountMap] = useState({})
  const [batches, setBatches] = useState([])
  const [captionTemplate, setCaptionTemplate] = useState(() => localStorage.getItem('wa_caption') || DEFAULT_CAPTION)
  const [delayMs, setDelayMs] = useState(4000)
  const [previewGuestIdx, setPreviewGuestIdx] = useState(0)
  const [selectedPhones, setSelectedPhones] = useState(() => new Set(state.guests.map(g => g.phone)))
  const [generating, setGenerating] = useState(false)
  const [genProgress, setGenProgress] = useState('')
  const [fetchingAvatars, setFetchingAvatars] = useState(false)

  async function refreshBatches() {
    try {
      const list = await apiJson('batches')
      setBatches(list)
      if (list.length && (!selectedBatch || !list.some(b => b.folder === selectedBatch))) {
        setSelectedBatch(list[0].folder)
      }
    } catch (err) {
      onError(err.message)
    }
  }

  async function refreshWaStatus() {
    try {
      const s = await apiJson('whatsapp/status')
      setWaState(s)
    } catch {
      // ignore transient poll errors
    }
  }

  useEffect(() => {
    refreshBatches()
    refreshWaStatus()
    const timer = setInterval(refreshWaStatus, 2000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    localStorage.setItem('wa_caption', captionTemplate)
  }, [captionTemplate])

  const accounts = waState.accounts || []
  const readyAccounts = accounts.filter(a => a.status === 'ready')
  const avatars = waState.avatars || {}

  useEffect(() => {
    if (!readyAccounts.length || fetchingAvatars) return
    const missing = state.guests.map(g => g.phone).filter(p => avatars[p] === undefined)
    if (!missing.length) return
    setFetchingAvatars(true)
    apiJson('whatsapp/avatars', { phones: missing })
      .then(setWaState)
      .catch(() => { })
      .finally(() => setFetchingAvatars(false))
  }, [readyAccounts.length, state.guests.length])

  function resolveAccountForGuest(g) {
    const manualId = rowAccountMap[g.phone]
    if (manualId && readyAccounts.some(a => a.id === manualId)) {
      return { account: readyAccounts.find(a => a.id === manualId), csvMismatch: false }
    }
    if (g.sender) {
      const senderTen = normalizeTen(g.sender)
      const matched = readyAccounts.find(a => normalizeTen(a.info?.wid) === senderTen)
      if (matched) return { account: matched, csvMismatch: false }
      return { account: null, csvMismatch: true }
    }
    return { account: readyAccounts[0] || null, csvMismatch: false }
  }

  const activeBatch = batches.find(b => b.folder === selectedBatch)
  const pdfList = activeBatch?.pdfs || []
  const pdfSet = new Set(pdfList)

  const rows = state.guests.map(g => {
    const exactName = guestPdfFilename(g)
    const matchedName = pdfSet.has(exactName)
      ? exactName
      : pdfList.find(f => f.startsWith(`${g.phone}_`)) || exactName
    const hasPdf = pdfSet.has(matchedName)
    const caption = formatCaption(captionTemplate, g)
    const res = waState.results?.[g.phone]
    const { account, csvMismatch } = resolveAccountForGuest(g)
    return { g, filename: matchedName, hasPdf, caption, res, account, csvMismatch }
  })

  const selectedRows = rows.filter(r => selectedPhones.has(r.g.phone))
  const sendableRows = selectedRows.filter(r => r.hasPdf)
  const previewGuest = state.guests[Math.min(previewGuestIdx, Math.max(0, state.guests.length - 1))]

  async function handleGenerateNow() {
    if (!state.guests.length) return onError('Add guests first.')
    setGenerating(true)
    setGenProgress('Creating batch folder…')
    let folder = ''
    let n = 0
    try {
      folder = await apiText('batch', '')
      const cache = new Map()
      for (const g of state.guests) {
        setGenProgress(`Generating ${n + 1} of ${state.guests.length} (${g.name})…`)
        const pdfBytes = await generateGuestPdf(state.docs, g, cache)
        await uploadBatchPdf(folder, guestPdfFilename(g), pdfBytes)
        n++
      }
      await apiText(`batch/${encodeURIComponent(folder)}/zip`, '')
      setGenProgress(`Generated ${n} PDFs in ${folder}`)
      setSelectedBatch(folder)
      await refreshBatches()
    } catch (err) {
      onError(`Generated ${n} PDFs. ${err.message}`)
    } finally {
      setGenerating(false)
    }
  }

  async function handleAccountAction(endpoint, accountId, extra = {}) {
    try {
      setWaState(await apiJson(`whatsapp/${endpoint}`, { accountId, ...extra }))
    } catch (err) {
      onError(err.message)
    }
  }

  async function sendRows(targetRows) {
    if (!selectedBatch) return onError('Generate a batch first in the Generate tab.')
    if (!targetRows.length) return onError('Select at least one guest with a generated PDF.')

    const missing = targetRows.filter(r => !r.account || r.account.status !== 'ready')
    if (missing.length) {
      const first = missing[0]
      if (first.csvMismatch) {
        return onError(
          `CSV Sender +${first.g.sender} for "${first.g.name}" is not connected. Connect that WhatsApp account or choose another sender in the row dropdown.`
        )
      }
      return onError(`No connected WhatsApp account selected for "${first.g.name}".`)
    }

    const grouped = new Map()
    for (const r of targetRows) {
      if (!grouped.has(r.account.id)) grouped.set(r.account.id, [])
      grouped.get(r.account.id).push({
        phone: r.g.phone,
        filename: r.filename,
        caption: r.caption
      })
    }

    try {
      for (const [accountId, items] of grouped.entries()) {
        const next = await apiJson('whatsapp/send', {
          accountId,
          batchFolder: selectedBatch,
          delayMs,
          items
        })
        setWaState(next)
      }
    } catch (err) {
      onError(err.message)
    }
  }

  const sendingAccounts = accounts.filter(a => a.sending)

  return (
    <div>
      <div className="bar">
        <h2>WhatsApp PDF Sender</h2>
        <div className="actions">
          <button type="button" className="btn" onClick={refreshBatches}>Refresh batches</button>
          <button
            type="button"
            className="btn primary"
            onClick={async () => {
              try {
                setWaState(await apiJson('whatsapp/accounts', {}))
              } catch (err) {
                onError(err.message)
              }
            }}
          >
            + Add WhatsApp Account
          </button>
        </div>
      </div>

      {/* Multi-Account Connection Cards */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="bar">
          <div>
            <h3 style={{ margin: 0 }}>1. Connected WhatsApp Accounts ({readyAccounts.length} online)</h3>
            <small>Log in to multiple WhatsApp accounts simultaneously. Guests with a CSV Sender number auto-match that account.</small>
          </div>
        </div>
        <div className="section-grid" style={{ marginTop: 12 }}>
          {accounts.map(acc => {
            const prog = acc.progress || {}
            return (
              <div key={acc.id} className="card" style={{ marginTop: 0 }}>
                <div className="bar">
                  <div>
                    <b>{acc.info?.pushname || acc.label}</b>
                    {acc.info?.wid && <small style={{ display: 'block' }}>+{acc.info.wid}</small>}
                  </div>
                  <span className={`status ${acc.status === 'ready' ? 'ready' : acc.status === 'qr' ? 'generated' : ''}`}>
                    {acc.status === 'ready'
                      ? 'Connected'
                      : acc.status === 'qr'
                        ? 'Scan QR'
                        : acc.status === 'connecting'
                          ? 'Connecting…'
                          : acc.status === 'error'
                            ? 'Error'
                            : 'Disconnected'}
                  </span>
                </div>

                {acc.error && <p style={{ color: 'var(--red)', fontSize: 12 }}>{acc.error}</p>}

                {acc.qrDataUrl && (
                  <div style={{ textAlign: 'center', margin: '10px 0' }}>
                    <img
                      src={acc.qrDataUrl}
                      alt={`QR for ${acc.label}`}
                      style={{ width: 190, height: 190, borderRadius: 10, border: '1px solid var(--line)' }}
                    />
                    <small style={{ display: 'block' }}>WhatsApp → Linked Devices → Link a Device</small>
                  </div>
                )}

                {acc.sending && (
                  <div style={{ margin: '8px 0' }}>
                    <small>
                      Sending {prog.completed || 0}/{prog.total || 0} (Sent: {prog.sent || 0}, Failed: {prog.failed || 0})
                    </small>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${prog.total ? Math.round((prog.completed / prog.total) * 100) : 0}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="actions" style={{ marginTop: 10 }}>
                  {acc.status === 'disconnected' || acc.status === 'error' ? (
                    <button
                      type="button"
                      className="btn small primary"
                      onClick={() => handleAccountAction('connect', acc.id)}
                    >
                      Connect
                    </button>
                  ) : acc.sending ? (
                    <button
                      type="button"
                      className="btn small danger"
                      onClick={() => handleAccountAction('stop', acc.id)}
                    >
                      Stop
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn small danger"
                      onClick={() => handleAccountAction('disconnect', acc.id)}
                    >
                      Disconnect
                    </button>
                  )}
                  {accounts.length > 1 && !acc.sending && (
                    <button
                      type="button"
                      className="btn small"
                      onClick={() => handleAccountAction('remove', acc.id)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="section-grid">
        {/* Batch & Delay Card */}
        <div className="card">
          <h3 style={{ margin: '0 0 8px' }}>2. Batch &amp; Speed Settings</h3>
          <label>
            Select Generated PDF Batch
            <select value={selectedBatch} onChange={e => setSelectedBatch(e.target.value)}>
              {!batches.length && <option value="">No batches found — click Generate PDFs Now</option>}
              {batches.map(b => (
                <option key={b.folder} value={b.folder}>
                  {b.folder} ({b.pdfCount} PDFs)
                </option>
              ))}
            </select>
          </label>
          <div className="actions" style={{ marginTop: 10 }}>
            <button type="button" className="btn primary" disabled={generating} onClick={handleGenerateNow}>
              {generating ? 'Generating…' : batches.length ? 'Regenerate All PDFs' : 'Generate PDFs Now'}
            </button>
            {genProgress && <small>{genProgress}</small>}
          </div>

          <div className="line" />

          <label>
            Delay between messages
            <select value={delayMs} onChange={e => setDelayMs(Number(e.target.value))}>
              <option value={2500}>2.5 seconds (Fast)</option>
              <option value={4000}>4 seconds (Recommended)</option>
              <option value={7000}>7 seconds (Safe for large batches)</option>
            </select>
          </label>
        </div>

        {/* Caption Template + Live Preview Card */}
        <div className="card">
          <h3 style={{ margin: '0 0 8px' }}>3. Custom Message / Caption</h3>
          <p className="muted" style={{ marginTop: 0 }}>
            Click a tag to insert guest &amp; event data into the PDF caption:
          </p>
          <div className="mini-events">
            {PLACEHOLDERS.map(tag => (
              <button
                key={tag}
                type="button"
                className="btn small"
                onClick={() => setCaptionTemplate(prev => prev + (prev.endsWith(' ') || !prev ? '' : ' ') + tag)}
              >
                {tag}
              </button>
            ))}
          </div>
          <textarea
            rows={6}
            value={captionTemplate}
            onChange={e => setCaptionTemplate(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 7, border: '1px solid var(--line)', fontFamily: 'inherit', fontSize: 13 }}
          />

          {previewGuest && (
            <div style={{ marginTop: 14 }}>
              <div className="bar" style={{ marginBottom: 6 }}>
                <small><b>Live preview for:</b></small>
                <select value={previewGuestIdx} onChange={e => setPreviewGuestIdx(Number(e.target.value))}>
                  {state.guests.map((g, i) => (
                    <option key={g.phone + '-' + i} value={i}>{g.name}</option>
                  ))}
                </select>
              </div>
              <div className="whatsapp">
                <div className="phone-head">
                  {printed(previewGuest)} (+{previewGuest.phone})
                </div>
                <div className="chat-bubble" style={{ whiteSpace: 'pre-wrap' }}>
                  <div className="attachment" style={{ marginBottom: 8 }}>
                    📄 સાહિલ અને ઋષિ - આમંત્રણ.pdf
                  </div>
                  {formatCaption(captionTemplate, previewGuest)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Send Queue Table */}
      <div className="card" style={{ marginTop: 16 }}>
        <div className="bar">
          <div>
            <h3 style={{ margin: 0 }}>
              4. Send Invitations ({selectedRows.length} selected · {sendableRows.length} ready with PDF)
            </h3>
            {selectedRows.length > 0 && sendableRows.length === 0 && (
              <small style={{ color: 'var(--red)', display: 'block', marginTop: 4 }}>
                No generated PDFs found for the selected guests. Click "Generate PDFs Now" above first.
              </small>
            )}
            {sendingAccounts.length > 0 && (
              <small style={{ display: 'block', marginTop: 4 }}>
                Active sending: {sendingAccounts.map(a => `${a.info?.pushname || a.label} (${a.progress?.completed || 0}/${a.progress?.total || 0})`).join(' · ')}
              </small>
            )}
          </div>
          <div className="actions">
            {readyAccounts.length > 0 && (
              <button
                type="button"
                className="btn"
                disabled={fetchingAvatars}
                onClick={async () => {
                  setFetchingAvatars(true)
                  try {
                    setWaState(
                      await apiJson('whatsapp/avatars', {
                        phones: state.guests.map(g => g.phone),
                        force: true
                      })
                    )
                  } catch (err) {
                    onError(err.message)
                  } finally {
                    setFetchingAvatars(false)
                  }
                }}
              >
                {fetchingAvatars ? 'Fetching Pics…' : 'Refresh Profile Pics'}
              </button>
            )}
            {sendingAccounts.length > 0 && (
              <button
                type="button"
                className="btn danger"
                onClick={() => handleAccountAction('stop', undefined)}
              >
                Stop All
              </button>
            )}
            <button
              type="button"
              className="btn green"
              disabled={!readyAccounts.length || !sendableRows.length}
              onClick={() => sendRows(sendableRows)}
            >
              Send Selected ({sendableRows.length})
            </button>
          </div>
        </div>

        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    checked={rows.length > 0 && rows.every(r => selectedPhones.has(r.g.phone))}
                    onChange={e => {
                      if (e.target.checked) setSelectedPhones(new Set(rows.map(r => r.g.phone)))
                      else setSelectedPhones(new Set())
                    }}
                  />
                </th>
                <th>Guest</th>
                <th>Phone</th>
                <th>PDF Language</th>
                <th>Select Sender</th>
                <th>Sent From</th>
                <th>PDF File</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => {
                const { g, filename, hasPdf, res, account, csvMismatch } = r
                return (
                  <tr key={g.phone}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedPhones.has(g.phone)}
                        onChange={e => {
                          const next = new Set(selectedPhones)
                          if (e.target.checked) next.add(g.phone)
                          else next.delete(g.phone)
                          setSelectedPhones(next)
                        }}
                      />
                    </td>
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
                    <td>
                      <select
                        value={g.pdfLang || 'gujarati'}
                        onChange={async e => {
                          await onChangeGuestLang?.(g.phone, e.target.value)
                          await refreshBatches()
                        }}
                        aria-label={`PDF language for ${g.name}`}
                      >
                        <option value="gujarati">Gujarati</option>
                        <option value="english">English</option>
                      </select>
                    </td>
                    <td>
                      <select
                        value={account?.id || ''}
                        onChange={e => setRowAccountMap(prev => ({ ...prev, [g.phone]: e.target.value }))}
                        aria-label={`Select sender for ${g.name}`}
                      >
                        {!account && (
                          <option value="">
                            {csvMismatch ? `CSV: +${g.sender} (Offline)` : 'Connect an account'}
                          </option>
                        )}
                        {readyAccounts.map(a => (
                          <option key={a.id} value={a.id}>
                            {a.info?.pushname || a.label} ({a.info?.wid ? `+${a.info.wid}` : a.id})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      {res?.sentFrom ? (
                        <>
                          <span>{res.sentFrom}</span>
                          {res.sentFromName && (
                            <>
                              <br />
                              <small>{res.sentFromName}</small>
                            </>
                          )}
                        </>
                      ) : g.sender ? (
                        <span className="muted">CSV: +{g.sender}</span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      {hasPdf ? (
                        <span className="status ready">{filename}</span>
                      ) : (
                        <span className="status">Missing PDF</span>
                      )}
                    </td>
                    <td>
                      {res?.status === 'sent' && <span className="status sent">Sent</span>}
                      {res?.status === 'sending' && <span className="status generated">Sending…</span>}
                      {res?.status === 'pending' && <span className="status">Queued</span>}
                      {res?.status === 'failed' && (
                        <span className="status" style={{ color: 'var(--red)', background: '#fdecec' }} title={res.error}>
                          Failed: {res.error}
                        </span>
                      )}
                      {!res && <span className="muted">Not sent</span>}
                    </td>
                    <td>
                      <div className="actions">
                        <button
                          type="button"
                          className="btn small"
                          disabled={!account || account.status !== 'ready' || !hasPdf || account.sending}
                          onClick={() => sendRows([r])}
                        >
                          {res?.status === 'sent' ? 'Resend' : 'Send'}
                        </button>
                        <button
                          type="button"
                          className="btn small"
                          disabled={generating}
                          onClick={async () => {
                            await onGenerateSingle(g)
                            await refreshBatches()
                          }}
                        >
                          {hasPdf ? 'Regen PDF' : 'Generate PDF'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
