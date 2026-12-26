import { useEffect } from 'react'

export default function PreviewModal({ preview, onClose }) {
  useEffect(() => {
    return () => {
      if (preview?.url) URL.revokeObjectURL(preview.url)
    }
  }, [preview])

  if (!preview) return null

  return (
    <dialog open className="modal-dialog" onCancel={onClose}>
      <h2 style={{ marginBottom: 10 }}>{preview.guestName}</h2>
      <iframe
        style={{ width: '100%', height: '66vh', border: '1px solid var(--line)', borderRadius: 6 }}
        title="Invitation"
        src={preview.url}
      />
      <div className="actions" style={{ marginTop: 12 }}>
        <button type="button" className="btn" onClick={onClose}>Close</button>
        <a className="btn primary" href={preview.url} download="સાહિલ અને ઋષિ - આમંત્રણ.pdf">
          Download PDF
        </a>
      </div>
    </dialog>
  )
}
