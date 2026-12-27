import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Canvas, FabricImage, IText, Textbox } from 'fabric'
import { Page } from '../components/Shell'
import CraftDrawer, { type Stick } from '../components/CraftDrawer'
import { snap, stickerUrl, tapeUrl, wordUrl } from '../lib/craft'
import { useApp } from '../lib/app'
import { dbAll, dbGet, dbPut, markActivity, useStore } from '../lib/db'
import { buildTemplate, gatherBoardInput, TEMPLATES, W as BW, H as BH } from '../lib/templates'
import { compressImage, downloadBlob, MAX_UPLOAD_BYTES, shareOrDownload } from '../lib/image'
import { uid } from '../lib/rng'
import type { Board as BoardDoc, Memory } from '../lib/types'

const FORMATS: Record<BoardDoc['format'], { w: number; h: number; label: string }> = {
  portrait: { w: 900, h: 1200, label: 'Portrait' },
  landscape: { w: 1200, h: 800, label: 'Landscape' },
  square: { w: 1000, h: 1000, label: 'Square' },
  a3: { w: 840, h: 1188, label: 'Poster (A3)' },
  calendar: { w: 1200, h: 900, label: 'Wall calendar' },
}

/** Vision board editor built on Fabric.js. Boards save to this device (IndexedDB). */
export default function Board() {
  const { profile, ready, toast, reduced } = useApp()
  const memories = useStore<Memory>('memories').items
  const { items: boards } = useStore<BoardDoc>('boards')
  const [params, setParams] = useSearchParams()
  const [id, setId] = useState<string>(() => params.get('id') ?? uid())
  const [name, setName] = useState('My vision board')
  const [format, setFormat] = useState<BoardDoc['format']>('portrait')
  const [bg, setBg] = useState('#f5efe6')
  const [dirty, setDirty] = useState(false)
  const [selected, setSelected] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const el = useRef<HTMLCanvasElement>(null)
  const fab = useRef<Canvas | null>(null)
  const scale = useRef(1)
  const created = useRef(Date.now())
  const fmt = FORMATS[format]
  const loaded = useRef(false)

  const fit = useCallback(() => {
    const c = fab.current
    const w = wrap.current
    if (!c || !w) return
    const avail = Math.min(Math.floor(w.getBoundingClientRect().width), document.documentElement.clientWidth - 24) - 2
    if (avail < 80) return // not laid out yet; the observer below calls again
    // Fit the width only. Phone webviews and embedded frames report odd heights, and the page can scroll.
    const s = Math.min(1, avail / fmt.w)
    scale.current = s
    c.setDimensions({ width: Math.round(fmt.w * s), height: Math.round(fmt.h * s) })
    c.setZoom(s)
    c.requestRenderAll()
  }, [fmt.w, fmt.h])

  // create the canvas once; load a saved board if one was asked for
  useEffect(() => {
    const c = new Canvas(el.current!, { preserveObjectStacking: true, backgroundColor: bg, selection: true, allowTouchScrolling: true })
    fab.current = c
    const touch = () => setDirty(true)
    c.on('object:added', touch)
    c.on('object:modified', touch)
    c.on('object:removed', touch)
    const sel = () => setSelected(c.getActiveObjects().length > 0)
    c.on('selection:created', sel)
    c.on('selection:updated', sel)
    c.on('selection:cleared', sel)
    let cancelled = false
    void Promise.resolve().then(() => !cancelled && fit())
    return () => {
      cancelled = true
      loaded.current = false
      void c.dispose()
      fab.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openBoard = async (b: BoardDoc) => {
    const c = fab.current
    if (!c) return
    setId(b.id)
    setName(b.name)
    setFormat(b.format)
    setBg(b.background)
    created.current = b.createdAt
    await c.loadFromJSON(b.json)
    c.backgroundColor = b.background
    c.requestRenderAll()
    setParams({ id: b.id }, { replace: true })
    setDirty(false)
  }

  // open the requested board, else the latest one, else a first board made from the person's own words
  useEffect(() => {
    if (!ready || loaded.current || !fab.current) return
    loaded.current = true
    const c = fab.current
    void (async () => {
      let b = params.get('id') ? await dbGet<BoardDoc>('boards', params.get('id')!) : undefined
      if (!b) b = (await dbAll<BoardDoc>('boards')).sort((x, y) => y.updatedAt - x.updatedAt)[0]
      if (b) {
        await openBoard(b)
      } else if (profile) {
        setName(`${profile.name}’s board`)
        await applyTemplate('cork', true)
      }
      if (b) setDirty(false)
      fit()
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, profile])

  const importRef = useRef<HTMLInputElement>(null)
  /** Bring in a finished vision board from the gallery (a screenshot or a saved collage) as the board's picture. It stays an ordinary object, so it can be moved and resized, and words and stickers can go on top. */
  const importBoard = async (f: File | undefined) => {
    const c = fab.current
    if (!f || !c) return
    if (!f.type.startsWith('image/')) return toast('That does not look like a picture.')
    if (f.size > MAX_UPLOAD_BYTES) return toast('That picture is over 12 MB. Please pick a smaller one.')
    try {
      const url = await compressImage(f, 1800, 0.85)
      const im = await FabricImage.fromURL(url)
      const sc = Math.min(BW / im.width!, BH / im.height!)
      // the empty bars beside a narrower picture take the colour of its own edge
      const probe = document.createElement('canvas')
      probe.width = probe.height = 1
      const g = probe.getContext('2d')!
      g.drawImage(im.getElement() as CanvasImageSource, 0, 0, im.width!, im.height!, 0, 0, 1, 1)
      const [r, gg, b] = g.getImageData(0, 0, 1, 1).data
      c.clear()
      const bgc = `rgb(${r},${gg},${b})`
      c.backgroundColor = bgc
      setBg(bgc)
      setFormat('portrait')
      im.set({ scaleX: sc, scaleY: sc, left: BW / 2, top: BH / 2 })
      c.add(im)
      c.setActiveObject(im)
      fit()
      c.requestRenderAll()
      setDirty(true)
      toast('Your board is in. Drag a corner to resize, and add words on top.')
    } catch {
      toast('This browser could not read that picture.')
    }
  }

  const applyTemplate = async (tid: string, mark = true) => {
    const c = fab.current
    if (!c) return
    const t = await buildTemplate(tid, await gatherBoardInput(profile))
    await c.loadFromJSON(t.json)
    c.backgroundColor = t.background
    setBg(t.background)
    setFormat('portrait')
    fit()
    c.requestRenderAll()
    if (mark) setDirty(true)
  }

  useEffect(() => {
    fit()
    const ro = new ResizeObserver(fit)
    if (wrap.current) ro.observe(wrap.current)
    return () => ro.disconnect()
  }, [fit])

  useEffect(() => {
    const c = fab.current
    if (!c) return
    c.backgroundColor = bg
    c.requestRenderAll()
  }, [bg])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (/INPUT|TEXTAREA|SELECT/.test(t.tagName)) return
      const c = fab.current
      if (!c) return
      const active = c.getActiveObject()
      if (active && (active as IText).isEditing) return
      if (e.key === 'Delete' || e.key === 'Backspace') removeSelected()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const place = <T extends { set: (o: object) => unknown }>(o: T) => {
    const c = fab.current!
    o.set({ left: fmt.w * (0.15 + Math.random() * 0.4), top: fmt.h * (0.1 + Math.random() * 0.5) })
    c.add(o as never)
    c.setActiveObject(o as never)
    c.requestRenderAll()
  }

  const addText = async (text = 'Write something true', size = 72) => {
    try {
      await document.fonts.load(`${size}px Caveat`)
    } catch {
      /* fallback font */
    }
    const light = bg === '#19232f' || bg === '#3c4a59'
    // a thin halo in the opposite tone keeps words readable over photos and any paper colour
    place(new IText(text, { fontFamily: 'Caveat', fontSize: size, fill: light ? '#f5efe6' : '#49382f', stroke: light ? '#19232f' : '#fbf6ec', strokeWidth: 7, paintFirst: 'stroke', strokeLineJoin: 'round', angle: (Math.random() - 0.5) * 6 }))
  }
  /** Sticks something from the craft drawer onto the board, centred where it was dropped (or in a friendly spot). */
  const stick = async (spec: Stick, at?: { x: number; y: number }) => {
    const c = fab.current
    if (!c) return
    let obj: FabricImage | Textbox
    const wide = fmt.w
    const tilt = (n: number) => (Math.random() - 0.5) * n
    if (spec.kind === 'note') {
      try {
        await document.fonts.load('44px Caveat')
      } catch {
        /* fallback font */
      }
      obj = new Textbox(spec.text, { width: wide * 0.27, fontFamily: 'Caveat', fontSize: 44, fill: '#3a2d27', backgroundColor: spec.colour, padding: 18, lineHeight: 0.95, angle: tilt(8), shadow: { color: 'rgba(40,25,10,.3)', blur: 8, offsetX: 2, offsetY: 5 } as never })
    } else {
      let url: string
      let target: number
      if (spec.kind === 'sticker') {
        url = stickerUrl(spec.id)
        target = wide * 0.2
      } else if (spec.kind === 'tape') {
        url = tapeUrl(spec.id)
        target = wide * 0.26
      } else if (spec.kind === 'word') {
        try {
          await document.fonts.load('64px Caveat')
        } catch {
          /* fallback font */
        }
        url = wordUrl(spec.text, spec.k)
        target = Math.min(wide * 0.4, 60 + spec.text.length * 26)
      } else {
        url = spec.url
        target = wide * 0.36
      }
      const img = await FabricImage.fromURL(url)
      img.scaleToWidth(target)
      img.set({ angle: tilt(spec.kind === 'tape' ? 24 : spec.kind === 'polaroid' ? 10 : 18) })
      obj = img
    }
    const x = at?.x ?? fmt.w * (0.3 + Math.random() * 0.4)
    const y = at?.y ?? fmt.h * (0.25 + Math.random() * 0.45)
    obj.set({ left: x, top: y })
    c.add(obj as never)
    c.setActiveObject(obj as never)
    snap()
    // a quick drop: it lands slightly large, then settles
    const sx = obj.scaleX ?? 1
    const sy = obj.scaleY ?? 1
    if (!reduced) {
      const t0 = performance.now()
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 260)
        const e = 1 - Math.pow(1 - p, 3)
        obj.set({ scaleX: sx * (1.22 - 0.22 * e), scaleY: sy * (1.22 - 0.22 * e), opacity: Math.min(1, p * 3) })
        c.requestRenderAll()
        if (p < 1) requestAnimationFrame(step)
      }
      obj.set({ opacity: 0 })
      requestAnimationFrame(step)
    }
    c.requestRenderAll()
    setDirty(true)
  }
  const onDrop = (e: React.DragEvent) => {
    const raw = e.dataTransfer.getData('application/x-dear-tomorrow')
    if (!raw) return
    e.preventDefault()
    const r = el.current?.getBoundingClientRect()
    if (!r) return
    try {
      void stick(JSON.parse(raw) as Stick, { x: (e.clientX - r.left) / scale.current, y: (e.clientY - r.top) / scale.current })
    } catch {
      /* ignore a drag that is not ours */
    }
  }
  const removeSelected = () => {
    const c = fab.current
    if (!c) return
    c.getActiveObjects().forEach((o) => c.remove(o))
    c.discardActiveObject()
    c.requestRenderAll()
  }
  const front = () => {
    const c = fab.current
    const o = c?.getActiveObject()
    if (c && o) {
      c.bringObjectToFront(o)
      c.requestRenderAll()
    }
  }

  const save = useCallback(async () => {
    const c = fab.current
    if (!c) return
    const thumb = c.toDataURL({ format: 'jpeg', quality: 0.6, multiplier: 320 / (fmt.w * scale.current) })
    await dbPut('boards', { id, name: name.trim() || 'My vision board', format, background: bg, json: JSON.stringify(c.toJSON()), thumb, createdAt: created.current, updatedAt: Date.now() } satisfies BoardDoc)
    await markActivity('board')
    setDirty(false)
    if (params.get('id') !== id) setParams({ id }, { replace: true })
  }, [id, name, format, bg, fmt.w, params, setParams])

  // gentle autosave once the board has been saved at least once
  useEffect(() => {
    if (!dirty) return
    const t = window.setTimeout(() => void save(), 2500)
    return () => clearTimeout(t)
  }, [dirty, save, params])

  const exportPng = () => {
    const c = fab.current
    if (!c) return
    c.discardActiveObject()
    // a small signature so a shared board can be traced back; removed again right after
    const mark = new IText('made with Dear Tomorrow', { fontFamily: 'Caveat', fontSize: 26, fill: 'rgba(60,40,25,.75)', stroke: 'rgba(255,250,240,.7)', strokeWidth: 4, paintFirst: 'stroke', originX: 'right', originY: 'bottom', left: fmt.w - 40, top: fmt.h - 34 })
    c.add(mark)
    c.renderAll()
    const url = c.toDataURL({ format: 'png', multiplier: 1 / scale.current })
    c.remove(mark)
    c.renderAll()
    void fetch(url)
      .then((r) => r.blob())
      .then((b) => downloadBlob(b, `${(name || 'vision-board').replace(/[^\w-]+/g, '-')}.png`))
  }
  const shareBoard = async () => {
    const c = fab.current
    if (!c) return
    c.discardActiveObject()
    const mark = new IText('made with Dear Tomorrow', { fontFamily: 'Caveat', fontSize: 26, fill: 'rgba(60,40,25,.75)', stroke: 'rgba(255,250,240,.7)', strokeWidth: 4, paintFirst: 'stroke', originX: 'right', originY: 'bottom', left: fmt.w - 40, top: fmt.h - 34 })
    c.add(mark)
    c.renderAll()
    const url = c.toDataURL({ format: 'png', multiplier: 1 / scale.current })
    c.remove(mark)
    c.renderAll()
    const blob = await (await fetch(url)).blob()
    const r = await shareOrDownload(blob, `${(name || 'my-vision-board').replace(/[^\w-]+/g, '-')}.png`, 'My vision board, made in Dear Tomorrow')
    toast(r === 'shared' ? 'Shared.' : 'Saved to your downloads.')
  }
  const newBoard = () => {
    const c = fab.current
    if (!c) return
    c.clear()
    c.backgroundColor = bg
    setId(uid())
    setName('My vision board')
    created.current = Date.now()
    setParams({}, { replace: true })
    setDirty(false)
  }

  return (
    <Page>
      <p className="eyebrow">Vision board</p>
      <h1 className="display page-title" style={{ marginBottom: 0 }}>Your vision board</h1>
      <p className="note">Tap an item to move or resize it. Add more from the tray under the board. It saves by itself.</p>

      <div className="board-stage" ref={wrap} onDragOver={(e) => { if (e.dataTransfer.types.includes('application/x-dear-tomorrow')) e.preventDefault() }} onDrop={onDrop}>
        <canvas ref={el} aria-label="Vision board canvas. Use the buttons below to add and remove items." />
      </div>

      <div className="board-bar paper">
        <button className="btn line small" onClick={() => void addText()}>Add words</button>
        {profile?.dreams.slice(0, 3).map((d, i) => (
          <button key={i} className="btn quiet small" onClick={() => void addText(d, 64)}>+ “{d.length > 18 ? d.slice(0, 18) + '…' : d}”</button>
        ))}
        <span className="spacer" />
        <button className="btn quiet small" onClick={front} disabled={!selected}>Bring forward</button>
        <button className="btn quiet small" onClick={removeSelected} disabled={!selected}>Delete</button>
      </div>

      <CraftDrawer photos={[...(profile?.photos ?? []), ...memories.map((m) => m.photo)]} onStick={(sp) => void stick(sp)} toast={toast} />

      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn rose" onClick={() => void save().then(() => toast('Saved on this device.'))}>{dirty ? 'Save board' : 'Saved ✓'}</button>
        <button className="btn line" onClick={exportPng}>Download image</button>
        <button className="btn line" onClick={() => void shareBoard()}>Share</button>
        <button className="btn quiet" onClick={newBoard}>New board</button>
      </div>
      <p className="note" style={{ textAlign: 'center' }}>Drag to move, drag a corner to resize, double-tap words to edit. Boards stay on this device.</p>
      <h2 className="eyebrow" style={{ marginTop: '1.4rem' }}>Start a new look</h2>
      <p className="note">Pick a style and it is built from your own photos and words. Or bring in a board you already made. This replaces what is on the canvas now.</p>
      <input ref={importRef} id="board-import" type="file" accept="image/*" hidden onChange={(e) => { void importBoard(e.target.files?.[0]); e.target.value = '' }} />
      <div className="row" style={{ justifyContent: 'center' }}>
        {TEMPLATES.map((t) => (
          <button key={t.id} className="btn line small" onClick={() => void applyTemplate(t.id)} title={t.blurb}>{t.name}</button>
        ))}
        <button className="btn rose small" onClick={() => importRef.current?.click()}>Import from my gallery</button>
      </div>

      {boards.length > 1 && (
        <>
          <h2 className="eyebrow" style={{ marginTop: '2rem' }}>Your boards (tap one to switch)</h2>
          <div className="row">
            {[...boards].sort((x, y) => y.updatedAt - x.updatedAt).map((b) => (
              <button key={b.id} className={'tpl' + (b.id === id ? ' on' : '')} style={{ width: 130 }} onClick={() => void (dirty ? save() : Promise.resolve()).then(() => openBoard(b))}>
                <span className="tpl-img" style={{ background: b.background }}><img src={b.thumb} alt="" /></span>
                <span className="note">{b.name}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </Page>
  )
}
