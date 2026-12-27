import { mulberry, hash } from '../lib/rng'

/** A torn-paper bottom edge as a clip-path polygon. Stable for a given seed. */
export function tornEdge(seed: string, steps = 28, depth = 9): string {
  const r = mulberry(hash(seed))
  const pts: string[] = ['0% 0%', '100% 0%']
  for (let i = steps; i >= 0; i--) {
    const x = (i / steps) * 100
    const y = 100 - r() * depth
    pts.push(`${x.toFixed(1)}% ${y.toFixed(1)}%`)
  }
  return `polygon(${pts.join(',')})`
}

export function tiltFor(seed: string, max = 2.4): number {
  const r = mulberry(hash(seed))
  return +((r() - 0.5) * 2 * max).toFixed(2)
}

export function BrandMark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8 20l24 18 24-18v26a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="currentColor" opacity=".9" />
      <path d="M8 20a3 3 0 0 1 3-3h42a3 3 0 0 1 3 3L32 38z" fill="currentColor" opacity=".55" />
      <circle cx="32" cy="38" r="7" fill="#b47b74" />
    </svg>
  )
}

/** Irregular wax blob with an embossed monogram. `broken` shows the two halves after the seal cracks. */
export function WaxSeal({ size = 96, letter = 'DT', className, style }: { size?: number; letter?: string; className?: string; style?: React.CSSProperties }) {
  const id = `wax-${letter}-${size}`
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#d99087" />
          <stop offset=".5" stopColor="#b47b74" />
          <stop offset="1" stopColor="#7d4a45" />
        </radialGradient>
        <filter id={id + 's'} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#2a140f" floodOpacity=".45" />
        </filter>
      </defs>
      <path
        filter={`url(#${id}s)`}
        fill={`url(#${id})`}
        d="M50 5c7 0 9 6 16 7s14-2 18 4-1 12 3 18 11 9 8 16-10 8-11 15-1 14-9 16-12-5-19-5-12 7-19 5-9-9-9-16-8-8-11-15 4-11 8-17-2-12 3-18 12-2 18-4 8-6 12-6z"
      />
      <circle cx="50" cy="50" r="29" fill="none" stroke="#7d4a45" strokeWidth="1.6" opacity=".7" />
      <circle cx="50" cy="50" r="26.5" fill="none" stroke="#e8aaa1" strokeWidth="1" opacity=".45" />
      <text x="50" y="59" textAnchor="middle" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic" fontWeight="600" fontSize="30" fill="#8a524c" stroke="#e8aaa1" strokeWidth=".5" strokeOpacity=".5">
        {letter}
      </text>
    </svg>
  )
}

export function Stamp({ width = 84, label = 'SOMEDAY', value = '1st', tint = '#b47b74', className, style }: { width?: number; label?: string; value?: string; tint?: string; className?: string; style?: React.CSSProperties }) {
  const h = width * 1.2
  // perforated edge: a row of small circles knocked out with a mask
  const holes: React.JSX.Element[] = []
  const n = 9
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 70 + 5
    holes.push(<circle key={'t' + i} cx={x} cy={4} r={2.4} fill="#000" />)
    holes.push(<circle key={'b' + i} cx={x} cy={80} r={2.4} fill="#000" />)
  }
  for (let i = 0; i <= 11; i++) {
    const y = (i / 11) * 72 + 6
    holes.push(<circle key={'l' + i} cx={4} cy={y} r={2.4} fill="#000" />)
    holes.push(<circle key={'r' + i} cx={76} cy={y} r={2.4} fill="#000" />)
  }
  return (
    <svg className={className} style={style} width={width} height={h} viewBox="0 0 80 96" aria-hidden="true">
      <defs>
        <mask id={'sm' + label}>
          <rect width="80" height="96" fill="#fff" />
          {holes}
        </mask>
      </defs>
      <g mask={`url(#sm${label})`}>
        <rect x="0" y="0" width="80" height="96" fill="#f4ecdc" />
        <rect x="8" y="8" width="64" height="62" fill={tint} opacity=".16" />
        <rect x="8" y="8" width="64" height="62" fill="none" stroke={tint} strokeWidth="1.2" />
        <circle cx="40" cy="30" r="9" fill="#e9c27a" />
        <path d="M8 70 L26 46 L40 60 L52 44 L72 70 Z" fill={tint} opacity=".7" />
        <text x="40" y="84" textAnchor="middle" fontFamily="DM Sans, sans-serif" fontSize="6.5" letterSpacing="1.5" fill="#49382f">
          {label}
        </text>
        <text x="66" y="18" textAnchor="end" fontFamily="Cormorant Garamond, serif" fontStyle="italic" fontWeight="700" fontSize="11" fill="#49382f">
          {value}
        </text>
      </g>
    </svg>
  )
}

export function Postmark({ text, date, size = 120, className, style }: { text: string; date: string; size?: number; className?: string; style?: React.CSSProperties }) {
  const id = 'pm' + hash(text + date)
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="#49382f" opacity=".72">
      <circle cx="60" cy="60" r="46" strokeWidth="2.4" />
      <circle cx="60" cy="60" r="33" strokeWidth="1.2" />
      <path id={id} d="M60 60 m-40 0 a40 40 0 1 1 80 0" stroke="none" />
      <text fontFamily="Special Elite, monospace" fontSize="11" fill="#49382f" stroke="none" letterSpacing="2">
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {text.slice(0, 20)}
        </textPath>
      </text>
      <text x="60" y="58" textAnchor="middle" fontFamily="Special Elite, monospace" fontSize="10" fill="#49382f" stroke="none">
        {date}
      </text>
      <path d="M92 40 q22 6 22 20 M92 52 q22 6 22 20 M92 64 q22 6 22 20" strokeWidth="2.2" />
    </svg>
  )
}
