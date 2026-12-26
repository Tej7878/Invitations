import { useEffect } from 'react'
import { printed } from '../utils/gujarati.js'

export default function AvatarModal({ avatar, onClose }) {
  useEffect(() => {
    if (!avatar) return
    const onKey = e => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [avatar, onClose])

  if (!avatar) return null

  return (
    <div className="avatar-lightbox" onClick={onClose} role="dialog" aria-modal="true">
      <div className="avatar-lightbox-box" onClick={e => e.stopPropagation()}>
        <div className="avatar-lightbox-head">
          <div>
            <b>{avatar.guest.name}</b>
            <small>
              {printed(avatar.guest)} · +{avatar.guest.phone}
            </small>
          </div>
          <button type="button" className="btn small" onClick={onClose} aria-label="Close photo">
            ✕
          </button>
        </div>
        <img src={avatar.url} alt={avatar.guest.name} className="avatar-lightbox-img" referrerPolicy="no-referrer" />
      </div>
    </div>
  )
}
