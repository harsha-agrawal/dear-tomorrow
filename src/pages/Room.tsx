import { useMemo, useState, useSyncExternalStore } from 'react'
import { Link, Navigate } from 'react-router-dom'
import SceneCanvas from '../components/SceneCanvas'
import WindowView, { useView } from '../components/WindowView'
import SiteLinks from '../components/SiteLinks'
import roomImg from '../assets/room.jpg'
import { TopBar } from '../components/Shell'
import { useApp } from '../lib/app'
import { useStore } from '../lib/db'
import { dayKey, daysUntil, greeting, longDate, parseDayKey, addDays } from '../lib/dates'
import type { ActivityMark, Board, DiaryEntry, Letter } from '../lib/types'
import WallPicture from '../components/WallPicture'
import HousePlate, { WALLS } from '../components/HousePlate'
import { FEELING, analyse } from '../lib/mood'
import { matchesFeelings } from '../lib/openWhen'

const HELP = [
  { to: '/diary', title: 'Write in your diary', text: 'The notebook. Write whatever you like, pick a mood, add one photo for the day.' },
  { to: '/room', title: 'Hang a picture', text: 'Tap the frame on the wall to choose a picture just for your wall.' },
  { to: '/board', title: 'Your vision board', text: 'The corkboard. Pin photos, words and stickers to it.' },
  { to: '/post-office', title: 'Letters to future me', text: 'The envelope. Seal a letter and it opens on the day you pick.' },
  { to: '/fog', title: 'Let something go', text: 'The window glass. Write on it and watch it fade. It is never saved. Tap the balcony below it to change the view.' },
  { to: '/radio', title: 'Tomorrow FM', text: 'The radio. Soft sound, and a gentle voice if you want one.' },
  { to: '/recap', title: 'Your year', text: 'The calendar. What you wrote, how you felt, and a look a year ahead.' },
]

// The picture is tall. On a laptop it is cropped to the window and desk, and the greeting, nameplate and links move to a panel beside it.
const WIDE = '(min-width: 900px) and (min-aspect-ratio: 1/1)'
const useWide = () =>
  useSyncExternalStore(
    (f) => {
      const mq = matchMedia(WIDE)
      mq.addEventListener('change', f)
      return () => mq.removeEventListener('change', f)
    },
    () => matchMedia(WIDE).matches,
  )

export default function Room() {
  const wide = useWide()
  const { profile, ready, atmos, hour, reduced } = useApp()
  const { items: marks } = useStore<ActivityMark>('activity')
  const { items: letters } = useStore<Letter>('letters')
  const { items: boards } = useStore<Board>('boards')
  const { items: diary } = useStore<DiaryEntry>('diary')
  const [help, setHelp] = useState(false)
  const latest = useMemo(() => [...boards].sort((a, b) => b.updatedAt - a.updatedAt)[0], [boards])

  const today = new Date()
  const todayKey = dayKey(today)
  const wroteToday = diary.some((e) => e.day === todayKey)
  const lastFeel = useMemo(() => {
    const e = [...diary].filter((x) => x.feelings?.length).sort((a, b) => b.createdAt - a.createdAt)[0]
    return e ? FEELING[e.feelings![0]] : undefined
  }, [diary])
  const streak = useMemo(() => analyse(diary, todayKey).currentStreak, [diary, todayKey])
  const wallColours = WALLS.find((w) => w.id === (profile?.wall ?? 'warm'))?.tones ?? WALLS[0].tones
  const recent = useMemo(() => {
    const since = dayKey(addDays(today, -14))
    return new Set(marks.filter((m) => m.day >= since).map((m) => m.day)).size
  }, [marks]) // eslint-disable-line react-hooks/exhaustive-deps
  const leaves = Math.min(8, 2 + recent)
  const recentFeelings = useMemo(() => {
    const e = [...diary].filter((x) => x.feelings?.length).sort((a, b) => b.createdAt - a.createdAt)[0]
    return e && Date.now() - e.createdAt < 3 * 86400000 ? e.feelings : undefined
  }, [diary])
  const ready2open = letters.filter((l) => !l.openedAt && (l.openWhen ? matchesFeelings(l, recentFeelings) : l.openOn <= dayKey(today))).length
  const view = useView()
  const night = view.atmos === 'midnight' || view.atmos === 'blue'
  const [lamp, setLamp] = useState<boolean | null>(null)
  const lampOn = lamp ?? (view.time ? night || view.time === 'golden' : night || hour >= 17 || hour < 6)

  if (ready && !profile) return <Navigate to="/welcome" replace />
  if (!profile) return null

  const meet = profile.meetOn ? parseDayKey(profile.meetOn) : null
  const left = meet ? daysUntil(meet) : null
  const dreams = profile.dreams.slice(0, 3)
  const polaroids = profile.photos.slice(0, 3)

  const name = profile.name
  const pct = (x: number, y: number, w: number, h: number): React.CSSProperties => ({ left: `${(x / 941) * 100}%`, top: `${(y / 1672) * 100}%`, width: `${(w / 941) * 100}%`, height: `${(h / 1672) * 100}%` })
  const customPlate = !!(profile.houseName || profile.motto || (profile.song && (profile.song.title || profile.song.hasFile)))
  const customView = !!(profile.view && (profile.view.place || profile.view.time || profile.view.weather))
  // The picture has the author's own greeting and nameplate painted in. Everyone else gets real ones on top.
  const note = (
    <>
      <p className="hand pic-note-1">
        {greeting(hour)}, {profile.name.charAt(0).toUpperCase() + profile.name.slice(1)}.
      </p>
      <p className="pic-note-2">
        {wroteToday ? (streak > 1 ? `Today's page is saved. ${streak} days in a row.` : "Today's page is saved.") : diary.length ? 'Your diary is open. What will you write today?' : 'Your diary is waiting on the desk.'}
      </p>
    </>
  )
  return (
    <main className={'room pic' + (wide ? ' wide' : '')} data-night={night}>
      <img className="pic-bg" src={roomImg} alt="" aria-hidden="true" />
      <TopBar onDark />
      <div className="room-stage pic-stage">
        <img className="pic-img" src={roomImg} alt="A cosy desk by an open window onto Paris at night, with a lamp, a radio, a diary, letters, a vision board and a calendar for next year." />
        <div className="pic-top" aria-hidden="true" />
        {profile.wall && <div className={'pic-tint tint-' + profile.wall} aria-hidden="true" />}

        {customView && (
          <div className="pic-live" style={pct(365, 462, 307, 458)} aria-hidden="true">
            <SceneCanvas className="win-canvas" seed={'pic' + view.atmos + view.place} skyline={view.place} time={view.time} kind={view.kind} />
          </div>
        )}

        <Link to="/fog" className="spot" style={pct(365, 462, 307, 395)} aria-label="The window. Write on the glass and watch it fade." />
        <WindowView style={pct(365, 790, 307, 60)} />

        <Link to="/board" className="spot" style={pct(11, 474, 184, 310)} aria-label="Your vision board">
          {latest && <img className="pic-thumb" src={latest.thumb} alt="" />}
          <span className="spot-name" aria-hidden="true">Vision board</span>
        </Link>

        <WallPicture style={{ position: 'absolute', ...pct(812, 497, 116, 165), opacity: profile.wallPhoto ? 1 : 0 }} />

        <Link to="/radio" className="spot" style={pct(455, 990, 210, 125)} aria-label="Tomorrow FM, the radio" />
        <Link to="/recap" className="spot" style={pct(762, 995, 160, 130)} aria-label="Your year, a calendar for next year" />
        <Link to="/diary" className={'spot' + (wroteToday ? '' : ' has-news')} style={pct(262, 1155, 390, 175)} aria-label="My diary" />
        <Link to="/post-office" className={'spot' + (ready2open ? ' has-news' : '')} style={pct(650, 1165, 285, 125)} aria-label={ready2open ? 'A letter is ready to open' : 'Letters to future me'} />
        <button type="button" className="spot spot-btn" style={pct(770, 1552, 138, 66)} onClick={() => setHelp((h) => !h)} aria-expanded={help} aria-label="Help" />

        {!wide && !(profile.name === 'Harsha' && wroteToday && streak <= 1) && (
          <div className="pic-note" style={pct(210, 120, 530, 135)}>{note}</div>
        )}

        {!wide && (
          <div className="pic-plate" style={pct(215, 290, 530, 105)}>
            <HousePlate ghost={!customPlate && profile.name === 'Harsha'} />
          </div>
        )}
      </div>
      {wide && (
        <div className="room-side">
          <div className="pic-note">{note}</div>
          <HousePlate />
          <nav className="side-links paper" aria-label="In this room">
            {HELP.filter((h) => h.to !== '/room').map((h) => (
              <Link key={h.to} to={h.to} title={h.text}>{h.title}</Link>
            ))}
          </nav>
        </div>
      )}
      {help && (
        <nav className="help-card paper" aria-label="What you can do">
          {HELP.map((h) => (
            <Link key={h.to + h.title} to={h.to}>
              <b>{h.title}</b>
              <span>{h.text}</span>
            </Link>
          ))}
        </nav>
      )}
      <SiteLinks className="on-room" />
    </main>
  )
}
