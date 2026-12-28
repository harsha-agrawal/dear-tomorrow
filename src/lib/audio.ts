/**
 * Tomorrow FM: an ambient mixer synthesised live with the Web Audio API.
 * No audio files, no streaming, no third-party music, so there is nothing to license and nothing to download.
 * Audio only starts from a user gesture (see pages/Radio.tsx).
 */
export const LAYERS = [
  { id: 'rain', label: 'Rain on glass' },
  { id: 'ocean', label: 'Distant ocean' },
  { id: 'fire', label: 'Fireplace' },
  { id: 'cafe', label: 'Quiet café' },
  { id: 'train', label: 'Night train' },
  { id: 'forest', label: 'Forest morning' },
] as const
export type LayerId = (typeof LAYERS)[number]['id']
export type Levels = Record<LayerId, number>

export const STATIONS: { id: string; name: string; note: string; levels: Partial<Levels> }[] = [
  { id: 'study', name: 'Study Room', note: 'rain and a café', levels: { rain: 0.5, cafe: 0.4 } },
  { id: 'sleep', name: 'Slow Sleep', note: 'ocean, far away', levels: { ocean: 0.6, rain: 0.15 } },
  { id: 'morning', name: 'First Light', note: 'forest and a kettle of quiet', levels: { forest: 0.6 } },
  { id: 'night', name: 'Night Train', note: 'rails and fire', levels: { train: 0.5, fire: 0.3 } },
]

export const ZERO: Levels = { rain: 0, ocean: 0, fire: 0, cafe: 0, train: 0, forest: 0 }

type Ctx = AudioContext

function noiseBuffer(ctx: Ctx, kind: 'white' | 'brown' | 'pink', seconds = 4): AudioBuffer {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  let b0 = 0,
    b1 = 0,
    b2 = 0
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1
    if (kind === 'white') d[i] = w
    else if (kind === 'brown') {
      last = (last + 0.02 * w) / 1.02
      d[i] = last * 3.5
    } else {
      b0 = 0.99765 * b0 + w * 0.099
      b1 = 0.963 * b1 + w * 0.2965
      b2 = 0.57 * b2 + w * 1.0526
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.25
    }
  }
  return buf
}

/**
 * iPhones keep Web Audio silent while the ring/silent switch is on, unless the page asks for "playback" audio.
 * Safari 16.4+ has navigator.audioSession for that. For older ones, playing a silent <audio> element does the same.
 */
let unlocked = false
function unlockPlayback() {
  try {
    const nav = navigator as unknown as { audioSession?: { type: string } }
    if (nav.audioSession) nav.audioSession.type = 'playback'
    if (unlocked) return
    unlocked = true
    const n = 2000
    const buf = new ArrayBuffer(44 + n * 2)
    const v = new DataView(buf)
    const w = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true)
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true)
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true)
    const a = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })))
    a.loop = true
    a.volume = 0.01
    void a.play().catch(() => undefined)
  } catch {
    /* best effort */
  }
}

export class Mixer {
  private ctx: Ctx | null = null
  private master!: GainNode
  private gains = {} as Record<LayerId, GainNode>
  private timers: number[] = []
  private levels: Levels = { ...ZERO }
  private sources: AudioScheduledSourceNode[] = []

  get running() {
    return !!this.ctx && this.ctx.state === 'running'
  }

  /** Must be called from a click or key press. */
  async start() {
    unlockPlayback()
    if (!this.ctx) this.build()
    await this.ctx!.resume()
    if (this.ctx!.state !== 'running') throw new Error('audio suspended')
    this.chime() // an immediate, audible sign that sound works
  }

  private noise(kind: 'white' | 'brown' | 'pink') {
    const s = this.ctx!.createBufferSource()
    s.buffer = noiseBuffer(this.ctx!, kind)
    s.loop = true
    s.start()
    this.sources.push(s)
    return s
  }

  private build() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AC()
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = 0.8
    const comp = ctx.createDynamicsCompressor()
    // take the sharp top off everything, so nothing hisses
    const warm = ctx.createBiquadFilter()
    warm.type = 'lowpass'
    warm.frequency.value = 4200
    warm.Q.value = 0.5
    this.master.connect(warm).connect(comp).connect(ctx.destination)
    for (const l of LAYERS) {
      const g = ctx.createGain()
      g.gain.value = 0
      g.connect(this.master)
      this.gains[l.id] = g
    }
    const f = (type: BiquadFilterType, freq: number, q = 0.7) => {
      const b = ctx.createBiquadFilter()
      b.type = type
      b.frequency.value = freq
      b.Q.value = q
      return b
    }
    const lfo = (rate: number, depth: number, target: AudioParam) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = rate
      g.gain.value = depth
      o.connect(g).connect(target)
      o.start()
      this.sources.push(o)
    }
    // rain: a low, soft wash that comes and goes; the drops are scheduled below. Bright noise here sounds like static.
    {
      const g = ctx.createGain()
      g.gain.value = 0.6
      lfo(0.07, 0.12, g.gain)
      this.noise('pink').connect(f('highpass', 110)).connect(f('lowpass', 620, 0.5)).connect(f('lowpass', 1100, 0.5)).connect(g).connect(this.gains.rain)
    }
    // ocean: brown noise swelling slowly
    {
      const g = ctx.createGain()
      g.gain.value = 0.55
      lfo(0.09, 0.4, g.gain)
      this.noise('brown').connect(f('lowpass', 700)).connect(g).connect(this.gains.ocean)
    }
    // fire: low rumble, crackle is scheduled below
    this.noise('brown').connect(f('lowpass', 260)).connect(this.gains.fire)
    // café: murmured pink noise
    {
      const g = ctx.createGain()
      g.gain.value = 0.7
      lfo(0.3, 0.2, g.gain)
      this.noise('pink').connect(f('bandpass', 480, 0.7)).connect(f('lowpass', 1200, 0.5)).connect(g).connect(this.gains.cafe)
    }
    // train: rumble, clacks scheduled below
    this.noise('brown').connect(f('lowpass', 180)).connect(this.gains.train)
    // forest: air moving in leaves
    {
      const g = ctx.createGain()
      g.gain.value = 0.35
      lfo(0.11, 0.2, g.gain)
      this.noise('pink').connect(f('highpass', 160)).connect(f('lowpass', 700, 0.5)).connect(f('lowpass', 1300, 0.5)).connect(g).connect(this.gains.forest)
    }
    this.schedule()
  }

  private burst(layer: LayerId, freq: number, q: number, dur: number, vol: number) {
    const ctx = this.ctx!
    const s = ctx.createBufferSource()
    s.buffer = noiseBuffer(ctx, 'white', 1)
    const b = ctx.createBiquadFilter()
    b.type = 'bandpass'
    b.frequency.value = freq
    b.Q.value = q
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, ctx.currentTime)
    g.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
    s.connect(b).connect(g).connect(this.gains[layer])
    s.start()
    s.stop(ctx.currentTime + dur + 0.05)
  }

  private tone(layer: LayerId, f0: number, f1: number, dur: number, vol: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.setValueAtTime(f0, ctx.currentTime)
    o.frequency.exponentialRampToValueAtTime(f1, ctx.currentTime + dur)
    g.gain.setValueAtTime(0, ctx.currentTime)
    g.gain.linearRampToValueAtTime(vol, ctx.currentTime + dur * 0.2)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
    o.connect(g).connect(this.gains[layer])
    o.start()
    o.stop(ctx.currentTime + dur + 0.05)
  }

  private every(fn: () => void, min: number, max: number) {
    const loop = () => {
      fn()
      this.timers.push(window.setTimeout(loop, min + Math.random() * (max - min)))
    }
    this.timers.push(window.setTimeout(loop, min))
  }

  private schedule() {
    // single raindrops: short, round and quiet
    this.every(() => {
      if (this.levels.rain > 0.02) {
        const f = 650 + Math.random() * 900
        this.tone('rain', f, f * 0.6, 0.05 + Math.random() * 0.06, 0.02 + Math.random() * 0.05)
      }
    }, 50, 260)
    this.every(() => {
      if (this.levels.fire > 0.02) this.burst('fire', 800 + Math.random() * 1400, 1.2, 0.03 + Math.random() * 0.05, 0.3 + Math.random() * 0.4)
    }, 140, 700)
    this.every(() => {
      if (this.levels.cafe > 0.02) this.tone('cafe', 1700 + Math.random() * 500, 1650, 0.25, 0.03)
    }, 4000, 11000)
    this.every(() => {
      if (this.levels.train > 0.02) {
        this.burst('train', 520, 1.5, 0.08, 0.6)
        window.setTimeout(() => this.burst('train', 420, 1.5, 0.08, 0.45), 130)
      }
    }, 640, 640)
    this.every(() => {
      if (this.levels.forest > 0.02) {
        const f = 2400 + Math.random() * 1600
        this.tone('forest', f, f * 1.4, 0.18, 0.06)
        window.setTimeout(() => this.tone('forest', f * 1.1, f * 1.5, 0.15, 0.05), 220)
      }
    }, 2500, 8000)
  }

  setLevel(id: LayerId, v: number) {
    this.levels[id] = v
    if (this.ctx) this.gains[id].gain.setTargetAtTime(v * 0.9, this.ctx.currentTime, 0.2)
  }

  setAll(l: Levels) {
    for (const k of Object.keys(l) as LayerId[]) this.setLevel(k, l[k])
  }

  setMaster(v: number) {
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1)
  }

  chime() {
    if (!this.ctx) return
    const ctx = this.ctx
    ;[523.25, 659.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = f
      g.gain.setValueAtTime(0, ctx.currentTime + i * 0.18)
      g.gain.linearRampToValueAtTime(0.12, ctx.currentTime + i * 0.18 + 0.03)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 1.6)
      o.connect(g).connect(this.master)
      o.start(ctx.currentTime + i * 0.18)
      o.stop(ctx.currentTime + i * 0.18 + 1.7)
    })
  }

  async stop() {
    this.timers.forEach(clearTimeout)
    this.timers = []
    this.sources.forEach((s) => {
      try {
        s.stop()
      } catch {
        /* already stopped */
      }
    })
    this.sources = []
    await this.ctx?.close()
    this.ctx = null
    this.levels = { ...ZERO }
  }
}
