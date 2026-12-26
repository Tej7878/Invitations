import { useState } from 'react'
import { apiText, uploadBatchPdf } from '../api.js'
import { guestPdfFilename, plan, reviewed } from '../utils/gujarati.js'
import { generateGuestPdf } from '../utils/pdf.js'

export default function GenerateTab({ state, onPreview, onGenerateSingle, onBatchCreated, onGoWhatsApp, onError }) {
  const [progress, setProgress] = useState('')
  const [working, setWorking] = useState(false)

  const sampleCount = state.docs.filter(d => d.file.startsWith('sample')).length

  async function handleBatch() {
    if (!state.guests.length) return onError('Add guests first.')
    const remaining = state.guests.filter(g => !reviewed(g)).length
    const msg =
      (remaining ? `${remaining} Gujarati names still need review. ` : '') +
      `Generate ${state.guests.length} invitations? ${sampleCount} sample PDFs remain.`
    if (!confirm(msg)) return

    setWorking(true)
    setProgress('Creating batch folder…')
    let folder = ''
    let n = 0
    try {
      folder = await apiText('batch', '')
      const cache = new Map()
      for (const g of state.guests) {
        setProgress(`Generating ${n + 1} of ${state.guests.length} (${g.name})…`)
        const pdfBytes = await generateGuestPdf(state.docs, g, cache)
        await uploadBatchPdf(folder, guestPdfFilename(g), pdfBytes)
        n++
      }
      await apiText(`batch/${encodeURIComponent(folder)}/zip`, '')
      setProgress(`${n} invitations saved in Output_Invites/${folder} including Invitations.zip.`)
      onBatchCreated(folder)
    } catch (err) {
      onError(`${n} saved${folder ? ` in Output_Invites/${folder}` : ''}. ${err.message}`)
    } finally {
      setWorking(false)
    }
  }

  return (
    <div>
      <h2>Generate invitations</h2>
      <p>
        {state.guests.length} guests · {state.docs.length} master PDFs · {sampleCount} sample masters remaining
      </p>
      <p>
        Review the selected pages before generating. Each run creates a new folder under Output_Invites on your computer.
      </p>
      <div className="actions">
        <button type="button" className="btn primary" disabled={working} onClick={handleBatch}>
          {working ? 'Generating…' : 'Generate all and save ZIP'}
        </button>
        <button type="button" className="btn green" onClick={onGoWhatsApp}>
          Send via WhatsApp →
        </button>
      </div>
      {progress && <p id="progress" style={{ marginTop: 12, fontWeight: 600 }}>{progress}</p>}
      <div className="card tablewrap">
        <table>
          <thead>
            <tr>
              <th>Guest</th>
              <th>Included PDFs in order</th>
              <th>Pages</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {state.guests.map((g, i) => {
              const list = plan(state.docs, g)
              return (
                <tr key={g.phone + '-' + i}>
                  <td>{g.name}</td>
                  <td style={{ whiteSpace: 'normal' }}>
                    {list.map(d => d.title + (d.text ? ` (${d.text})` : '')).join(' → ')}
                  </td>
                  <td>{list.reduce((n, d) => n + d.count, 0)}</td>
                  <td>
                    <div className="actions">
                      <button type="button" className="btn small" onClick={() => onPreview(i)}>
                        Preview
                      </button>
                      <button
                        type="button"
                        className="btn small primary"
                        disabled={working}
                        onClick={async () => {
                          setProgress(`Generating PDF for ${g.name}…`)
                          const folder = await onGenerateSingle(g)
                          if (folder) setProgress(`Saved ${guestPdfFilename(g)} in Output_Invites/${folder}`)
                        }}
                      >
                        Generate PDF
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
  )
}
