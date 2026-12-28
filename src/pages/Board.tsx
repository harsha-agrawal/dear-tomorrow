import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Canvas, FabricImage, IText, Textbox, type FabricObject } from 'fabric'
import { Page } from '../components/Shell'
import CraftDrawer, { type Stick } from '../components/CraftDrawer'
import { NOTE_COLOURS, snap, stickerUrl, tapeUrl, wordUrl } from '../lib/craft'
import { emptySpot, isPolaroid, lockCork, metaOf, type Meta } from '../lib/boardMeta'
import { useApp } from '../lib/app'
import { dbAll, dbGet, dbPut, markActivity, useStore } from '../lib/db'
import { buildTemplate, gatherBoardInput, polaroid, recaption, TEMPLATES, W as BW, H as BH } from '../lib/templates'
import { compressImage, downloadBlob, shareOrDownload } from '../lib/image'
import { uid } from '../lib/rng'
import type { Board as BoardDoc, Memory } from '../lib/types'

const FORMATS: Record<BoardDoc['format'], { w: number; h: number }> = {
  portrait: { w: 900, h: 1200 },
  landscape: { w: 1200, h: 800 },
  square: { w: 1000, h: 1000 },
  a3: { w: 840, h: 1188 },
  calendar: { w: 1200, h: 900 },
}

/** What is picked up right now, as the panel needs to show it. */
type Picked = { type: 'polaroid' | 'text' | 'other'; text: string; paper: boolean }
type Snapshot = { state: Record<string, unknown>; bg: string }

/** Vision board editor built on Fabric.js. Boards save to this device (IndexedDB), and to the cloud when signed in. */
export default function Board() {
  const { profile, ready, toast, reduced, saveProfile } = useApp()
  const memories = useStore<Memory>('memories').items
  const { items: boards } = useStore<BoardDoc>('boards')
  const [params, setParams] = useSearchParams()
  const [id, setId] = useState<string>(() => params.get('id') ?? uid())
  const [name, setName] = useState('My vision board')
  const [format, setFormat] = useState<BoardDoc['format']>('portrait')
  const [bg, setBg] = useState('#f5efe6')
  const [dirty, setDirty] = useState(false)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [busy, setBusy] = useState(true)
  const [steps, setSteps] = useState({ undo: false, redo: false })
  const wrap = useRef<HTMLDivElement>(null)
  const el = useRef<HTMLCanvasElement>(null)
  const fab = useRef<Canvas | null>(null)
  const scale = useRef(1)
  const created = useRef(Date.now())
  const fmt = FORMATS[format]
  const loaded = useRef(false)
  const loading = useRef(false) // true while a whole board is being put on the canvas, so that is not taken for an edit
  const bgNow = useRef(bg)
  bgNow.current = bg

  const fit = useCallback(() => {
    const c = fab.current
    const w = wrap.current
    if (!c || !w) return
    const avail = Math.min(Math.floor(w.getBoundingClientRect().width), document.documentElement.clientWidth - 24) - 2
    if (avail < 80) return // not laid out yet; the observer below calls again
    // Beside the tools on a laptop: the whole board must be visible at once. On a phone, fit the width; webviews report odd heights.
    const tall = matchMedia('(min-width: 900px)').matches ? Math.max(380, window.innerHeight - 92) : Infinity
    const s = Math.min(1, avail / fmt.w, tall / fmt.h)
    scale.current = s
    c.setDimensions({ width: Math.round(fmt.w * s), height: Math.round(fmt.h * s) })
    c.setZoom(s)
    c.requestRenderAll()
  }, [fmt.w, fmt.h])

  /* ---------------- undo ---------------- */

  const hist = useRef<{ list: Snapshot[]; at: number; timer: number | undefined }>({ list: [], at: -1, timer: undefined })
  const showSteps = () => setSteps({ undo: hist.current.at > 0, redo: hist.current.at < hist.current.list.length - 1 })
  const record = useCallback(() => {
    const h = hist.current
    window.clearTimeout(h.timer)
    h.timer = undefined
    const c = fab.current
    if (!c) return
    h.list = [...h.list.slice(0, h.at + 1), { state: c.toObject(), bg: bgNow.current }].slice(-30)
    h.at = h.list.length - 1
    showSteps()
  }, [])
  const touched = useCallback(() => {
    if (loading.current) return
    setDirty(true)
    window.clearTimeout(hist.current.timer)
    hist.current.timer = window.setTimeout(record, 350)
  }, [record])

  const showPicked = useCallback(() => {
    const c = fab.current
    const all = c?.getActiveObjects() ?? []
    if (!all.length) return setPicked(null)
    const o = all[0]
    if (all.length > 1) setPicked({ type: 'other', text: '', paper: false })
    else if (isPolaroid(o)) setPicked({ type: 'polaroid', text: metaOf(o)?.caption ?? '', paper: false })
    else if (o instanceof IText && o.text.trim()) setPicked({ type: 'text', text: o.text, paper: !!o.backgroundColor })
    else setPicked({ type: 'other', text: '', paper: false })
  }, [])

  /** Puts a saved state on the canvas without treating it as something the person did. */
  const show = async (json: string | Record<string, unknown>, background: string) => {
    const c = fab.current
    if (!c) return
    loading.current = true
    try {
      c.discardActiveObject()
      await c.loadFromJSON(json)
      if (fab.current !== c) return
      lockCork(c)
      c.backgroundColor = background
      setBg(background)
      c.requestRenderAll()
    } finally {
      loading.current = false
    }
  }
  const step = async (by: 1 | -1) => {
    const h = hist.current
    if (loading.current) return
    if (h.timer !== undefined) record()
    const to = h.list[h.at + by]
    if (!to) return
    h.at += by
    await show(to.state, to.bg)
    setDirty(true)
    showSteps()
  }
  const stepRef = useRef(step)
  stepRef.current = step

  /* ---------------- canvas ---------------- */

  const save = useCallback(async (leaving = false) => {
    const c = fab.current
    if (!c || loading.current) return
    const thumb = c.toDataURL({ format: 'jpeg', quality: 0.75, multiplier: 420 / (fmt.w * scale.current) })
    const doc: BoardDoc = { id, name: name.trim() || 'My vision board', format, background: bg, json: JSON.stringify(c.toJSON()), thumb, createdAt: created.current, updatedAt: Date.now() }
    if (!leaving) setDirty(false)
    try {
      await dbPut('boards', doc)
      await markActivity('board')
    } catch {
      toast('This browser is out of space, so the board could not be saved. Try removing a few photos.')
    }
    if (!leaving && params.get('id') !== id) setParams({ id }, { replace: true })
  }, [id, name, format, bg, fmt.w, params, setParams, toast])
  const leave = useRef<() => void>(() => undefined)
  leave.current = () => {
    if (dirty) void save(true)
  }

  // closing the tab or switching apps within a second of a change must not lose it
  useEffect(() => {
    const h = () => document.visibilityState === 'hidden' && leave.current()
    const go = () => leave.current()
    document.addEventListener('visibilitychange', h)
    window.addEventListener('pagehide', go)
    return () => {
      document.removeEventListener('visibilitychange', h)
      window.removeEventListener('pagehide', go)
    }
  }, [])

  // create the canvas once; load a saved board if one was asked for
  useEffect(() => {
    const c = new Canvas(el.current!, { preserveObjectStacking: true, backgroundColor: bg, selection: matchMedia('(hover: hover)').matches, allowTouchScrolling: true })
    fab.current = c
    c.on('object:added', touched)
    c.on('object:modified', () => { touched(); showPicked() })
    c.on('object:removed', touched)
    c.on('text:changed', () => { touched(); showPicked() })
    c.on('selection:created', showPicked)
    c.on('selection:updated', showPicked)
    c.on('selection:cleared', showPicked)
    let cancelled = false
    void Promise.resolve().then(() => !cancelled && fit())
    return () => {
      cancelled = true
      loaded.current = false
      window.clearTimeout(hist.current.timer)
      leave.current() // keep the last few seconds of work when someone walks away
      fab.current = null
      void c.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const startHistory = () => {
    hist.current.list = []
    hist.current.at = -1
    record()
  }
  const openBoard = async (b: BoardDoc) => {
    setBusy(true)
    setId(b.id)
    setName(b.name)
    setFormat(b.format)
    created.current = b.createdAt
    bgNow.current = b.background
    await show(b.json, b.background)
    setParams({ id: b.id }, { replace: true })
    setDirty(false)
    startHistory()
    setBusy(false)
  }

  // open the requested board, else the latest one, else a first board made from the person's own words
  useEffect(() => {
    if (!ready || loaded.current || !fab.current) return
    loaded.current = true
    void (async () => {
      let b = params.get('id') ? await dbGet<BoardDoc>('boards', params.get('id')!) : undefined
      if (!b) b = (await dbAll<BoardDoc>('boards')).sort((x, y) => y.updatedAt - x.updatedAt)[0]
      if (b) await openBoard(b)
      else await startNew('cork', profile ? `${profile.name}’s board` : undefined)
      fit()
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, profile])

  /** Starts another board. The one that was open is saved first and stays in "Your boards". */
  const startNew = async (what: string, title = 'My vision board') => {
    if (!fab.current) return
    if (dirty) await save()
    setBusy(true)
    const t = what === 'blank' ? { json: '{"version":"7","objects":[]}', background: '#f5efe6' } : await buildTemplate(what, await gatherBoardInput(profile))
    setId(uid())
    setName(title)
    setFormat('portrait')
    created.current = Date.now()
    bgNow.current = t.background
    await show(t.json, t.background)
    startHistory()
    setDirty(true)
    setBusy(false)
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }

  const importRef = useRef<HTMLInputElement>(null)
  /** Bring in a finished vision board (a screenshot or a saved collage) as a new board. It stays an ordinary object, so it can be moved, and words can go on top. */
  const importBoard = async (f: File | undefined) => {
    const c = fab.current
    if (!f || !c) return
    try {
      const im = await FabricImage.fromURL(await compressImage(f, 1800, 0.85))
      await startNew('blank')
      // the empty bars beside a narrower picture take the colour of its own edge
      const probe = document.createElement('canvas')
      probe.width = probe.height = 1
      const g = probe.getContext('2d')!
      g.drawImage(im.getElement() as CanvasImageSource, 0, 0, im.width, im.height, 0, 0, 1, 1)
      const [r, gg, b] = g.getImageData(0, 0, 1, 1).data
      setBg(`rgb(${r},${gg},${b})`)
      im.scale(Math.min(BW / im.width, BH / im.height))
      im.set({ left: BW / 2, top: BH / 2 })
      c.add(im)
      c.setActiveObject(im)
      toast('Your board is in. Add words and stickers on top.')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'This browser could not read that picture.')
    }
  }

  useEffect(() => {
    fit()
    const ro = new ResizeObserver(fit)
    if (wrap.current) ro.observe(wrap.current)
    window.addEventListener('resize', fit)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', fit)
    }
  }, [fit])

  useEffect(() => {
    const c = fab.current
    if (!c) return
    c.backgroundColor = bg
    c.requestRenderAll()
  }, [bg])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return
      const active = fab.current?.getActiveObject()
      if (active && (active as IText).isEditing) return
      if (e.key === 'Delete' || e.key === 'Backspace') removeSelected()
      else if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) {
        e.preventDefault()
        void stepRef.current(e.shiftKey || e.key.toLowerCase() === 'y' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  /* ---------------- adding ---------------- */

  const land = (obj: FabricObject, at?: { x: number; y: number }) => {
    const c = fab.current
    if (!c) return
    const spot = at ?? emptySpot(c.getObjects().filter((o) => o.selectable).map((o) => o.getBoundingRect()), obj.getScaledWidth(), obj.getScaledHeight(), fmt.w, fmt.h)
    obj.set({ left: spot.x, top: spot.y })
    c.add(obj)
    c.setActiveObject(obj)
    snap()
    // a quick drop: it lands slightly large, then settles
    const sx = obj.scaleX
    const sy = obj.scaleY
    if (!reduced) {
      const t0 = performance.now()
      const drop = (t: number) => {
        const p = Math.min(1, Math.max(0, (t - t0) / 220))
        const e = 1 - Math.pow(1 - p, 3)
        obj.set({ scaleX: sx * (1.18 - 0.18 * e), scaleY: sy * (1.18 - 0.18 * e) })
        obj.setCoords()
        c.requestRenderAll()
        if (p < 1) requestAnimationFrame(drop)
      }
      requestAnimationFrame(drop)
    }
    c.requestRenderAll()
  }
  const tilt = (n: number) => (Math.random() - 0.5) * n
  const hand = () => document.fonts.load('44px Caveat').catch(() => undefined)

  const makePolaroid = async (src: string) => {
    await hand()
    const img = await FabricImage.fromURL((await polaroid(src, '', 360, undefined, 'pin')).url)
    img.scaleToWidth(fmt.w * 0.3)
    img.set({ angle: tilt(6), dt: { kind: 'polaroid', caption: '', fix: 'pin' } satisfies Meta } as never)
    return img
  }
  const stick = async (spec: Stick, at?: { x: number; y: number }) => {
    if (spec.kind === 'photo') return land(await makePolaroid(spec.src), at)
    await hand()
    if (spec.kind === 'note') return land(new Textbox(spec.text, { width: 236, fontFamily: 'Caveat', fontSize: spec.text.length > 40 ? 32 : 40, fill: '#3a2d27', backgroundColor: spec.colour, textAlign: 'center', padding: 18, lineHeight: 0.95, angle: tilt(5), shadow: { color: 'rgba(40,25,10,.3)', blur: 8, offsetX: 2, offsetY: 5 } as never }), at)
    const url = spec.kind === 'sticker' ? stickerUrl(spec.id) : spec.kind === 'tape' ? tapeUrl(spec.id) : wordUrl(spec.text, spec.k)
    const img = await FabricImage.fromURL(url)
    img.scaleToWidth(spec.kind === 'sticker' ? fmt.w * 0.16 : spec.kind === 'tape' ? fmt.w * 0.24 : Math.min(fmt.w * 0.36, 60 + spec.text.length * 22))
    img.set({ angle: tilt(12) })
    land(img, at)
  }
  const addFiles = async (files: Iterable<File> | null | undefined, at?: { x: number; y: number }) => {
    const pics = [...(files ?? [])].filter((f) => f.type.startsWith('image/')).slice(0, 12)
    if (!pics.length) return
    setBusy(true)
    let n = 0
    for (const f of pics) {
      try {
        land(await makePolaroid(await compressImage(f, 1000, 0.85)), pics.length === 1 ? at : undefined)
        n++
      } catch (e) {
        toast(e instanceof Error ? e.message : 'One photo could not be read.')
      }
    }
    setBusy(false)
    if (n) toast(n === 1 ? 'Photo added. Write something under it.' : `${n} photos added.`)
  }
  const filesRef = useRef(addFiles)
  filesRef.current = addFiles
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      if (e.clipboardData?.files.length && !/INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName)) void filesRef.current(e.clipboardData.files)
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  }, [])

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const r = el.current?.getBoundingClientRect()
    if (!r) return
    const at = { x: (e.clientX - r.left) / scale.current, y: (e.clientY - r.top) / scale.current }
    if (e.dataTransfer.files.length) return void addFiles(e.dataTransfer.files, at)
    try {
      void stick(JSON.parse(e.dataTransfer.getData('application/x-dear-tomorrow')) as Stick, at)
    } catch {
      /* ignore a drag that is not ours */
    }
  }

  /* ---------------- changing what is picked ---------------- */

  const setPhoto = async (f: File | undefined) => {
    const c = fab.current
    const o = c?.getActiveObject()
    if (!f || !c || !isPolaroid(o)) return
    try {
      const m = metaOf(o)
      await hand()
      const next = await polaroid(await compressImage(f, 1000, 0.85), m?.caption ?? '', o.width - 72, undefined, m?.fix ?? 'none')
      await o.setSrc(next.url)
      o.set({ dt: { kind: 'polaroid', caption: m?.caption ?? '', fix: m?.fix ?? 'none' } satisfies Meta } as never)
      c.requestRenderAll()
      touched()
      toast('Photo changed.')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That photo could not be read.')
    }
  }
  const writeUnder = async (o: FabricImage, caption: string) => {
    const m = metaOf(o)
    await o.setSrc(await recaption(o.getSrc(), caption))
    o.set({ dt: { kind: 'polaroid', caption, fix: m?.fix ?? 'none' } satisfies Meta } as never)
  }
  // Typing repaints the picture, so only the newest words are drawn and never two at a time.
  const wants = useRef<{ o: FabricImage; text: string } | null>(null)
  const writing = useRef(false)
  const setWords = async (text: string) => {
    const c = fab.current
    const o = c?.getActiveObject()
    if (!c || !o) return
    setPicked((p) => p && { ...p, text })
    if (o instanceof IText) {
      o.set({ text })
      o.setCoords()
      c.requestRenderAll()
      touched()
    } else if (isPolaroid(o)) {
      wants.current = { o, text }
      if (writing.current) return
      writing.current = true
      while (wants.current) {
        const w: { o: FabricImage; text: string } = wants.current
        wants.current = null
        await writeUnder(w.o, w.text)
      }
      writing.current = false
      c.requestRenderAll()
      touched()
    }
  }
  const setGoals = async (next: string[], changed?: { from: string; to: string }) => {
    await saveProfile({ dreams: next })
    const c = fab.current
    if (!changed || !c) return
    let n = 0
    for (const o of c.getObjects()) {
      if (o instanceof IText && o.text.trim() === changed.from) o.set({ text: changed.to })
      else if (isPolaroid(o) && metaOf(o)?.caption === changed.from) await writeUnder(o, changed.to)
      else continue
      o.setCoords()
      n++
    }
    if (n) {
      c.requestRenderAll()
      touched()
      showPicked()
    }
    toast(n ? 'Goal changed, on the board too.' : 'Goal changed. Press “Pin it” to put it on the board.')
  }
  const recolour = (css: string) => {
    const c = fab.current
    c?.getActiveObject()?.set({ backgroundColor: css })
    c?.requestRenderAll()
    touched()
  }
  const removeSelected = () => {
    const c = fab.current
    if (!c) return
    c.getActiveObjects().forEach((o) => c.remove(o))
    c.discardActiveObject()
    c.requestRenderAll()
  }
  const copy = async () => {
    const c = fab.current
    const o = c?.getActiveObject()
    if (c && o && c.getActiveObjects().length === 1) land(await o.clone(['dt']))
  }
  const front = () => {
    const c = fab.current
    const o = c?.getActiveObject()
    if (!c || !o) return
    c.bringObjectToFront(o)
    c.requestRenderAll()
    touched()
  }
  const done = () => {
    fab.current?.discardActiveObject()
    fab.current?.requestRenderAll()
  }

  // it saves by itself shortly after each change
  useEffect(() => {
    if (!dirty) return
    const t = window.setTimeout(() => void save(), 500)
    return () => clearTimeout(t)
  }, [dirty, save, steps, picked])

  const picture = async () => {
    const c = fab.current!
    c.discardActiveObject()
    // a small signature so a shared board can be traced back; removed again right after
    const mark = new IText('made with Dear Tomorrow', { fontFamily: 'Caveat', fontSize: 24, fill: 'rgba(60,40,25,.75)', stroke: 'rgba(255,250,240,.7)', strokeWidth: 4, paintFirst: 'stroke', originX: 'right', originY: 'bottom', left: fmt.w - 32, top: fmt.h - 28 })
    loading.current = true
    c.add(mark)
    c.renderAll()
    const url = c.toDataURL({ format: 'png', multiplier: 1.5 / scale.current })
    c.remove(mark)
    loading.current = false
    c.renderAll()
    return (await fetch(url)).blob()
  }
  const file = `${(name || 'my-vision-board').replace(/[^\w-]+/g, '-')}.png`
  const shareBoard = async () => {
    const r = await shareOrDownload(await picture(), file, 'My vision board, made in Dear Tomorrow')
    toast(r === 'shared' ? 'Shared.' : 'Saved to your downloads.')
  }

  return (
    <Page>
      <div className="bd">
        <div className="bd-left">
          <div className="board-stage" ref={wrap} onDragOver={(e) => e.preventDefault()} onDrop={onDrop} aria-busy={busy}>
            <canvas ref={el} aria-label="Vision board canvas. Use the panel to add, change and remove things." />
          </div>
        </div>

        <div className="bd-right">
          <div className="bd-head paper">
            <h1 className="sr-only">Vision board</h1>
            <input className="bd-title" aria-label="Name of this board" value={name} maxLength={50} onChange={(e) => { setName(e.target.value); setDirty(true) }} />
            <div className="bd-actions">
              <button className="btn line small" onClick={() => void step(-1)} disabled={!steps.undo}>Undo</button>
              <button className="btn line small" onClick={() => void step(1)} disabled={!steps.redo}>Redo</button>
              <button className="btn line small" onClick={() => void picture().then((b) => downloadBlob(b, file))}>Download</button>
              <button className="btn line small" onClick={() => void shareBoard()}>Share</button>
              <span className="bd-help" role="status">{busy ? 'One moment…' : dirty ? 'Saving…' : 'Saved ✓'}</span>
            </div>
          </div>

          {picked ? (
            <section className="bd-pick paper" aria-label="Change what you picked">
              {picked.type !== 'other' && (
                <>
                  <label className="field-label" htmlFor="bd-words">{picked.type === 'polaroid' ? 'Words under this photo' : 'What it says'}</label>
                  <input id="bd-words" className="bd-input" value={picked.text} maxLength={picked.type === 'polaroid' ? 42 : 120} onChange={(e) => void setWords(e.target.value)} placeholder="Write here" />
                </>
              )}
              {picked.paper && (
                <div className="chips" aria-label="Paper colour">
                  {NOTE_COLOURS.map((c) => <button key={c.id} className="swatch" aria-label={c.id} style={{ background: c.css }} onClick={() => recolour(c.css)} />)}
                </div>
              )}
              <div className="bd-actions">
                {picked.type === 'polaroid' && (
                  <label className="btn rose small">
                    Change photo
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void setPhoto(e.target.files?.[0]); e.target.value = '' }} />
                  </label>
                )}
                <button className="btn line small" onClick={() => void copy()}>Copy</button>
                <button className="btn line small" onClick={front}>To front</button>
                <button className="btn line small" onClick={removeSelected}>Delete</button>
                <button className="btn quiet small" onClick={done}>Done</button>
              </div>
            </section>
          ) : (
            <p className="bd-tip paper"><b>Tap any photo or note on the board to change it.</b> Drag to move it, or pull a corner to resize.</p>
          )}

          <CraftDrawer
            goals={profile?.dreams ?? []}
            onGoals={(next, changed) => void setGoals(next, changed)}
            photos={[...(profile?.photos ?? []), ...memories.map((m) => m.photo)]}
            onStick={(sp) => void stick(sp)}
            onFiles={(f) => void addFiles(f)}
          />

          <section className="paper bd-new" aria-label="Start another board">
            <h2 className="serif">Start another board</h2>
            <p className="bd-help">Made from your goals and photos. This one is kept.</p>
            <input ref={importRef} id="board-import" type="file" accept="image/*" hidden onChange={(e) => { void importBoard(e.target.files?.[0]); e.target.value = '' }} />
            <div className="bd-actions">
              {TEMPLATES.map((t) => (
                <button key={t.id} className="btn line small" disabled={busy} onClick={() => void startNew(t.id)} title={t.blurb}>{t.name}</button>
              ))}
              <button className="btn line small" disabled={busy} onClick={() => void startNew('blank')}>Blank</button>
              <button className="btn line small" disabled={busy} onClick={() => importRef.current?.click()}>From a picture</button>
            </div>
            {boards.length > 1 && (
              <>
                <h2 className="serif">Your boards</h2>
                <div className="bd-boards">
                  {[...boards].sort((x, y) => y.createdAt - x.createdAt).map((b) => (
                    <button key={b.id} className={'tpl' + (b.id === id ? ' on' : '')} disabled={busy || b.id === id} onClick={() => void (dirty ? save() : Promise.resolve()).then(() => openBoard(b))}>
                      <span className="tpl-img" style={{ background: b.background }}><img src={b.thumb} alt="" /></span>
                      <span className="bd-help">{b.name}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </Page>
  )
}
