import { PDFDocument, degrees } from 'pdf-lib'
import { fetchFileBytes } from '../api.js'
import { plan } from './gujarati.js'

let pdfjsPromise = null
async function getPdfJs() {
  if (!pdfjsPromise) {
    const pdfjsUrl = '/pdf.min.mjs'
    pdfjsPromise = import(/* @vite-ignore */ pdfjsUrl).then(mod => {
      mod.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
      return mod
    })
  }
  return pdfjsPromise
}

export async function renderMasterPage(docItem) {
  const pdfjs = await getPdfJs()
  const data = await fetchFileBytes(docItem.file)
  const pdf = await pdfjs.getDocument({
    data,
    standardFontDataUrl: `${location.origin}/standard_fonts/`,
    wasmUrl: `${location.origin}/wasm/`,
    cMapUrl: `${location.origin}/cmaps/`,
    cMapPacked: true
  }).promise
  try {
    const p = await pdf.getPage(docItem.page)
    const base = p.getViewport({ scale: 1 })
    const vp = p.getViewport({ scale: Math.min(1500 / base.width, 2100 / base.height) })
    const c = document.createElement('canvas')
    c.width = Math.round(vp.width)
    c.height = Math.round(vp.height)
    await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise
    return {
      c,
      w: base.width / (p.userUnit || 1),
      h: base.height / (p.userUnit || 1)
    }
  } finally {
    await pdf.destroy()
  }
}

export async function createLabelCanvas(d, text, w, h) {
  const size = d.size * 4
  const font = `700 ${size}px InviteGujarati, Georgia, serif`
  await document.fonts.load(font, text)
  const c = document.createElement('canvas')
  let ctx = c.getContext('2d')
  ctx.font = font
  c.width = Math.min(10000, Math.ceil(ctx.measureText(text).width + size * 0.5))
  c.height = Math.ceil(size * 1.9)
  ctx = c.getContext('2d')
  ctx.font = font
  ctx.fillStyle = '#743934'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, c.width / 2, c.height / 2, c.width - size * 0.25)
  const scale = Math.min(0.25, (w * 0.95) / c.width, h / c.height)
  const a = c.width * scale
  const b = c.height * scale
  return {
    c,
    a,
    b,
    x: Math.max(0, Math.min(w - a, (w * d.x) / 100 - a / 2)),
    y: Math.max(0, Math.min(h - b, (h * d.y) / 100 - b / 2))
  }
}

export async function generateGuestPdf(docs, guest, cache = new Map()) {
  const doc = await PDFDocument.create()
  for (const d of plan(docs, guest)) {
    if (!cache.has(d.file)) {
      cache.set(d.file, await PDFDocument.load(await fetchFileBytes(d.file)))
    }
    const src = cache.get(d.file)
    const pages = await doc.copyPages(src, src.getPageIndices())
    pages.forEach(p => doc.addPage(p))
    if (!d.text) continue
    const p = pages[d.page - 1]
    const box = p.getCropBox()
    const r = ((p.getRotation().angle % 360) + 360) % 360
    const W = box.width
    const H = box.height
    const m = await createLabelCanvas(d, d.text, r % 180 ? H : W, r % 180 ? W : H)
    const { x, y, a, b } = m
    const [px, py] = {
      0: [x, H - y - b],
      90: [y + b, x],
      180: [W - x, y + b],
      270: [W - y - b, H - x]
    }[r]
    p.drawImage(await doc.embedPng(m.c.toDataURL()), {
      x: box.x + px,
      y: box.y + py,
      width: a,
      height: b,
      rotate: degrees(r)
    })
  }
  if (!doc.getPageCount()) {
    throw new Error(`No PDF selected for ${guest.name}. Add a common PDF or choose a function.`)
  }
  return doc.save()
}
