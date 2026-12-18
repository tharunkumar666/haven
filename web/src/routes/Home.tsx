import { Link } from 'react-router-dom';
import { RouteForm } from '@/features/search/RouteForm';
import { SurveyMap } from '@/components/SurveyMap';
import { VisibilityScale } from '@/components/VisibilityScale';
import { useSession } from '@/lib/session';

/**
 * The home page asks one question and explains what the product does.
 *
 * It fetches nothing and names nobody. Who is travelling only appears once
 * someone has said where they are going, which is the premise: a board of
 * students' plans, their college and the hour they leave a hostel, is not
 * something to hand a visitor.
 */
export function Home() {
  const { me } = useSession();

  return (
    <>
      <section className="hero">
        <div className="hero__map">
          <SurveyMap />
        </div>
        <div className="hero__scrim" />
        <div className="container hero__in">
          <div className="hero__words">
            <h1>Say where you are going.</h1>
            <p className="lead">Haven then shows the students on that route, on that day.</p>
          </div>
          <RouteForm initial={me ? { to: me.homeCity } : undefined} />
        </div>
      </section>

      <section id="reading">
        <div className="container">
          <div className="head-block">
            <h2>The reading before you leave</h2>
            <p className="lead">
              Fog and cold on the route itself, checked about three hours before departure.
            </p>
          </div>
          <div className="reading mt">
            <article className="card">
              <div className="card__head">
                <h3>Reading, at its worst</h3>
                <span className="small">sample</span>
              </div>
              <div className="card__body">
                <span className="state state--poor">Poor</span>
                <span className="verdict verdict--big">Visibility under 200 m</span>
                <figure className="reading__fig">
                  <VisibilityScale metres={180} />
                  <figcaption className="caption">
                    Poor is the lowest of three readings. It is a measurement, not a warning.
                  </figcaption>
                </figure>
              </div>
            </article>
            <div className="reading__stack">
              <article className="card">
                <div className="card__head">
                  <h3>Reading</h3>
                  <span className="small">sample</span>
                </div>
                <div className="card__body">
                  <span className="state state--heads">Heads up</span>
                  <span className="verdict">Patchy fog, about 850 m</span>
                  <p className="small mt-s">Clearing by mid morning.</p>
                </div>
              </article>
              <article className="card">
                <div className="card__head">
                  <h3>Reading</h3>
                  <span className="small">sample</span>
                </div>
                <div className="card__body">
                  <span className="state state--clear">Clear</span>
                  <span className="verdict">Nothing to plan around</span>
                  <p className="small mt-s">Clear is the best of the three readings.</p>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section id="rule" className="gap-l">
        <div className="container split">
          <div>
            <h2>Nobody is listed until you ask</h2>
            <p className="lead">
              A board of students, their college and the hour they leave a hostel is not for a
              visitor.
            </p>
            <dl className="facts">
              <div>
                <dt>Students only</dt>
                <dd>Verified by college email.</dd>
              </div>
              <div>
                <dt>The poster decides</dt>
                <dd>Whoever posted the trip approves every request.</dd>
              </div>
              <div>
                <dt>No money moves</dt>
                <dd>No payments pass through Haven.</dd>
              </div>
            </dl>
          </div>
          <div className="card">
            <div className="card__head">
              <h3>The board</h3>
              <span className="small">closed</span>
            </div>
            <div className="card__body">
              <table className="board">
                <thead>
                  <tr>
                    <th scope="col">Leaves</th>
                    <th scope="col">Who</th>
                    <th scope="col">Mode</th>
                    <th scope="col">Room</th>
                  </tr>
                </thead>
              </table>
              <div className="locked">
                <p>
                  Name a route and a day and the rows open. This page fetches nothing until
                  then.
                </p>
                <a className="btn btn--sm" href="#main">
                  Go back to the route
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="container">
          <h2>What opens once you are on a trip</h2>
          <ul className="rows mt">
            <li>
              <h3>The trip chat</h3>
              <p>Open only to the people on that trip.</p>
            </li>
            <li>
              <h3>The meeting point</h3>
              <p>Members see it. The board never does.</p>
            </li>
            <li>
              <h3>A link to send a parent</h3>
              <p>Route, time and first names. No chat.</p>
            </li>
            <li>
              <h3>Women only trips</h3>
              <p>
                We verify a college email, not gender, so it is the poster&rsquo;s choice and
                their approval.
              </p>
            </li>
            <li>
              <h3>Report and block</h3>
              <p>On any member, on any trip.</p>
            </li>
          </ul>
          <p className="mt">
            <Link className="btn" to="/how">
              How a trip works, start to finish
            </Link>
          </p>
        </div>
      </section>

      <section className="band inkband">
        <div className="container bandgrid">
          <div>
            <h2>If something goes wrong on the road</h2>
            <p>Both numbers sit on every trip page, beside the chat.</p>
          </div>
          <div className="sos">
            <div>
              <b className="num">
                <a href="tel:112">112</a>
              </b>
              <span>Emergency services</span>
            </div>
            <div>
              <b className="num">
                <a href="tel:1091">1091</a>
              </b>
              <span>Women&rsquo;s helpline</span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
