import { useEffect, useRef, useState } from 'react'
import { apiJson, apiText, uploadBatchPdf } from './api.js'
import { guestPdfFilename, initialState, reviewed } from './utils/gujarati.js'
import { generateGuestPdf } from './utils/pdf.js'
import GuestListTab from './components/GuestListTab.jsx'
import ReviewTab from './components/ReviewTab.jsx'
import MasterPdfsTab from './components/MasterPdfsTab.jsx'
import GenerateTab from './components/GenerateTab.jsx'
import WhatsAppTab from './components/WhatsAppTab.jsx'
import GuestModal from './components/GuestModal.jsx'
import PreviewModal from './components/PreviewModal.jsx'
import AvatarModal from './components/AvatarModal.jsx'
import { FloralCorner, LotusDivider, ToranGarland, WeddingProcessionBanner } from './components/WeddingDecor.jsx'

const TABS = [
  { id: 0, label: 'Guest list', icon: '🌸' },
  { id: 3, label: 'Review names', icon: '✨' },
  { id: 1, label: 'Master PDFs', icon: '📜' },
  { id: 2, label: 'Generate', icon: '💌' },
  { id: 4, label: 'WhatsApp', icon: '💚' }
]

export default function App() {
  const [state, setState] = useState(null)
  const [tab, setTab] = useState(0)
  const [docIdx, setDocIdx] = useState(0)
  const [guestIdx, setGuestIdx] = useState(0)
  const [saveStatus, setSaveStatus] = useState('Local workspace')
  const [error, setError] = useState('')
  const [editingIdx, setEditingIdx] = useState(null)
  const [preview, setPreview] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [selectedBatch, setSelectedBatch] = useState('')
  const [theme, setTheme] = useState(() => localStorage.getItem('wedding_theme') || 'light')
  const [introDone, setIntroDone] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setIntroDone(true), 1800)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('wedding_theme', theme)
  }, [theme])

  const saveQueue = useRef(Promise.resolve())
  const pendingCount = useRef(0)
  const failedRef = useRef(false)
  const standaloneRef = useRef(false)

  useEffect(() => {
    apiJson('state')
      .then(data => setState(data || initialState()))
      .catch(() => {
        standaloneRef.current = true
        try {
          const cached = localStorage.getItem('wedding_state_fallback')
          setState(cached ? JSON.parse(cached) : initialState())
        } catch {
          setState(initialState())
        }
        setSaveStatus('Browser mode (no backend)')
        setError('Node.js backend is not connected on this host. Guest edits & PDF previews work in browser storage; run "npm run dev" locally for Output_Invites & WhatsApp sending.')
      })
    apiJson('batches')
      .then(list => {
        if (list?.length) setSelectedBatch(list[0].folder)
      })
      .catch(() => {})
  }, [])

  const pdfGenQueue = useRef(Promise.resolve())
  function autoGeneratePdfs(docs, targetGuests, forceNewBatch = false) {
    if (!targetGuests.length) return Promise.resolve('')
    const job = pdfGenQueue.current.then(async () => {
      try {
        setSaveStatus(`Generating ${targetGuests.length} PDF${targetGuests.length > 1 ? 's' : ''}…`)
        let folder = forceNewBatch ? '' : selectedBatch
        if (!folder) {
          const existing = forceNewBatch ? [] : await apiJson('batches').catch(() => [])
          folder = existing?.[0]?.folder || (await apiText('batch', ''))
        }
        setSelectedBatch(folder)
        const cache = new Map()
        for (const g of targetGuests) {
          const bytes = await generateGuestPdf(docs, g, cache)
          await uploadBatchPdf(folder, guestPdfFilename(g), bytes)
        }
        await apiText(`batch/${encodeURIComponent(folder)}/zip`, '')
        setSaveStatus('Saved & PDF ready')
        return folder
      } catch (err) {
        setError(`Auto PDF generation: ${err.message}`)
        setSaveStatus('Saved on this computer')
        return ''
      }
    })
    pdfGenQueue.current = job
    return job
  }

  function persistState(nextState) {
    setState(nextState)
    if (standaloneRef.current) {
      localStorage.setItem('wedding_state_fallback', JSON.stringify(nextState))
      setSaveStatus('Saved in browser')
      return
    }
    setSaveStatus('Saving…')
    pendingCount.current++
    saveQueue.current = saveQueue.current.then(async () => {
      if (failedRef.current) return
      try {
        const rev = Number(await apiText('state', JSON.stringify(nextState)))
        setState(prev => (prev ? { ...prev, rev } : prev))
        if (!--pendingCount.current) setSaveStatus('Saved on this computer')
      } catch (err) {
        failedRef.current = true
        setSaveStatus('Unsaved changes')
        setError(err.message)
      }
    })
  }

  async function handlePreview(i) {
    if (!state?.guests[i]) return
    setError('')
    try {
      const bytes = await generateGuestPdf(state.docs, state.guests[i], new Map())
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
      setPreview({ url, phone: state.guests[i].phone, guestName: state.guests[i].name })
    } catch (err) {
      setError(err.message)
    }
  }

  if (!state || !introDone) {
    return (
      <div className="wedding-loader-screen">
        <div className="wedding-loader-card">
          <div className="card-water-wave" aria-hidden="true" />
          <div className="card-water-wave wave-2" aria-hidden="true" />
          <div className="loader-card-content">
            <div className="mandala-spinner">
              <svg viewBox="0 0 120 120" className="mandala-ring" aria-hidden="true">
                <circle cx="60" cy="60" r="52" fill="none" stroke="#d4a84f" strokeWidth="2" strokeDasharray="8 6" />
                <circle cx="60" cy="60" r="42" fill="none" stroke="#9d174d" strokeWidth="1.8" strokeDasharray="4 5" />
                {Array.from({ length: 8 }).map((_, i) => (
                  <circle
                    key={i}
                    cx={60 + 52 * Math.cos((i * Math.PI) / 4)}
                    cy={60 + 52 * Math.sin((i * Math.PI) / 4)}
                    r="3.5"
                    fill="#f59e0b"
                  />
                ))}
              </svg>
              <div className="mandala-center">🪷</div>
            </div>
            <div className="wedding-subtitle" style={{ color: '#c89b3c', marginTop: 14 }}>
              શુભ વિવાહ · Wedding Invitation Studio
            </div>
            <h1 className="loader-title">Sahil &amp; Rushi</h1>
            <p className="loader-sub" style={{ margin: '6px 0 0' }}>
              {error ? <span id="msg">{error}</span> : 'Preparing your wedding invitations…'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  const reviewedCount = state.guests.filter(reviewed).length

  return (
    <div className="app-shell wedding-bg">
      <div className="wedding-header-wrap">
        <header className="wedding-header">
          <div className="wedding-brand">
            <span className="wedding-crest" aria-hidden="true">🪷</span>
            <div>
              <div className="wedding-subtitle">શુભ વિવાહ · Wedding Invitation Studio</div>
              <h1>Sahil &amp; Rushi</h1>
            </div>
          </div>
          <nav id="nav">
            {TABS.map(t => (
              <button
                key={t.id}
                type="button"
                className={`btn tab-pill ${tab === t.id ? 'primary' : ''}`}
                onClick={() => {
                  setError('')
                  setTab(t.id)
                }}
              >
                <span aria-hidden="true">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </nav>
          <div className="actions">
            <button
              type="button"
              className="btn tab-pill"
              onClick={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="Toggle light or dark theme"
            >
              {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
            </button>
            <div id="save" className="save-badge">✨ {saveStatus}</div>
          </div>
        </header>
        <ToranGarland />
      </div>

      <main className="wedding-main">
        <div className="wedding-stats">
          <div className="wedding-stat-card">
            <span className="sticker">🌸</span>
            <div>
              <small>Total Guests</small>
              <strong>{state.guests.length}</strong>
            </div>
          </div>
          <div className="wedding-stat-card">
            <span className="sticker">🪔</span>
            <div>
              <small>Gujarati Reviewed</small>
              <strong>{reviewedCount} / {state.guests.length}</strong>
            </div>
          </div>
          <div className="wedding-stat-card">
            <span className="sticker">📜</span>
            <div>
              <small>Master PDFs</small>
              <strong>{state.docs.length}</strong>
            </div>
          </div>
          <div className="wedding-stat-card">
            <span className="sticker">💌</span>
            <div>
              <small>WhatsApp Batch</small>
              <strong>{selectedBatch ? 'Ready' : 'Not Generated'}</strong>
            </div>
          </div>
        </div>

        <LotusDivider />
        <WeddingProcessionBanner />

        <div className="wedding-stage">
          <FloralCorner position="top-right" />
          <FloralCorner position="bottom-left" />
          {error && <div id="msg" role="alert">{error}</div>}

        {tab === 0 && (
          <GuestListTab
            state={state}
            onUpdateGuests={(guests, goReview) => {
              const changed = goReview
                ? guests
                : guests.filter((g, i) => JSON.stringify(g) !== JSON.stringify(state.guests[i]))
              persistState({ ...state, guests })
              if (changed.length) autoGeneratePdfs(state.docs, changed, goReview)
              if (goReview) {
                setGuestIdx(0)
                setTab(3)
              }
            }}
            onAdd={() => setEditingIdx(state.guests.length)}
            onEdit={i => setEditingIdx(i)}
            onGenerateSingle={g => autoGeneratePdfs(state.docs, [g], false)}
            onViewAvatar={(guest, url) => setAvatarPreview({ guest, url })}
            onError={setError}
          />
        )}

        {tab === 3 && (
          <ReviewTab
            state={state}
            onUpdateGuests={guests => {
              const changed = guests.filter((g, i) => JSON.stringify(g) !== JSON.stringify(state.guests[i]))
              persistState({ ...state, guests })
              if (changed.length) autoGeneratePdfs(state.docs, changed, false)
            }}
            onPreview={handlePreview}
            onGoGenerate={() => setTab(2)}
          />
        )}

        {tab === 1 && (
          <MasterPdfsTab
            state={state}
            idx={docIdx}
            setIdx={setDocIdx}
            guestIdx={guestIdx}
            setGuestIdx={setGuestIdx}
            onUpdateDocs={docs => persistState({ ...state, docs })}
            onError={setError}
          />
        )}

        {tab === 2 && (
          <GenerateTab
            state={state}
            onPreview={handlePreview}
            onGenerateSingle={g => autoGeneratePdfs(state.docs, [g], false)}
            onBatchCreated={folder => setSelectedBatch(folder)}
            onGoWhatsApp={() => setTab(4)}
            onError={setError}
          />
        )}

        {tab === 4 && (
          <WhatsAppTab
            state={state}
            selectedBatch={selectedBatch}
            setSelectedBatch={setSelectedBatch}
            onGenerateSingle={g => autoGeneratePdfs(state.docs, [g], false)}
            onChangeGuestLang={async (phone, pdfLang) => {
              const nextGuests = state.guests.map(g => (g.phone === phone ? { ...g, pdfLang } : g))
              persistState({ ...state, guests: nextGuests })
              const updated = nextGuests.find(g => g.phone === phone)
              if (updated) await autoGeneratePdfs(state.docs, [updated], false)
            }}
            onViewAvatar={(guest, url) => setAvatarPreview({ guest, url })}
            onError={setError}
          />
        )}
        </div>
      </main>

      {editingIdx !== null && (
        <GuestModal
          guest={state.guests[editingIdx]}
          index={editingIdx}
          guests={state.guests}
          onClose={() => setEditingIdx(null)}
          onSave={(idx, rec) => {
            const next = state.guests.slice()
            next[idx] = rec
            persistState({ ...state, guests: next })
            autoGeneratePdfs(state.docs, [rec], false)
            setGuestIdx(idx)
            setEditingIdx(null)
          }}
          onDelete={idx => {
            if (confirm('Remove this guest?')) {
              const next = state.guests.filter((_, j) => j !== idx)
              persistState({ ...state, guests: next })
              setEditingIdx(null)
            }
          }}
        />
      )}

      <PreviewModal preview={preview} onClose={() => setPreview(null)} />
      <AvatarModal avatar={avatarPreview} onClose={() => setAvatarPreview(null)} />
    </div>
  )
}
