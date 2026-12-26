import pkg from 'whatsapp-web.js'
import QRCode from 'qrcode'
import fs from 'node:fs'
import path from 'node:path'

const { Client, LocalAuth, MessageMedia } = pkg

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

function findBrowserExecutable() {
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean)
  return candidates.find(p => fs.existsSync(p))
}

export class WhatsAppManager {
  constructor(dataDir, outDir) {
    this.dataDir = dataDir
    this.outDir = outDir
    this.historyFile = path.join(dataDir, 'whatsapp-history.json')
    this.accountsFile = path.join(dataDir, 'whatsapp-accounts.json')
    this.avatarsFile = path.join(dataDir, 'whatsapp-avatars.json')
    this.results = this.loadJson(this.historyFile, {})
    this.avatars = this.loadJson(this.avatarsFile, {})
    this.sessions = new Map()

    const savedAccounts = this.loadJson(this.accountsFile, [{ id: 'wa-1', label: 'WhatsApp 1' }])
    const list = Array.isArray(savedAccounts) && savedAccounts.length
      ? savedAccounts
      : [{ id: 'wa-1', label: 'WhatsApp 1' }]
    for (const acc of list) {
      this.sessions.set(acc.id, this.createSessionObject(acc.id, acc.label))
    }
  }

  createSessionObject(id, label) {
    return {
      id,
      label: label || id,
      client: null,
      status: 'disconnected',
      qrDataUrl: null,
      error: null,
      info: null,
      sending: false,
      stopRequested: false,
      progress: { total: 0, completed: 0, sent: 0, failed: 0, currentPhone: null }
    }
  }

  loadJson(file, fallback) {
    try {
      if (fs.existsSync(file)) {
        return JSON.parse(fs.readFileSync(file, 'utf8'))
      }
    } catch {
      // ignore corrupted file
    }
    return fallback
  }

  saveJson(file, data) {
    try {
      const tmp = file + '.tmp'
      fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8')
      fs.renameSync(tmp, file)
    } catch {
      // ignore write errors
    }
  }

  saveAccounts() {
    const list = Array.from(this.sessions.values()).map(s => ({ id: s.id, label: s.label }))
    this.saveJson(this.accountsFile, list)
  }

  saveHistory() {
    this.saveJson(this.historyFile, this.results)
  }

  serializeSession(s) {
    return {
      id: s.id,
      label: s.label,
      status: s.status,
      qrDataUrl: s.qrDataUrl,
      error: s.error,
      info: s.info,
      sending: s.sending,
      progress: s.progress
    }
  }

  getState() {
    return {
      accounts: Array.from(this.sessions.values()).map(s => this.serializeSession(s)),
      results: this.results,
      avatars: this.avatars
    }
  }

  async fetchProfilePictures(phones = [], force = false) {
    const readySession = Array.from(this.sessions.values()).find(s => s.status === 'ready' && s.client)
    if (!readySession) {
      throw new Error('Connect at least one WhatsApp account first to fetch profile pictures.')
    }
    const unique = [...new Set((phones || []).map(p => String(p).replace(/[^\d]/g, '')).filter(Boolean))]
    for (const phone of unique) {
      if (!force && this.avatars[phone]) continue
      try {
        const numberId = await readySession.client.getNumberId(phone)
        const chatId = numberId?._serialized || `${phone}@c.us`
        let url = await readySession.client.getProfilePicUrl(chatId).catch(() => '')
        if (!url) {
          const contact = await readySession.client.getContactById(chatId).catch(() => null)
          if (contact) url = await contact.getProfilePicUrl().catch(() => '')
        }
        if (url && url.startsWith('http')) {
          const imgRes = await fetch(url).catch(() => null)
          if (imgRes && imgRes.ok) {
            const ct = imgRes.headers.get('content-type') || 'image/jpeg'
            const buf = Buffer.from(await imgRes.arrayBuffer())
            this.avatars[phone] = `data:${ct};base64,${buf.toString('base64')}`
          } else {
            this.avatars[phone] = url
          }
        } else {
          this.avatars[phone] = ''
        }
      } catch {
        this.avatars[phone] = ''
      }
    }
    this.saveJson(this.avatarsFile, this.avatars)
    return this.getState()
  }

  async addAccount(label) {
    let idx = this.sessions.size + 1
    while (this.sessions.has(`wa-${idx}`)) idx++
    const id = `wa-${idx}`
    const session = this.createSessionObject(id, (label || '').trim() || `WhatsApp ${idx}`)
    this.sessions.set(id, session)
    this.saveAccounts()
    await this.connect(id)
    return this.getState()
  }

  async connect(accountId) {
    const id = accountId || Array.from(this.sessions.keys())[0]
    const s = this.sessions.get(id)
    if (!s) throw new Error('WhatsApp account not found')

    if (s.client && (s.status === 'connecting' || s.status === 'qr' || s.status === 'ready')) {
      return this.getState()
    }

    s.status = 'connecting'
    s.qrDataUrl = null
    s.error = null
    s.info = null

    const executablePath = findBrowserExecutable()
    const puppeteerOpts = {
      headless: true,
      timeout: 120000,
      protocolTimeout: 120000,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions'
      ]
    }
    if (executablePath) {
      puppeteerOpts.executablePath = executablePath
    }

    const client = new Client({
      authStrategy: new LocalAuth({
        clientId: id,
        dataPath: path.join(this.dataDir, '.wwebjs_auth')
      }),
      authTimeoutMs: 120000,
      qrMaxRetries: 6,
      puppeteer: puppeteerOpts
    })

    client.on('qr', async qr => {
      try {
        s.status = 'qr'
        s.qrDataUrl = await QRCode.toDataURL(qr, { width: 240, margin: 2 })
        s.error = null
      } catch (err) {
        s.error = err.message
      }
    })

    client.on('authenticated', () => {
      s.status = 'connecting'
      s.qrDataUrl = null
      s.error = null
    })

    client.on('ready', () => {
      s.status = 'ready'
      s.qrDataUrl = null
      s.error = null
      s.info = {
        pushname: client.info?.pushname || s.label,
        wid: client.info?.wid?.user || ''
      }
    })

    client.on('auth_failure', msg => {
      s.status = 'error'
      s.qrDataUrl = null
      s.error = `Authentication failed: ${msg}`
    })

    client.on('disconnected', reason => {
      s.status = 'disconnected'
      s.qrDataUrl = null
      s.info = null
      s.sending = false
      if (reason) s.error = `Disconnected: ${reason}`
      s.client = null
    })

    s.client = client
    client.initialize().catch(async err => {
      s.status = 'error'
      s.error = err.message || String(err)
      try {
        await client.destroy()
      } catch {
        // ignore
      }
      s.client = null
    })

    return this.getState()
  }

  async disconnect(accountId) {
    const id = accountId || Array.from(this.sessions.keys())[0]
    const s = this.sessions.get(id)
    if (!s) return this.getState()

    s.stopRequested = true
    s.sending = false
    if (s.client) {
      try {
        await s.client.destroy()
      } catch {
        // ignore destroy errors
      }
      s.client = null
    }
    s.status = 'disconnected'
    s.qrDataUrl = null
    s.info = null
    s.error = null
    return this.getState()
  }

  async removeAccount(accountId) {
    const s = this.sessions.get(accountId)
    if (!s) return this.getState()
    if (this.sessions.size <= 1) {
      throw new Error('Keep at least one WhatsApp account slot.')
    }
    s.stopRequested = true
    s.sending = false
    if (s.client) {
      try {
        await s.client.logout()
      } catch {
        // ignore
      }
      try {
        await s.client.destroy()
      } catch {
        // ignore
      }
    }
    const authFolder = path.join(this.dataDir, '.wwebjs_auth', `session-${accountId}`)
    if (fs.existsSync(authFolder)) {
      try {
        fs.rmSync(authFolder, { recursive: true, force: true })
      } catch {
        // ignore
      }
    }
    this.sessions.delete(accountId)
    this.saveAccounts()
    return this.getState()
  }

  stopSending(accountId) {
    if (accountId && this.sessions.has(accountId)) {
      this.sessions.get(accountId).stopRequested = true
    } else {
      for (const s of this.sessions.values()) s.stopRequested = true
    }
    return this.getState()
  }

  async startSend({ accountId, batchFolder, items, delayMs = 4000 }) {
    const s =
      (accountId && this.sessions.get(accountId)) ||
      Array.from(this.sessions.values()).find(acc => acc.status === 'ready')

    if (!s || s.status !== 'ready' || !s.client) {
      throw new Error('Selected WhatsApp account is not connected. Scan its QR code first.')
    }
    if (s.sending) {
      throw new Error(`${s.info?.pushname || s.label} is already sending messages.`)
    }
    if (!/^\d{8}-\d{6}-[a-f0-9]{6}$/.test(batchFolder)) {
      throw new Error('Invalid batch folder.')
    }
    if (!Array.isArray(items) || !items.length) {
      throw new Error('No guests selected to send.')
    }

    s.sending = true
    s.stopRequested = false
    s.progress = {
      total: items.length,
      completed: 0,
      sent: 0,
      failed: 0,
      currentPhone: null
    }

    for (const item of items) {
      const prev = this.results[item.phone] || {}
      this.results[item.phone] = { ...prev, status: 'pending' }
    }
    this.saveHistory()

      ; (async () => {
        const waitMs = Math.max(1500, Math.min(30000, Number(delayMs) || 4000))
        for (let i = 0; i < items.length; i++) {
          if (s.stopRequested || s.status !== 'ready' || !s.client) break
          const { phone, filename, caption } = items[i]
          const senderWid = s.info?.wid || s.client.info?.wid?.user || ''
          const senderName = s.info?.pushname || s.client.info?.pushname || s.label
          const sentFrom = senderWid ? `+${senderWid}` : s.label
          s.progress.currentPhone = phone
          this.results[phone] = { status: 'sending', sentFrom, sentFromName: senderName, accountId: s.id }

          try {
            if (!/^[\p{L}\p{M}\p{N}_-]{1,80}\.pdf$/u.test(filename)) {
              throw new Error('Invalid PDF filename')
            }
            const pdfPath = path.join(this.outDir, batchFolder, filename)
            if (!fs.existsSync(pdfPath)) {
              throw new Error(`PDF not found: ${filename}`)
            }

            const numberId = await s.client.getNumberId(phone)
            if (!numberId) {
              throw new Error('Phone number is not registered on WhatsApp')
            }

            const media = MessageMedia.fromFilePath(pdfPath)
            media.filename = 'સાહિલ અને ઋષિ - આમંત્રણ.pdf'
            await s.client.sendMessage(numberId._serialized, media, {
              caption: caption || ''
            })

            this.results[phone] = {
              status: 'sent',
              sentFrom,
              sentFromName: senderName,
              accountId: s.id,
              batchFolder,
              filename,
              sentAt: new Date().toISOString()
            }
            s.progress.sent++
          } catch (err) {
            this.results[phone] = {
              status: 'failed',
              sentFrom,
              sentFromName: senderName,
              accountId: s.id,
              batchFolder,
              filename,
              error: err.message || String(err)
            }
            s.progress.failed++
          }

          this.saveHistory()
          s.progress.completed++
          if (i < items.length - 1 && !s.stopRequested) {
            await sleep(waitMs)
          }
        }

        s.progress.currentPhone = null
        s.sending = false
      })()

    return this.getState()
  }
}
