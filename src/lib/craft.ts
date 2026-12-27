/**
 * The craft drawer: die-cut stickers, washi tapes and paper word-labels, all painted from code (no image files, no
 * licences). Add a sticker by adding an entry to STICKERS; its `draw` paints into a 240 x 240 box.
 */
type G = CanvasRenderingContext2D
const S = 240

const star = (g: G, cx: number, cy: number, r1: number, r2: number, n: number, rot = -Math.PI / 2) => {
  g.beginPath()
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1
    const a = rot + (i * Math.PI) / n
    g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
  }
  g.closePath()
}
const fill = (g: G, c: string) => {
  g.fillStyle = c
  g.fill()
}
const dot = (g: G, x: number, y: number, r: number, c: string) => {
  g.beginPath()
  g.arc(x, y, r, 0, 7)
  fill(g, c)
}

export const STICKERS: { id: string; label: string; draw: (g: G) => void }[] = [
  { id: 'sun', label: 'Sun', draw: (g) => { star(g, 120, 120, 100, 70, 12); fill(g, '#f2b955'); dot(g, 120, 120, 56, '#f7d27a'); dot(g, 104, 110, 5, '#7a4a25'); dot(g, 136, 110, 5, '#7a4a25'); g.strokeStyle = '#7a4a25'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(120, 124, 18, 0.2, Math.PI - 0.2); g.stroke() } },
  { id: 'moon', label: 'Moon', draw: (g) => { g.beginPath(); g.arc(120, 120, 88, 0, 7); fill(g, '#efe0a8'); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(160, 98, 78, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; star(g, 168, 62, 16, 7, 4); fill(g, '#f2b955'); dot(g, 82, 112, 4, '#8a7440') } },
  { id: 'star', label: 'Star', draw: (g) => { star(g, 120, 126, 104, 50, 5); g.lineJoin = 'round'; fill(g, '#f2b955'); g.lineWidth = 8; g.strokeStyle = '#f2b955'; g.stroke() } },
  { id: 'heart', label: 'Heart', draw: (g) => { g.beginPath(); g.moveTo(120, 205); g.bezierCurveTo(10, 130, 30, 30, 120, 82); g.bezierCurveTo(210, 30, 230, 130, 120, 205); fill(g, '#cf6a68'); g.beginPath(); g.ellipse(80, 78, 18, 10, -0.6, 0, 7); fill(g, '#ffffff66') } },
  { id: 'daisy', label: 'Daisy', draw: (g) => { for (let i = 0; i < 10; i++) { g.save(); g.translate(120, 120); g.rotate((i * Math.PI) / 5); g.beginPath(); g.ellipse(0, -64, 20, 46, 0, 0, 7); fill(g, '#fbf6ec'); g.strokeStyle = '#d8cdb6'; g.lineWidth = 2; g.stroke(); g.restore() } dot(g, 120, 120, 30, '#f0b73c'); dot(g, 112, 112, 8, '#f8d57d') } },
  { id: 'leaf', label: 'Leaf', draw: (g) => { g.beginPath(); g.moveTo(40, 200); g.bezierCurveTo(30, 80, 120, 20, 205, 30); g.bezierCurveTo(215, 120, 150, 210, 40, 200); fill(g, '#7f9a6a'); g.strokeStyle = '#4f6a43'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, 200); g.quadraticCurveTo(110, 120, 190, 45); g.stroke() } },
  { id: 'cloud', label: 'Cloud', draw: (g) => { g.beginPath(); g.arc(80, 130, 40, Math.PI * 0.5, Math.PI * 1.5); g.arc(120, 90, 46, Math.PI, Math.PI * 2); g.arc(165, 125, 40, Math.PI * 1.5, Math.PI * 0.5); g.closePath(); fill(g, '#dfe8ee'); g.strokeStyle = '#a9bcc8'; g.lineWidth = 4; g.stroke() } },
  { id: 'rainbow', label: 'Rainbow', draw: (g) => { ['#cf6a68', '#f2b955', '#e8dc8a', '#8fb08a', '#7fa3c0'].forEach((c, i) => { g.beginPath(); g.arc(120, 170, 100 - i * 16, Math.PI, 0); g.lineWidth = 16; g.strokeStyle = c; g.stroke() }) } },
  { id: 'cup', label: 'Coffee', draw: (g) => { g.beginPath(); g.roundRect(46, 80, 110, 100, [6, 6, 40, 40]); fill(g, '#fbf6ec'); g.strokeStyle = '#a58a6a'; g.lineWidth = 5; g.stroke(); g.beginPath(); g.arc(166, 124, 28, -1.2, 1.2); g.lineWidth = 12; g.strokeStyle = '#fbf6ec'; g.stroke(); g.beginPath(); g.ellipse(101, 88, 46, 9, 0, 0, 7); fill(g, '#7a4a25'); g.strokeStyle = '#d8c8b6'; g.lineWidth = 5; g.lineCap = 'round'; for (const x of [80, 104, 128]) { g.beginPath(); g.moveTo(x, 62); g.quadraticCurveTo(x - 12, 44, x, 28); g.stroke() } } },
  { id: 'plane', label: 'Paper plane', draw: (g) => { g.beginPath(); g.moveTo(20, 110); g.lineTo(215, 30); g.lineTo(150, 200); g.lineTo(112, 140); g.closePath(); fill(g, '#fbf6ec'); g.strokeStyle = '#7fa3c0'; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(); g.beginPath(); g.moveTo(112, 140); g.lineTo(215, 30); g.lineTo(100, 168); g.closePath(); fill(g, '#dbe6ee'); g.stroke() } },
  { id: 'camera', label: 'Camera', draw: (g) => { g.beginPath(); g.roundRect(28, 70, 184, 120, 18); fill(g, '#3c4a59'); g.beginPath(); g.roundRect(80, 52, 56, 28, 6); fill(g, '#3c4a59'); dot(g, 120, 130, 44, '#d8c8b6'); dot(g, 120, 130, 32, '#19232f'); dot(g, 110, 120, 9, '#ffffff88'); dot(g, 186, 92, 7, '#cf6a68') } },
  { id: 'cassette', label: 'Cassette', draw: (g) => { g.beginPath(); g.roundRect(20, 54, 200, 134, 12); fill(g, '#cf8f6a'); g.beginPath(); g.roundRect(40, 72, 160, 56, 6); fill(g, '#fbf6ec'); dot(g, 82, 112, 18, '#3c4a59'); dot(g, 158, 112, 18, '#3c4a59'); dot(g, 82, 112, 7, '#fbf6ec'); dot(g, 158, 112, 7, '#fbf6ec'); g.beginPath(); g.moveTo(66, 188); g.lineTo(82, 150); g.lineTo(158, 150); g.lineTo(174, 188); fill(g, '#a96f4e') } },
  { id: 'butterfly', label: 'Butterfly', draw: (g) => { for (const m of [1, -1]) { g.save(); g.translate(120, 120); g.scale(m, 1); g.beginPath(); g.ellipse(52, -34, 50, 38, -0.5, 0, 7); fill(g, '#8aa7c9'); g.beginPath(); g.ellipse(42, 46, 36, 28, 0.6, 0, 7); fill(g, '#d99aa2'); dot(g, 56, -36, 10, '#fbf6ec'); g.restore() } g.beginPath(); g.roundRect(114, 70, 12, 100, 6); fill(g, '#3c3128') } },
  { id: 'shell', label: 'Shell', draw: (g) => { g.beginPath(); g.moveTo(120, 205); g.bezierCurveTo(10, 150, 20, 40, 120, 36); g.bezierCurveTo(220, 40, 230, 150, 120, 205); fill(g, '#efc9b4'); g.strokeStyle = '#c99b82'; g.lineWidth = 6; for (const x of [-60, -30, 0, 30, 60]) { g.beginPath(); g.moveTo(120, 205); g.quadraticCurveTo(120 + x * 1.4, 120, 120 + x * 1.5, 52); g.stroke() } } },
  { id: 'sparkle', label: 'Sparkle', draw: (g) => { star(g, 120, 120, 104, 22, 4); fill(g, '#f7e08a'); star(g, 188, 50, 30, 7, 4); fill(g, '#f2b955'); star(g, 54, 184, 24, 6, 4); fill(g, '#fbf0c0') } },
]

const cache = new Map<string, string>()

/** A die-cut sticker: the picture with a white paper edge and a little shadow, as a transparent PNG data URL. */
export function stickerUrl(id: string): string {
  const key = 's:' + id
  const hit = cache.get(key)
  if (hit) return hit
  const def = STICKERS.find((s) => s.id === id) ?? STICKERS[0]
  const art = document.createElement('canvas')
  art.width = art.height = S
  def.draw(art.getContext('2d')!)
  const sil = document.createElement('canvas')
  sil.width = sil.height = S
  const sg = sil.getContext('2d')!
  sg.drawImage(art, 0, 0)
  sg.globalCompositeOperation = 'source-in'
  sg.fillStyle = '#fffdf8'
  sg.fillRect(0, 0, S, S)
  const out = document.createElement('canvas')
  out.width = out.height = S + 40
  const g = out.getContext('2d')!
  g.shadowColor = 'rgba(30,18,8,.35)'
  g.shadowBlur = 8
  g.shadowOffsetY = 4
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2
    g.drawImage(sil, 20 + Math.cos(a) * 9, 20 + Math.sin(a) * 9)
  }
  g.shadowColor = 'transparent'
  g.drawImage(art, 20, 20)
  const url = out.toDataURL('image/png')
  cache.set(key, url)
  return url
}

export const WORDS = ['someday', 'soon', 'yes!', 'breathe', 'I did it', 'keep going', 'dream big', 'home']
const PAPERS = ['#f1dd9a', '#efc3bb', '#c9d6bd', '#cbd9e6', '#f7f0e2', '#e4c9a6']

/** A hand-lettered paper label. */
export function wordUrl(text: string, k: number): string {
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  g.font = '64px Caveat, cursive'
  const w = Math.ceil(g.measureText(text).width) + 70
  c.width = w + 30
  c.height = 130
  const h = c.getContext('2d')!
  h.shadowColor = 'rgba(30,18,8,.3)'
  h.shadowBlur = 8
  h.shadowOffsetY = 4
  h.fillStyle = PAPERS[k % PAPERS.length]
  h.beginPath()
  h.roundRect(15, 15, w, 90, 3)
  h.fill()
  h.shadowColor = 'transparent'
  h.fillStyle = '#3a2d27'
  h.font = '64px Caveat, cursive'
  h.textAlign = 'center'
  h.fillText(text, 15 + w / 2, 80)
  return c.toDataURL('image/png')
}

export const TAPES: { id: string; label: string; paint: (g: G, w: number, h: number) => void }[] = [
  { id: 'rose', label: 'Rose stripes', paint: (g, w, h) => { g.fillStyle = 'rgba(214,150,146,.82)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.35)'; for (let x = -h; x < w; x += 18) { g.save(); g.translate(x, 0); g.rotate(0.6); g.fillRect(0, -10, 7, h * 2); g.restore() } } },
  { id: 'sage', label: 'Sage dots', paint: (g, w, h) => { g.fillStyle = 'rgba(146,156,131,.85)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.55)'; for (let x = 10; x < w; x += 22) for (const y of [h * 0.3, h * 0.7]) { g.beginPath(); g.arc(x + (y > h / 2 ? 11 : 0), y, 3.5, 0, 7); g.fill() } } },
  { id: 'blue', label: 'Blue check', paint: (g, w, h) => { g.fillStyle = 'rgba(143,170,198,.85)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.4)'; for (let x = 0; x < w; x += 20) for (let y = 0; y < h; y += 20) if (((x + y) / 20) % 2 === 0) g.fillRect(x, y, 10, 10) } },
  { id: 'kraft', label: 'Kraft', paint: (g, w, h) => { g.fillStyle = 'rgba(205,170,120,.88)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,80,40,.12)'; for (let i = 0; i < 220; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 1) } },
  { id: 'gold', label: 'Gold foil', paint: (g, w, h) => { const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, '#e9cd85'); l.addColorStop(0.5, '#f8ebb8'); l.addColorStop(1, '#d4b062'); g.fillStyle = l; g.globalAlpha = 0.9; g.fillRect(0, 0, w, h) } },
  { id: 'cream', label: 'Plain cream', paint: (g, w, h) => { g.fillStyle = 'rgba(240,228,200,.85)'; g.fillRect(0, 0, w, h) } },
]

export function tapeUrl(id: string): string {
  const def = TAPES.find((t) => t.id === id) ?? TAPES[0]
  const w = 220
  const h = 54
  const c = document.createElement('canvas')
  c.width = w + 20
  c.height = h + 20
  const g = c.getContext('2d')!
  g.shadowColor = 'rgba(0,0,0,.2)'
  g.shadowBlur = 4
  g.shadowOffsetY = 2
  g.save()
  g.translate(10, 10)
  g.beginPath()
  g.moveTo(0, 0)
  for (let y = 0; y <= h; y += 6) g.lineTo(y % 12 ? 4 : 0, y)
  g.lineTo(0, h)
  g.lineTo(w, h)
  for (let y = h; y >= 0; y -= 6) g.lineTo(y % 12 ? w - 4 : w, y)
  g.closePath()
  g.clip()
  g.shadowColor = 'transparent'
  def.paint(g, w, h)
  g.restore()
  return c.toDataURL('image/png')
}

export const NOTE_COLOURS = [
  { id: 'butter', css: '#f1dd9a' },
  { id: 'blush', css: '#efc3bb' },
  { id: 'sage', css: '#c9d6bd' },
  { id: 'sky', css: '#cbd9e6' },
  { id: 'cream', css: '#f7f0e2' },
]

/** A tiny paper "tick" for sticking something down. Only ever called from a click or drop. */
let ctx: AudioContext | null = null
export function snap() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const n = ctx.sampleRate * 0.07
    const buf = ctx.createBuffer(1, n, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.16))
    const src = ctx.createBufferSource()
    src.buffer = buf
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 1800
    const gain = ctx.createGain()
    gain.gain.value = 0.25
    src.connect(f).connect(gain).connect(ctx.destination)
    src.start()
  } catch {
    /* sound is optional */
  }
}
