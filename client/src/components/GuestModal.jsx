import { useEffect, useState } from 'react'
import { convert, gaam, names, printed, record, reviewed, types } from '../utils/gujarati.js'

export default function GuestModal({ guest, index, guests, onSave, onDelete, onClose }) {
  const isNew = !guest
  const initial = guest || { name: '', phone: '', place: '', count: 0, flags: names.map(() => types[0]) }
  const [name, setName] = useState(initial.name)
  const [gu, setGu] = useState(printed(initial))
  const [manual, setManual] = useState(Boolean(initial.gu))
  const [phone, setPhone] = useState(initial.phone)
  const [place, setPlace] = useState(initial.place)
  const [count, setCount] = useState(String(initial.count ?? 0))
  const [pdfLang, setPdfLang] = useState(initial.pdfLang || 'gujarati')
  const [flags, setFlags] = useState(initial.flags.slice())

  useEffect(() => {
    if (!manual) setGu(convert(name))
  }, [name, manual])

  const isGaam = gaam({ place })

  function handleSubmit(e) {
    e.preventDefault()
    try {
      const rec = record(name, phone, place, count, flags)
      if (guests.some((p, j) => index !== j && p.phone === rec.phone)) {
        throw new Error('Duplicate phone number')
      }
      rec.gu = manual ? gu.trim() : ''
      rec.pdfLang = pdfLang
      rec.checked =
        (rec.gu !== initial.gu && rec.gu !== '') ||
        (rec.name === initial.name && reviewed(initial)) ||
        !/[a-z]/i.test(rec.name)
      onSave(index, rec)
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <dialog open className="modal-dialog" onCancel={onClose}>
      <form onSubmit={handleSubmit}>
        <h2>{isNew ? 'Add guest' : 'Guest details'}</h2>
        <label>
          Original name
          <input value={name} onChange={e => setName(e.target.value)} required />
        </label>
        <label>
          Gujarati name on PDF
          <input
            lang="gu"
            className="gu"
            value={gu}
            onChange={e => {
              setGu(e.target.value)
              setManual(Boolean(e.target.value.trim()))
            }}
          />
        </label>
        <label>
          Phone including 91
          <input
            value={phone}
            onChange={e => setPhone(e.target.value)}
            required
            inputMode="numeric"
            placeholder="919876543210"
          />
        </label>
        <label>
          Place
          <input value={place} onChange={e => setPlace(e.target.value)} />
        </label>
        <label>
          PDF Language
          <select value={pdfLang} onChange={e => setPdfLang(e.target.value)}>
            <option value="gujarati">Gujarati</option>
            <option value="english">English</option>
          </select>
        </label>
        <label>
          Saab · number of people
          <input
            type="number"
            min="0"
            max="99999"
            step="1"
            value={count}
            onChange={e => setCount(e.target.value)}
          />
        </label>
        {names.map((n, j) => (
          <label key={n}>
            {n}
            <select
              disabled={isGaam}
              value={isGaam ? types[1] : flags[j]}
              onChange={e => {
                const next = flags.slice()
                next[j] = e.target.value
                setFlags(next)
              }}
            >
              {types.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>
        ))}
        {isGaam && (
          <p className="muted" style={{ marginTop: 10 }}>
            Gaam includes all four functions as સર્વો. Saab requires a positive count.
          </p>
        )}
        <div className="actions" style={{ marginTop: 16 }}>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          {!isNew && (
            <button type="button" className="btn danger" onClick={() => onDelete(index)}>
              Delete
            </button>
          )}
          <button type="submit" className="btn primary">Save guest</button>
        </div>
      </form>
    </dialog>
  )
}
