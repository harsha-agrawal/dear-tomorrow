import { Link } from 'react-router-dom'
import { Page } from '../components/Shell'
import { AUTHOR, AUTHOR_URL, ISSUES_URL, LICENSE_URL, REPO_URL } from '../lib/site'

const NEW_ISSUE = (t: string) => `${REPO_URL}/issues/new?template=${t}`

const WAYS = [
  { title: 'Suggest a feature', body: 'Tell us about a room, a ritual or an interaction you wish existed.', cta: 'Open a feature idea', href: NEW_ISSUE('feature_request.yml') },
  { title: 'Design a room theme', body: 'A theme is a set of colours and a mood for one hour of the day. It is a small block of CSS variables.', cta: 'Propose a theme', href: NEW_ISSUE('room_theme.yml'), where: 'src/styles/app.css' },
  { title: 'Make a postcard template', body: 'Add a place, a message or a procedural scene. Most additions are only data in one file.', cta: 'Share a template', href: NEW_ISSUE('postcard_template.yml'), where: 'src/content/postcards.ts' },
  { title: 'Improve an experience', body: 'Smoother fog, more sounds, better accessibility, faster canvases. Pull requests are welcome.', cta: 'Read the guide', href: `${REPO_URL}/blob/main/CONTRIBUTING.md` },
  { title: 'Report a bug', body: 'Something broke or felt wrong on your device? Tell us the browser and what you did.', cta: 'Report it', href: NEW_ISSUE('bug_report.yml') },
]

export default function Community() {
  return (
    <Page narrow>
      <p className="eyebrow">Community</p>
      <h1 className="display page-title">Build a corner of it with us.</h1>
      <p className="lede">Dear Tomorrow is a free, open-source project by <a href={AUTHOR_URL} target="_blank" rel="noreferrer noopener">{AUTHOR}</a>. You do not need a GitHub account to use the site. You need one only to contribute.</p>
      <div className="stack">
        {WAYS.map((w) => (
          <section key={w.title} className="paper magic-card">
            <h2 className="serif" style={{ fontSize: '1.6rem', margin: 0 }}>{w.title}</h2>
            <p>{w.body}</p>
            {w.where && <p className="note">Lives in <code>{w.where}</code></p>}
            <a className="btn line small" href={w.href} target="_blank" rel="noreferrer noopener">{w.cta}</a>
          </section>
        ))}
      </div>
      <p className="note" style={{ marginTop: '1.5rem' }}>
        Everyone is expected to follow the Code of Conduct. The code is MIT licensed; fonts, photos and music keep their own licences. <a href={LICENSE_URL} target="_blank" rel="noreferrer noopener">Read the licence</a> · <a href={ISSUES_URL} target="_blank" rel="noreferrer noopener">All issues</a> · <a href={REPO_URL} target="_blank" rel="noreferrer noopener">★ Star the project</a> · <Link to="/behind-the-magic">How it works</Link>
      </p>
    </Page>
  )
}
