import { useEffect } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Wordmark } from '@/components/Brand';
import { RequireAuth, useSession } from '@/lib/session';
import { Home } from '@/routes/Home';
import { Search } from '@/routes/Search';
import { TripDetail } from '@/routes/TripDetail';
import { NewTrip } from '@/routes/NewTrip';
import { MyTrips } from '@/routes/MyTrips';
import { Chats } from '@/routes/Chats';
import { Profile } from '@/routes/Profile';
import { SignIn } from '@/routes/SignIn';
import { SignUp } from '@/routes/SignUp';
import { How } from '@/routes/How';
import { SharedTrip } from '@/routes/SharedTrip';
import { firstName } from '@/lib/format';

/**
 * Put every navigation back at the top of its page.
 *
 * Without this the browser keeps the old scroll offset, so clicking a trip from
 * halfway down a board lands you below that trip's own heading and condition
 * reading. Every route in the product was affected.
 */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function SiteHeader() {
  const { me, signOut } = useSession();
  return (
    <header className="nav">
      <div className="container nav__in">
        <Wordmark />
        <nav className="nav__links" aria-label="Main">
          {me ? (
            <>
              <NavLink to="/trips">Your trips</NavLink>
              <NavLink to="/chats">Chats</NavLink>
              <NavLink to="/how">How it works</NavLink>
              <NavLink to="/profile">{firstName(me.name)}</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/how">How it works</NavLink>
              <NavLink to="/signin">Sign in</NavLink>
            </>
          )}
        </nav>
        {me ? (
          <div className="nav__acts">
            <Link className="btn btn--secondary btn--small" to="/trips/new">
              Post a trip
            </Link>
            <button className="linkish" type="button" onClick={signOut}>
              Sign out
            </button>
          </div>
        ) : (
          <div className="nav__acts">
            <Link className="nav__signin" to="/signin">
              Sign in
            </Link>
            <Link className="btn btn--primary btn--small" to="/signup">
              Create account
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

/**
 * The bottom bar, phones only.
 *
 * Signed in, this is a product rather than a page, and the four places someone
 * actually moves between deserve to be one tap apart. Hidden from 48rem up,
 * where the header nav already carries them.
 */
const isSearch = (pathname: string) => pathname === '/' || pathname.startsWith('/search');

function TabBar() {
  const { me } = useSession();
  const { pathname } = useLocation();
  if (!me) return null;
  return (
    <nav className="tabs" aria-label="Sections">
      <NavLink to="/" className={() => (isSearch(pathname) ? 'active' : '')}>
        <Icon d="M11 3.2 2.6 10h2.1v8.8h5v-5.4h2.6v5.4h5V10h2.1Z" />
        Search
      </NavLink>
      <NavLink to="/trips" end>
        <Icon d="M3 5h16v11H3Zm3 11v2m10-2v2M3 11h16" />
        Trips
      </NavLink>
      <NavLink to="/chats">
        <Icon d="M3 4h16v11H9l-6 4Z" />
        Chats
      </NavLink>
      <NavLink to="/profile">
        <Icon d="M11 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 8a8 8 0 0 1 16 0" />
        You
      </NavLink>
    </nav>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 22 22" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function SiteFooter() {
  return (
    <footer className="foot">
      <div className="container">
        <div className="foot__mark">Caravan</div>
        <div className="foot__links">
          <Link to="/how">How it works</Link>
          <Link to="/trips">Your trips</Link>
          <span>Students only, verified by college email</span>
          <span>No payments pass through us</span>
        </div>
      </div>
    </footer>
  );
}

function NotFound() {
  return (
    <section className="container sec">
      <h1>That page is not here</h1>
      <p className="lead">The link may be old, or the trip may have been cancelled.</p>
      <p className="sec__more">
        <Link className="btn btn--primary" to="/">
          Start a new search
        </Link>
      </p>
    </section>
  );
}

export function App() {
  const { me } = useSession();

  return (
    <div className={me ? 'app' : undefined}>
      <ScrollToTop />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/how" element={<How />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/s/:token" element={<SharedTrip />} />
          <Route
            path="/search"
            element={
              <RequireAuth>
                <Search />
              </RequireAuth>
            }
          />
          <Route
            path="/trips"
            element={
              <RequireAuth>
                <MyTrips />
              </RequireAuth>
            }
          />
          <Route
            path="/trips/new"
            element={
              <RequireAuth>
                <NewTrip />
              </RequireAuth>
            }
          />
          <Route
            path="/trips/:tripId"
            element={
              <RequireAuth>
                <TripDetail />
              </RequireAuth>
            }
          />
          <Route
            path="/chats"
            element={
              <RequireAuth>
                <Chats />
              </RequireAuth>
            }
          />
          <Route
            path="/profile"
            element={
              <RequireAuth>
                <Profile />
              </RequireAuth>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <SiteFooter />
      <TabBar />
    </div>
  );
}
