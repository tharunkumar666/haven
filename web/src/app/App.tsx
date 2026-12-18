import { useEffect } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Mark, Wordmark } from '@/components/Brand';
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

/** Every navigation starts at the top of its own page. */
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
              <NavLink to="/trips" end>
                Your trips
              </NavLink>
              <NavLink to="/chats">Chats</NavLink>
              <NavLink to="/profile">{firstName(me.name)}</NavLink>
              <Link className="btn btn--sm" to="/trips/new">
                Post a trip
              </Link>
              <button className="linkish" type="button" onClick={signOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/how">How it works</NavLink>
              <NavLink to="/signin">Sign in</NavLink>
              <Link className="btn btn--sm" to="/signup">
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  const { me } = useSession();
  return (
    <footer className="foot">
      <div className="container foot__in">
        <div>
          <span className="wordmark">
            <Mark /> Haven
          </span>
          <p className="foot__legal">
            Students only, verified by college email. No payments pass through Haven.
          </p>
        </div>
        <div>
          <div className="foot__links">
            <Link to="/how">How it works</Link>
            {me ? <Link to="/trips">Your trips</Link> : null}
            {me ? <Link to="/chats">Chats</Link> : null}
            <a href="tel:112">112</a>
            <a href="tel:1091">1091, the women&rsquo;s helpline</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function NotFound() {
  return (
    <section className="container">
      <div className="head-block">
        <h1>That page is not here</h1>
        <p className="lead">The link may be old, or the trip may have been cancelled.</p>
      </div>
      <p className="mt">
        <Link className="btn btn--primary" to="/">
          Start a new search
        </Link>
      </p>
    </section>
  );
}

export function App() {
  return (
    <>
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
    </>
  );
}
