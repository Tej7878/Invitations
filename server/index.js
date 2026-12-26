import express from 'express'
import archiver from 'archiver'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { exec } from 'node:child_process'
import { WhatsAppManager } from './whatsapp.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')
const dataDir = path.join(rootDir, 'Data')
const outDir = path.join(rootDir, 'Output_Invites')
const webDir = path.join(rootDir, 'web')
const publicDir = path.join(rootDir, 'client', 'public')
const distDir = path.join(rootDir, 'client', 'dist')
const stateFile = path.join(dataDir, 'guests-and-settings.json')

fs.mkdirSync(dataDir, { recursive: true })
fs.mkdirSync(outDir, { recursive: true })

const app = express()
const wa = new WhatsAppManager(dataDir, outDir)

let writeQueue = Promise.resolve()
function enqueueWrite(fn) {
  const next = writeQueue.then(fn, fn)
  writeQueue = next.catch(() => { })
  return next
}

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  next()
})

app.get('/api/state', (_req, res) => {
  if (!fs.existsSync(stateFile)) return res.json(null)
  res.type('application/json').send(fs.readFileSync(stateFile))
})

app.post('/api/state', express.json({ limit: '20mb' }), async (req, res) => {
  try {
    const result = await enqueueWrite(() => {
      const nextState = req.body
      const currentRev = fs.existsSync(stateFile)
        ? JSON.parse(fs.readFileSync(stateFile, 'utf8')).rev
        : 0
      if (nextState.rev !== currentRev) {
        const err = new Error('Another tab saved changes. Reload before editing.')
        err.status = 409
        throw err
      }
      nextState.rev += 1
      const tmp = stateFile + '.tmp'
      fs.writeFileSync(tmp, JSON.stringify(nextState), 'utf8')
      fs.renameSync(tmp, stateFile)
      return nextState.rev
    })
    res.send(String(result))
  } catch (err) {
    res.status(err.status || 500).send(err.message)
  }
})

app.get('/api/files/:name', (req, res) => {
  const { name } = req.params
  if (/^[a-f0-9]{32}\.pdf$/.test(name)) {
    const p = path.join(dataDir, name)
    if (fs.existsSync(p)) return res.sendFile(p)
  }
  if (/^sample\d+\.pdf$/.test(name)) {
    for (const dir of [distDir, publicDir, webDir]) {
      const p = path.join(dir, name)
      if (fs.existsSync(p)) return res.sendFile(p)
    }
  }
  res.status(404).send('File unavailable')
})

app.post('/api/master', express.raw({ type: () => true, limit: '150mb' }), (req, res) => {
  const body = req.body
  if (!Buffer.isBuffer(body) || !body.subarray(0, 1024).includes('%PDF-')) {
    return res.status(400).send('Invalid PDF file')
  }
  const id = crypto.randomUUID().replaceAll('-', '') + '.pdf'
  fs.writeFileSync(path.join(dataDir, id), body)
  res.send(id)
})

app.delete('/api/master/:name', (req, res) => {
  const { name } = req.params
  if (!/^[a-f0-9]{32}\.pdf$/.test(name)) {
    return res.json({ ok: true, deleted: false })
  }
  const p = path.join(dataDir, name)
  if (fs.existsSync(p)) {
    fs.unlinkSync(p)
    return res.json({ ok: true, deleted: true })
  }
  res.json({ ok: true, deleted: false })
})

app.post('/api/batch', (_req, res) => {
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}-` +
    crypto.randomBytes(3).toString('hex')
  fs.mkdirSync(path.join(outDir, stamp), { recursive: true })
  res.send(stamp)
})

app.post('/api/batch/:folder/pdf', express.raw({ type: () => true, limit: '150mb' }), (req, res) => {
  const { folder } = req.params
  const filename = req.query.filename || req.headers['x-filename']
  if (!/^\d{8}-\d{6}-[a-f0-9]{6}$/.test(folder)) {
    return res.status(400).send('Invalid batch folder')
  }
  if (typeof filename !== 'string' || !/^[\p{L}\p{M}\p{N}_-]{1,80}\.pdf$/u.test(filename)) {
    return res.status(400).send('Invalid PDF filename')
  }
  const body = req.body
  if (!Buffer.isBuffer(body) || !body.subarray(0, 16).toString('utf8').startsWith('%PDF-')) {
    return res.status(400).send('Invalid document')
  }
  fs.writeFileSync(path.join(outDir, folder, filename), body)
  res.send('ok')
})

app.post('/api/batch/:folder/zip', async (req, res) => {
  const { folder } = req.params
  if (!/^\d{8}-\d{6}-[a-f0-9]{6}$/.test(folder)) {
    return res.status(400).send('Invalid batch folder')
  }
  const folderPath = path.join(outDir, folder)
  if (!fs.existsSync(folderPath)) return res.status(404).send('Batch not found')

  const zipPath = path.join(folderPath, 'Invitations.zip')
  const output = fs.createWriteStream(zipPath)
  const archive = archiver('zip', { store: true })

  output.on('close', () => res.send('ok'))
  archive.on('error', err => res.status(500).send(err.message))
  archive.pipe(output)

  for (const file of fs.readdirSync(folderPath)) {
    if (file.endsWith('.pdf')) {
      archive.file(path.join(folderPath, file), { name: file })
    }
  }
  await archive.finalize()
})

app.get('/api/batches', (_req, res) => {
  const entries = fs.readdirSync(outDir, { withFileTypes: true })
    .filter(d => d.isDirectory() && /^\d{8}-\d{6}-[a-f0-9]{6}$/.test(d.name))
    .sort((a, b) => b.name.localeCompare(a.name))
    .map(d => {
      const files = fs.readdirSync(path.join(outDir, d.name))
      const pdfs = files.filter(f => f.endsWith('.pdf'))
      return {
        folder: d.name,
        pdfCount: pdfs.length,
        pdfs,
        hasZip: files.includes('Invitations.zip')
      }
    })
  res.json(entries)
})

app.get('/api/whatsapp/status', (_req, res) => {
  res.json(wa.getState())
})

app.post('/api/whatsapp/avatars', express.json(), async (req, res) => {
  try {
    res.json(await wa.fetchProfilePictures(req.body?.phones, Boolean(req.body?.force)))
  } catch (err) {
    res.status(400).send(err.message)
  }
})

app.post('/api/whatsapp/accounts', express.json(), async (req, res) => {
  try {
    res.json(await wa.addAccount(req.body?.label))
  } catch (err) {
    res.status(400).send(err.message)
  }
})

app.post('/api/whatsapp/connect', express.json(), async (req, res) => {
  try {
    res.json(await wa.connect(req.body?.accountId))
  } catch (err) {
    res.status(500).send(err.message)
  }
})

app.post('/api/whatsapp/disconnect', express.json(), async (req, res) => {
  try {
    res.json(await wa.disconnect(req.body?.accountId))
  } catch (err) {
    res.status(500).send(err.message)
  }
})

app.post('/api/whatsapp/remove', express.json(), async (req, res) => {
  try {
    res.json(await wa.removeAccount(req.body?.accountId))
  } catch (err) {
    res.status(400).send(err.message)
  }
})

app.post('/api/whatsapp/stop', express.json(), (req, res) => {
  res.json(wa.stopSending(req.body?.accountId))
})

app.post('/api/whatsapp/send', express.json({ limit: '10mb' }), async (req, res) => {
  try {
    res.json(await wa.startSend(req.body))
  } catch (err) {
    res.status(400).send(err.message)
  }
})

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

const port = Number(process.env.PORT || 3000)
const host = process.env.PORT ? '0.0.0.0' : '127.0.0.1'
app.listen(port, host, () => {
  const url = `http://127.0.0.1:${port}`
  console.log(`Invitation Manager running at ${url}`)
  if (!process.env.NO_OPEN && fs.existsSync(distDir)) {
    const cmd = process.platform === 'win32'
      ? `start "" "${url}"`
      : process.platform === 'darwin'
        ? `open "${url}"`
        : `xdg-open "${url}"`
    exec(cmd)
  }
})
