import { useMemo } from 'react'
import { hash, mulberry } from '../lib/rng'

/**
 * The room: a wooden desk by an open window, drawn in SVG. Every piece is procedural, nothing is a photo.
 * Coordinates use a 1000 x 1333 box. The wall and floor are drawn far past the box so the scene fills any screen.
 * The window hole is left empty so the live sky canvas shows through it.
 */
export const VB = { w: 1000, h: 1333 }
export const HOLE = { x: 285, y: 115, w: 480, h: 485 }

interface Props {
  wall: [string, string]
  lampOn: boolean
  feelingColour: string | null
  leaves: number
  name: string
  wroteToday: boolean
  reduced: boolean
  year: number
}

const pct = (v: number, of: number) => `${(v / of) * 100}%`
export const box = (x: number, y: number, w: number, h: number) => ({ left: pct(x, VB.w), top: pct(y, VB.h), width: pct(w, VB.w), height: pct(h, VB.h) })

export default function DeskScene({ wall, lampOn, feelingColour, leaves, name, wroteToday, reduced, year }: Props) {
  const grain = useMemo(() => {
    const r = mulberry(hash('desk-grain'))
    return Array.from({ length: 56 }, (_, i) => {
      const t = i / 55
      const x0 = 40 + t * 920 + (r() - 0.5) * 14
      const x1 = -260 + t * 1520 + (r() - 0.5) * 30
      return { d: `M${x0} 745 L${x1} 1078`, o: 0.05 + r() * 0.16, w: 0.8 + r() * 2.2 }
    })
  }, [])
  const cobbles = useMemo(() => {
    const r = mulberry(hash('cobbles'))
    return Array.from({ length: 70 }, () => ({ x: 290 + r() * 470, y: 500 + r() * 90, w: 14 + r() * 24, o: 0.1 + r() * 0.2 }))
  }, [])
  const dust = feelingColour ?? '#c9a56a'
  const lines = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, n: number, seed: string) => {
    const r = mulberry(hash(seed))
    return Array.from({ length: n }, (_, i) => {
      const t = (i + 1) / (n + 1)
      const ax = x0 + (x3 - x0) * t
      const ay = y0 + (y3 - y0) * t
      const bx = x1 + (x2 - x1) * t
      const by = y1 + (y2 - y1) * t
      const len = 0.78 + r() * 0.2
      return `M${ax + (bx - ax) * 0.1} ${ay + (by - ay) * 0.1} L${ax + (bx - ax) * len} ${ay + (by - ay) * len}`
    })
  }
  const leftLines = lines(345, 878, 498, 858, 502, 1000, 350, 1030, 9, 'L')
  const rightLines = lines(510, 858, 668, 876, 682, 1026, 514, 1002, 9, 'R')

  return (
    <svg className="desk-svg" viewBox={`0 0 ${VB.w} ${VB.h}`} preserveAspectRatio="xMidYMax meet" role="img" aria-label="A wooden desk by an open window, with a lamp, a coffee, an open diary, books and a letter">
      <defs>
        <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={wall[0]} />
          <stop offset="1" stopColor={wall[1]} />
        </linearGradient>
        <linearGradient id="woodG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a2a18" />
          <stop offset="0.55" stopColor="#6a4025" />
          <stop offset="1" stopColor="#85572f" />
        </linearGradient>
        <linearGradient id="woodFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a2213" />
          <stop offset="1" stopColor="#24150c" />
        </linearGradient>
        <linearGradient id="curtainG" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b8855f" />
          <stop offset="0.2" stopColor="#e0bb8c" />
          <stop offset="0.4" stopColor="#a97855" />
          <stop offset="0.65" stopColor="#dbb489" />
          <stop offset="0.85" stopColor="#ae7d58" />
          <stop offset="1" stopColor="#d6ac80" />
        </linearGradient>
        <linearGradient id="shadeG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe3ae" />
          <stop offset="1" stopColor="#f0b866" />
        </linearGradient>
        <linearGradient id="pageG" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#efe4cd" />
          <stop offset="0.85" stopColor="#f8f0de" />
          <stop offset="1" stopColor="#d9c9a8" />
        </linearGradient>
        <linearGradient id="pageGR" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#efe4cd" />
          <stop offset="0.85" stopColor="#f8f0de" />
          <stop offset="1" stopColor="#d9c9a8" />
        </linearGradient>
        <radialGradient id="lampGlow" cx="230" cy="540" r="900" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffc47a" stopOpacity="0.9" />
          <stop offset="0.4" stopColor="#ff9f4a" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ff9f4a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="deskPool" cx="230" cy="800" r="520" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffd08a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd08a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="winLight" cx="520" cy="330" r="620" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#bcd4e6" stopOpacity="0.32" />
          <stop offset="1" stopColor="#bcd4e6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="vignette" cx="500" cy="760" r="900" gradientUnits="userSpaceOnUse">
          <stop offset="0.5" stopColor="#0b0605" stopOpacity="0" />
          <stop offset="1" stopColor="#0b0605" stopOpacity="0.5" />
        </radialGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9" /></filter>
        <filter id="soft2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2" /></filter>
        <filter id="grainF" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.14  0 0 0 0 0.1  0 0 0 0.55 0" />
        </filter>
        <clipPath id="holeClip"><rect x={HOLE.x} y={HOLE.y} width={HOLE.w} height={HOLE.h} /></clipPath>
      </defs>

      {/* wall, with a hole where the window looks out */}
      <path d={`M-3000 -3000 H4000 V4000 H-3000 Z M${HOLE.x} ${HOLE.y} H${HOLE.x + HOLE.w} V${HOLE.y + HOLE.h} H${HOLE.x} Z`} fill="url(#wallG)" fillRule="evenodd" />
      <path d="M-3000 -3000 H4000 V4000 H-3000 Z" fill="none" />

      {/* street seen from the balcony: cobbles over the lower part of the view */}
      <g clipPath="url(#holeClip)">
        <rect x={HOLE.x} y="500" width={HOLE.w} height="110" fill="#4a3d38" opacity="0.55" />
        {cobbles.map((c, i) => (
          <rect key={i} x={c.x} y={c.y} width={c.w} height={c.w * 0.38} rx="4" fill="#d7c7b4" opacity={c.o} />
        ))}
      </g>

      {/* balcony railing, iron */}
      <g clipPath="url(#holeClip)" stroke="#17151a" fill="none" strokeLinecap="round">
        <rect x={HOLE.x - 4} y="392" width={HOLE.w + 8} height="11" fill="#17151a" stroke="none" rx="3" />
        <rect x={HOLE.x - 4} y="560" width={HOLE.w + 8} height="9" fill="#17151a" stroke="none" rx="3" />
        {Array.from({ length: 13 }, (_, i) => (
          <line key={i} x1={HOLE.x + 20 + i * 38} y1="403" x2={HOLE.x + 20 + i * 38} y2="560" strokeWidth="5" />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i}>
            <circle cx={HOLE.x + 39 + i * 76} cy="450" r="17" strokeWidth="4" />
            <circle cx={HOLE.x + 39 + i * 76} cy="450" r="6" strokeWidth="3" />
            <path d={`M${HOLE.x + 20 + i * 76} 520 q19 -26 38 0 q19 26 38 0`} strokeWidth="4" />
          </g>
        ))}
      </g>

      {/* window frame and sill */}
      <rect x={HOLE.x - 8} y={HOLE.y - 8} width={HOLE.w + 16} height={HOLE.h + 16} fill="none" stroke="#ece1cf" strokeWidth="16" />
      <rect x={HOLE.x - 16} y={HOLE.y - 16} width={HOLE.w + 32} height={HOLE.h + 32} fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="2" />
      <path d={`M${HOLE.x - 40} ${HOLE.y + HOLE.h + 8} H${HOLE.x + HOLE.w + 40} L${HOLE.x + HOLE.w + 20} ${HOLE.y + HOLE.h + 40} H${HOLE.x - 20} Z`} fill="#e1d4bf" />
      <path d={`M${HOLE.x - 20} ${HOLE.y + HOLE.h + 40} H${HOLE.x + HOLE.w + 20} V${HOLE.y + HOLE.h + 52} H${HOLE.x - 20} Z`} fill="#3a2a22" opacity="0.5" />

      {/* open casement on the right, seen at an angle */}
      <path d="M772 100 L868 58 L868 646 L772 612 Z" fill="#e9decc" stroke="#00000040" strokeWidth="2" />
      <path d="M784 124 L856 92 L856 618 L784 592 Z" fill="#9db6c6" opacity="0.38" />
      <path d="M784 360 L856 352" stroke="#e9decc" strokeWidth="7" />
      <path d="M820 108 L820 605" stroke="#e9decc" strokeWidth="6" />

      <path d="M278 100 L186 58 L186 646 L278 612 Z" fill="#e9decc" stroke="#00000040" strokeWidth="2" />
      <path d="M266 124 L198 92 L198 618 L266 592 Z" fill="#9db6c6" opacity="0.32" />
      <path d="M232 108 L232 605" stroke="#e9decc" strokeWidth="6" />
      <g clipPath="url(#holeClip)">
        <path d="M300 566 H372 L366 596 H306 Z" fill="#b0705a" />
        {[[312, 548], [330, 540], [350, 548], [364, 540], [322, 556], [344, 556]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="9" fill={i % 2 ? '#f0a7b0' : '#e58b9a'} />
        ))}
      </g>

      {/* curtain on the left, sheer */}
      <path d="M205 62 Q250 52 300 66 L296 640 Q250 660 208 640 Z" fill="url(#curtainG)" opacity="0.72" />
      <path d="M205 62 Q250 52 300 66" stroke="#6a5238" strokeWidth="6" fill="none" />

      {/* light from the lamp and from outside, on the wall */}
      <rect x="-3000" y="-3000" width="7000" height="7000" fill="url(#winLight)" style={{ mixBlendMode: 'screen' }} />

      {/* desk */}
      <path d="M-3000 745 H4000 V1085 H-3000 Z" fill="#241712" opacity="0" />
      <path d="M-3000 745 H4000 V1078 H-3000 Z" fill="url(#woodG)" />
      <g stroke="#2d170a" fill="none" strokeLinecap="round">
        {grain.map((g, i) => (
          <path key={i} d={g.d} strokeOpacity={g.o} strokeWidth={g.w} />
        ))}
      </g>
      <path d="M-3000 1078 H4000 V1160 H-3000 Z" fill="url(#woodFront)" />
      <path d="M-3000 1078 H4000" stroke="#c28a54" strokeWidth="3" strokeOpacity="0.7" />
      <rect x="300" y="1096" width="400" height="52" rx="4" fill="#4a2c19" stroke="#2a180c" strokeWidth="2" />
      <circle cx="500" cy="1122" r="9" fill="#d9ad66" stroke="#6b4a1f" strokeWidth="2" />
      <rect x="-3000" y="1160" width="7000" height="600" fill="#150e0b" />
      <rect x="-3000" y="1160" width="7000" height="70" fill="#000" opacity="0.35" filter="url(#soft)" />

      {/* shadows on the desk */}
      <g filter="url(#soft2)" opacity="0.55" fill="#1d0f06">
        <ellipse cx="410" cy="812" rx="86" ry="18" />
        <ellipse cx="230" cy="752" rx="58" ry="12" />
        <path d="M335 1040 L690 1044 L700 1060 L330 1062 Z" />
        <path d="M715 930 L945 934 L955 950 L712 948 Z" />
      </g>

      {/* string lights across the wall */}
      <g>
        <path d="M-40 150 Q120 230 260 170 Q420 100 560 150 Q740 210 900 140 Q980 110 1040 130" stroke="#3a2a1d" strokeWidth="2.5" fill="none" />
        {[[40, 187], [120, 200], [200, 190], [290, 158], [380, 128], [470, 126], [560, 150], [650, 178], [740, 190], [830, 170], [920, 138]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y + 8} r="11" fill="#ffd98a" opacity="0.35" filter="url(#soft2)" />
            <circle cx={x} cy={y + 8} r="4.5" fill="#fff0c4" />
          </g>
        ))}
        {[[925, 118], [830, 150], [452, 104]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y - 16} l4.6 10.5 11.4 1 -8.6 7.6 2.7 11.2 -10.1 -6 -10.1 6 2.7 -11.2 -8.6 -7.6 11.4 -1z`} fill="#ffd98a" opacity="0.95" />
        ))}
      </g>

      {/* ivy on a little shelf, top left */}
      <g>
        <path d="M-6 112 H110 V124 H-6 Z" fill="#6a4630" />
        <path d="M20 66 H78 L72 112 H26 Z" fill="#b9b2a6" />
        {[[30, 50, -30], [50, 38, 0], [70, 52, 30], [40, 66, -50], [62, 68, 50]].map(([x, y, r], i) => (
          <path key={i} d="M0 0 C-14 -10 -14 -28 0 -36 C14 -28 14 -10 0 0Z" fill={i % 2 ? '#3f5b3c' : '#55744a'} transform={`translate(${x} ${y}) rotate(${r})`} />
        ))}
        {[[24, 124, 20], [38, 126, 38], [56, 124, 28], [72, 126, 46]].map(([x, y, l], i) => (
          <g key={i} stroke="#3f5b3c" strokeWidth="2.5" fill="none">
            <path d={`M${x} 112 q${i % 2 ? 6 : -6} ${l / 2} 0 ${l + 14}`} />
            <path d={`M0 0 C-8 -6 -8 -16 0 -22 C8 -16 8 -6 0 0Z`} fill="#55744a" stroke="none" transform={`translate(${x} ${y + l + 16}) rotate(${180 + (i - 2) * 14})`} />
          </g>
        ))}
      </g>

      {/* vase with dried stems, behind the lamp */}
      <g>
        {[
          [78, 700, 40, 470],
          [84, 700, 66, 440],
          [90, 700, 96, 462],
          [96, 700, 122, 490],
          [74, 700, 22, 508],
        ].map(([x0, y0, x1, y1], i) => (
          <g key={i}>
            <path d={`M${x0} ${y0} Q${(x0 + x1) / 2} ${(y0 + y1) / 2 - 20} ${x1} ${y1}`} stroke="#8a6b43" strokeWidth="3" fill="none" />
            {Array.from({ length: 5 }, (_, k) => (
              <ellipse key={k} cx={x1 + (k % 2 ? 6 : -6)} cy={y1 + k * 12} rx="6" ry="12" fill={k % 2 ? '#c4a574' : '#d7bf92'} opacity="0.95" transform={`rotate(${(i - 2) * 9} ${x1} ${y1 + k * 12})`} />
            ))}
          </g>
        ))}
        <path d="M58 612 Q52 700 66 722 H112 Q128 700 118 612 Z" fill="#cfe0e0" opacity="0.5" stroke="#ffffff55" strokeWidth="2" />
      </g>

      {/* lamp */}
      <g>
        <ellipse cx="230" cy="742" rx="52" ry="13" fill="#3b2a18" />
        <ellipse cx="230" cy="738" rx="40" ry="9" fill="#6b4a25" />
        <path d="M223 604 H237 L241 738 H219 Z" fill="#5a3d1c" />
        <path d="M223 604 H229 L231 738 H219 Z" fill="#8a6430" opacity="0.7" />
        <path d="M152 604 H308 L286 480 H174 Z" fill={lampOn ? 'url(#shadeG)' : '#8d7b5c'} />
        <ellipse cx="230" cy="480" rx="56" ry="10" fill={lampOn ? '#fff0cc' : '#7a6a4f'} />
        <ellipse cx="230" cy="604" rx="78" ry="12" fill={lampOn ? '#ffcf86' : '#6f5f45'} opacity="0.95" />
        {lampOn && <circle cx="230" cy="560" r="26" fill="#fff8e0" opacity="0.85" filter="url(#soft2)" />}
      </g>

      {/* two old books with glasses on top, left front */}
      <g>
        <path d="M34 960 L300 944 L306 1006 L40 1024 Z" fill="#5b3a2a" />
        <path d="M40 1024 L306 1006 L306 1018 L40 1036 Z" fill="#e8dcc2" />
        <path d="M60 918 L280 904 L286 952 L66 966 Z" fill="#3e5160" />
        <path d="M66 966 L286 952 L286 962 L66 976 Z" fill="#e8dcc2" />
        <path d="M90 934 H250" stroke="#d9b56a" strokeWidth="3" opacity="0.7" />
        <g stroke="#b88a3a" strokeWidth="4.5" fill="none" strokeLinecap="round">
          <ellipse cx="124" cy="900" rx="28" ry="23" fill="#ffffff22" />
          <ellipse cx="200" cy="894" rx="28" ry="23" fill="#ffffff22" />
          <path d="M152 896 Q162 888 172 894" />
          <path d="M96 904 L60 920" />
          <path d="M228 892 L268 880" />
        </g>
      </g>

      {/* jar candle */}
      <g>
        <path d="M104 712 H150 L146 746 H108 Z" fill="#e9d9b8" opacity="0.8" />
        <ellipse cx="127" cy="712" rx="23" ry="6" fill="#f5e7c8" />
        <ellipse cx="127" cy="700" rx="5" ry="11" fill="#ffd27a" filter="url(#soft2)" />
        <ellipse cx="127" cy="702" rx="2.6" ry="7" fill="#fff6d8" />
      </g>

      {/* coffee on a saucer */}
      <g>
        <ellipse cx="410" cy="800" rx="82" ry="19" fill="#f1ebe0" />
        <ellipse cx="410" cy="797" rx="62" ry="13" fill="#d8cfbf" />
        <path d="M358 742 H462 Q462 788 436 796 H384 Q358 788 358 742 Z" fill="#fbf7ef" />
        <path d="M462 754 Q496 752 492 772 Q488 790 452 786" stroke="#fbf7ef" strokeWidth="9" fill="none" strokeLinecap="round" />
        <ellipse cx="410" cy="742" rx="52" ry="13" fill="#f4eee2" />
        <ellipse cx="410" cy="743" rx="45" ry="10" fill="#4d2c15" />
        <ellipse cx="402" cy="741" rx="20" ry="4" fill="#7d4c26" opacity="0.7" />
        {!reduced && (
          <g className="steam" stroke="#fff6e6" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.55">
            <path d="M392 722 q-14 -26 0 -50 q14 -24 0 -48" />
            <path d="M426 724 q-14 -24 0 -46 q14 -22 0 -44" />
          </g>
        )}
      </g>

      {/* open diary, centre */}
      <g>
        <path d="M330 878 L500 852 L690 876 L706 1042 L506 1018 L340 1048 Z" fill="#6a4429" />
        <path d="M338 872 L500 850 L504 1005 L345 1035 Z" fill="url(#pageG)" />
        <path d="M506 850 L676 870 L690 1032 L510 1007 Z" fill="url(#pageGR)" />
        <path d="M500 850 L506 850 L510 1007 L504 1005 Z" fill="#8a6b43" opacity="0.5" />
        <g stroke="#4b4a58" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.65">
          {leftLines.map((d, i) => (
            <path key={i} d={d} strokeDasharray={i % 3 === 2 ? '40 6 60 8 30 5' : '90 5 30 7 40 4'} />
          ))}
          {wroteToday && rightLines.map((d, i) => <path key={i} d={d} strokeDasharray={i % 2 ? '70 6 30 5 50' : '100 7 25 6'} />)}
        </g>
        <path d="M510 1007 L520 1098 L540 1090 L524 1010 Z" fill={dust} opacity="0.95" />
        <text x="352" y="905" transform="rotate(-6 352 905)" fontFamily="Caveat, cursive" fontSize="26" fill="#3a3550" opacity="0.8">{(name ? `Dear diary,` : 'Dear diary,')}</text>
      </g>

      {/* pen cup and a desk calendar for next year */}
      <g>
        <path d="M698 772 H742 L738 836 H702 Z" fill="#b88a3a" />
        <path d="M698 772 H742 L741 782 H699 Z" fill="#d9ad5c" />
        {[[708, 700], [718, 690], [728, 702], [738, 696]].map(([x, y], i) => (
          <path key={i} d={`M${x} 774 L${x + (i - 1.5) * 3} ${y}`} stroke={['#b0794a', '#7a5a3a', '#c9a066', '#5c4030'][i]} strokeWidth="6" strokeLinecap="round" />
        ))}
        <path d="M762 760 L902 756 L910 856 L766 864 Z" fill="#f3ecdc" />
        <path d="M762 760 L902 756 L903 774 L763 778 Z" fill="#b98477" />
        <g stroke="#6b5a4a" strokeWidth="2" opacity="0.7">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d={`M${766 + i * 11.5} 754 v14`} strokeLinecap="round" />
          ))}
        </g>
        <text x="836" y="820" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="46" fontStyle="italic" fill="#8c4a43">{year}</text>
        <path d="M790 836 Q836 826 882 836" stroke="#929c83" strokeWidth="3" fill="none" />
        <path d="M766 864 L910 856 L916 876 L770 886 Z" fill="#d9ccb2" opacity="0.8" />
      </g>

      {/* loose papers, a letter and a pen */}
      <g>
        <path d="M704 972 L886 948 L934 1040 L722 1064 Z" fill="#ece5d6" />
        <path d="M740 960 L926 952 L944 1030 L752 1046 Z" fill="#f6f1e4" transform="rotate(-3 840 1000)" />
        <g stroke="#6b6a78" strokeWidth="1.6" opacity="0.5">
          {Array.from({ length: 5 }, (_, i) => (
            <path key={i} d={`M${770 + i * 3} ${972 + i * 14} L${900 + i * 4} ${966 + i * 14}`} />
          ))}
        </g>
        <path d="M768 982 L890 974 L896 1038 L772 1046 Z" fill="#efe2c8" stroke="#00000022" strokeWidth="1.5" />
        <path d="M768 982 L830 1014 L890 974" fill="#e6d4b4" stroke="#00000022" strokeWidth="1.5" />
        <circle cx="830" cy="1014" r="12" fill="#b8574e" />
        <circle cx="827" cy="1011" r="4" fill="#d98479" opacity="0.8" />
        <path d="M720 962 L868 1026" stroke="#16151b" strokeWidth="8" strokeLinecap="round" />
        <path d="M838 1012 L866 1025" stroke="#d3a95c" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* plant on the right, grows as the diary does */}
      <g>
        {Array.from({ length: leaves }, (_, k) => {
          const a = -62 + (k * 124) / Math.max(1, leaves - 1)
          return <ellipse key={k} cx="968" cy="918" rx="12" ry="58" fill={k % 2 ? '#5f7358' : '#7a8f6a'} transform={`rotate(${a} 968 975)`} />
        })}
        <path d="M928 972 H1006 L996 1048 H938 Z" fill="#dfe6ef" />
        <path d="M928 972 H1006 L1004 984 H930 Z" fill="#b9c7dc" />
        <path d="M950 996 q16 -12 32 0 q-16 14 -32 0 M956 1022 q10 -8 20 0" stroke="#4a6fa5" strokeWidth="3" fill="none" />
      </g>

      {/* rug under the desk */}
      <path d="M300 1250 H900 L940 1333 H260 Z" fill="#4a2024" opacity="0.9" />
      <path d="M330 1262 H870 L896 1333 H304 Z" fill="none" stroke="#c99a6b" strokeWidth="3" opacity="0.5" />

      {/* the chair, dark in the foreground */}
      <g>
        <path d="M-60 1230 Q-40 1120 70 1112 Q220 1108 262 1170 L282 1340 H-60 Z" fill="#2a1a12" />
        <path d="M-20 1236 Q0 1150 80 1140 Q196 1134 236 1184" stroke="#4a2f20" strokeWidth="10" fill="none" />
        <path d="M40 1150 Q150 1128 250 1180 L262 1290 Q150 1250 60 1296 Z" fill="#dccfb5" />
        <path d="M80 1190 q40 -10 90 14 M70 1230 q50 -8 100 16" stroke="#a85a58" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.8" />
        {[10, 60, 110, 160, 210].map((x) => (
          <path key={x} d={`M${x} 1262 L${x + 6} 1340`} stroke="#4a2f20" strokeWidth="14" />
        ))}
      </g>

      {/* lamp light: pools on the wall and the desk */}
      {lampOn ? (
        <g style={{ mixBlendMode: 'screen' }}>
          <rect x="-3000" y="-3000" width="7000" height="7000" fill="url(#lampGlow)" />
          <rect x="-3000" y="-3000" width="7000" height="7000" fill="url(#deskPool)" />
        </g>
      ) : (
        <rect x="-3000" y="-3000" width="7000" height="7000" fill="#0b0f18" opacity="0.28" />
      )}

      {/* film grain and vignette */}
      <rect x="0" y="0" width={VB.w} height={VB.h} filter="url(#grainF)" opacity="0.2" style={{ mixBlendMode: 'multiply' }} />
      <rect x="-3000" y="-3000" width="7000" height="7000" fill="url(#vignette)" />
    </svg>
  )
}
