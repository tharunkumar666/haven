import { Link, Route, Routes } from 'react-router-dom';
import { Wordmark } from '@/components/Brand';
import { Home } from '@/routes/Home';

function SiteHeader() {
  return (
    <header className="nav">
      <div className="container nav__in">
        <Wordmark />
        <nav className="nav__links" aria-label="Main">
          <Link to="/trips">Your trips</Link>
          <Link to="/how">How it works</Link>
        </nav>
        <Link className="btn btn--primary btn--small" to="/trips/new">
          Post a trip
        </Link>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="foot">
      <div className="container">
        <div className="foot__mark">Caravan</div>
        <div className="foot__links">
          <Link to="/trips">Your trips</Link>
          <Link to="/how">How it works</Link>
          <span>Students only, verified by college email</span>
          <span>Free, and no payments pass through us</span>
        </div>
      </div>
    </footer>
  );
}

function NotFound() {
  return (
    <section className="container sec">
      <h1>That page is not here</h1>
      <p className="lead">
        The link may be old, or the trip may have been cancelled.
      </p>
      <p style={{ marginTop: 'var(--space-lg)' }}>
        <Link className="btn btn--primary" to="/">
          Back to the board
        </Link>
      </p>
    </section>
  );
}

/** Placeholder until each screen is built, so no route is a dead link. */
function Soon({ title }: { title: string }) {
  return (
    <section className="container sec">
      <h1>{title}</h1>
      <p className="lead">Not built yet.</p>
    </section>
  );
}

export function App() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/how" element={<Soon title="How it works" />} />
          <Route path="/trips" element={<Soon title="Your trips" />} />
          <Route path="/trips/new" element={<Soon title="Post a trip" />} />
          <Route path="/trips/:tripId" element={<Soon title="Trip" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <SiteFooter />
    </>
  );
}
