import { Link } from 'react-router-dom'
import { Page } from '../components/Shell'
import { REPO_URL } from '../lib/site'

const src = (p: string) => `${REPO_URL}/blob/main/${p}`

const ITEMS: { title: string; to: string; how: string[]; files: string[] }[] = [
  {
    title: 'The envelope',
    to: '/',
    how: [
      'The envelope is plain DOM, CSS and one SVG. A GSAP timeline runs the sequence: the room dims, the envelope moves to the middle, the wax seal trembles and splits into two clipped halves, the flap rotates open in 3D, the letter slides out and unfolds.',
      'If your system asks for reduced motion, the timeline is skipped and you land on the open letter. Skip always works.',
    ],
    files: ['src/pages/Landing.tsx', 'src/styles/landing.css'],
  },
  {
    title: 'The window and its weather',
    to: '/room',
    how: [
      'Everything outside the window is painted on a canvas from code: a sky gradient for the hour, a sun or moon, stars, clouds, a skyline, and particles for rain, snow or falling leaves. Weather quality scales down on slower devices and the loop pauses when the tab is hidden.',
      'The five atmospheres are sets of CSS variables chosen from your local time, so the wall, the light and the sky change together.',
    ],
    files: ['src/lib/weather.ts', 'src/components/SceneCanvas.tsx', 'src/styles/app.css'],
  },
  {
    title: 'The Foggy Window',
    to: '/fog',
    how: [
      'Two canvases sit on top of a rainy scene. A frosted layer is painted once; dragging uses the destination-out blend mode to erase it, and the same frost is redrawn at low opacity every few frames, so fog slowly grows back.',
      'Droplets are small objects. Some slide down and erase a trail behind them. Typed text is written with the same erase brush so it appears as clear glass, then fogs over.',
      'Nothing here touches storage or the network. The words exist only as pixels.',
    ],
    files: ['src/pages/Fog.tsx'],
  },
  {
    title: 'Receipts from the Future',
    to: '/receipts',
    how: [
      'A receipt is generated from a theme and a seed with a seeded random number generator, so the same inputs always make the same receipt. Content comes from a plain data file, not an AI service.',
      'The receipt is drawn straight to a canvas with a zig-zag edge, thermal banding and a barcode from its id. The picture you see is the file you download.',
    ],
    files: ['src/content/receipts.ts', 'src/lib/receiptDraw.ts'],
  },
  {
    title: 'Postcards from Someday',
    to: '/postcards',
    how: [
      'Fronts are painted procedurally: layered ridges, skylines, water, grain and a vignette, so there are no photos to license. Backs are drawn with handwriting, a perforated stamp and a postmark.',
      'The day’s date seeds the card, so you get the same one all day and a new one tomorrow.',
    ],
    files: ['src/lib/scenes.ts', 'src/lib/postcardDraw.ts', 'src/content/postcards.ts'],
  },
  {
    title: 'Tomorrow FM',
    to: '/radio',
    how: [
      'There are no audio files. Rain is filtered white noise, ocean is brown noise with a slow volume swell, the fire crackles with random noise bursts, the train clacks on a steady beat, the forest has chirps made from short pitch sweeps.',
      'Sound only starts after you press a button, and stops when you leave.',
    ],
    files: ['src/lib/audio.ts', 'src/pages/Radio.tsx'],
  },
  {
    title: 'Where your data lives',
    to: '/account',
    how: [
      'Everything is stored in IndexedDB in your own browser, behind a small wrapper that falls back to memory if storage is blocked. You can export a validated JSON backup and restore it by merging or replacing.',
      'Sealed letters are hidden by the interface until their date, but on-device sealing is not encryption. The README and the Post Office page say so plainly.',
    ],
    files: ['src/lib/db.ts', 'docs/ARCHITECTURE.md'],
  },
]

export default function Magic() {
  return (
    <Page narrow>
      <p className="eyebrow">Behind the magic</p>
      <h1 className="display page-title">How the little world works.</h1>
      <p className="lede">Dear Tomorrow is open source and has no hidden servers. Every effect on this site is ordinary code you can read, change and borrow.</p>
      {ITEMS.map((i) => (
        <section key={i.title} className="paper magic-card">
          <h2 className="serif" style={{ fontSize: '1.8rem', margin: 0 }}>{i.title}</h2>
          {i.how.map((p, k) => <p key={k}>{p}</p>)}
          <p className="note">
            {i.files.map((f, k) => (
              <span key={f}>{k > 0 && ' · '}<a href={src(f)} target="_blank" rel="noreferrer noopener"><code>{f}</code></a></span>
            ))}
          </p>
          <Link className="btn line small" to={i.to}>See it</Link>
        </section>
      ))}
      <p>
        Want to change something? <Link to="/community">Here is how to contribute</Link>.
      </p>
    </Page>
  )
}
