import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, HashRouter, Route, Routes, useLocation, Link } from 'react-router-dom'
import { AppProvider } from './lib/app'
import { Loading, Page } from './components/Shell'

const Landing = lazy(() => import('./pages/Landing'))
const Onboarding = lazy(() => import('./pages/Onboarding'))
const Room = lazy(() => import('./pages/Room'))
const Fog = lazy(() => import('./pages/Fog'))
const Receipts = lazy(() => import('./pages/Receipts'))
const Postcards = lazy(() => import('./pages/Postcards'))
const Board = lazy(() => import('./pages/Board'))
const Radio = lazy(() => import('./pages/Radio'))
const Camera = lazy(() => import('./pages/Camera'))
const PostOffice = lazy(() => import('./pages/PostOffice'))
const Diary = lazy(() => import('./pages/Diary'))
const Calendar = lazy(() => import('./pages/Calendar'))
const Sky = lazy(() => import('./pages/Sky'))
const Archive = lazy(() => import('./pages/Archive'))
const Account = lazy(() => import('./pages/Account'))
const Login = lazy(() => import('./pages/Login'))
const Magic = lazy(() => import('./pages/Magic'))
const Recap = lazy(() => import('./pages/Recap'))
const Gift = lazy(() => import('./pages/Gift'))
const Community = lazy(() => import('./pages/Community'))

const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function NotFound() {
  return (
    <Page narrow>
      <h1 className="display page-title">Nothing here yet.</h1>
      <p className="lede">This page has not been written. The rest of the house is open.</p>
      <p>
        <Link className="btn" to="/room">
          Back to the room
        </Link>
      </p>
    </Page>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Router>
        <ScrollTop />
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/welcome" element={<Onboarding />} />
            <Route path="/begin" element={<Onboarding />} />
            <Route path="/gift" element={<Gift />} />
            <Route path="/recap" element={<Recap />} />
            <Route path="/room" element={<Room />} />
            <Route path="/fog" element={<Fog />} />
            <Route path="/receipts" element={<Receipts />} />
            <Route path="/postcards" element={<Postcards />} />
            <Route path="/board" element={<Board />} />
            <Route path="/radio" element={<Radio />} />
            <Route path="/camera" element={<Camera />} />
            <Route path="/post-office" element={<PostOffice />} />
            <Route path="/diary" element={<Diary />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/sky" element={<Sky />} />
            <Route path="/archive" element={<Archive />} />
            <Route path="/account" element={<Account />} />
            <Route path="/login" element={<Login />} />
            <Route path="/behind-the-magic" element={<Magic />} />
            <Route path="/community" element={<Community />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Router>
    </AppProvider>
  )
}
