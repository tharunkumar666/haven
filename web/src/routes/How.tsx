import { Link } from 'react-router-dom';
import { ConditionLine } from '@/components/ConditionLine';

/** How a trip works, start to finish. Kept off the home page on purpose. */
export function How() {
  return (
    <>
      <section className="container hero hero--inner">
        <h1>How a trip works</h1>
        <p className="lead">
          Four steps, no payments, and nothing about you is public until you choose it.
        </p>
      </section>

      <section className="container sec" aria-labelledby="steps">
        <h2 id="steps">From a search to the platform</h2>
        <ol className="steps">
          <li>
            <span className="n">1</span>
            <div>
              <h3>Say where you are going</h3>
              <p>
                The route and the day. Until you do, we show you nobody: a list of students'
                travel plans is not something to hand out to a visitor.
              </p>
            </div>
          </li>
          <li>
            <span className="n">2</span>
            <div>
              <h3>Post your trip, or ask to join one</h3>
              <p>
                Posting means giving the hours you could leave. Anyone whose window overlaps
                yours is a match, which is how two people on different trains still travel to
                the station together.
              </p>
            </div>
          </li>
          <li>
            <span className="n">3</span>
            <div>
              <h3>The person who posted decides</h3>
              <p>
                They see your name, college and note, and accept or decline. Only then does
                the trip chat open, and only then do full names appear.
              </p>
            </div>
          </li>
          <li>
            <span className="n">4</span>
            <div>
              <h3>We read the conditions before you leave</h3>
              <p>
                About three hours before your window, we check visibility and temperature at
                both ends of the route and put one line on the trip.
              </p>
            </div>
          </li>
        </ol>
      </section>

      <section className="container sec" aria-labelledby="levels">
        <h2 id="levels">The three readings</h2>
        <p className="lead">
          One line, three states, and the worst one is still information rather than an alarm.
        </p>
        <div className="levels">
          <div className="level">
            <h3>Clear</h3>
            <p>Nothing on the route worth changing your plan for.</p>
            <ConditionLine level="info" sentence="clear along the route at your departure time" />
          </div>
          <div className="level">
            <h3>Heads up</h3>
            <p>Patchy fog or real cold. Leave a margin, and check again before you go.</p>
            <ConditionLine level="warning" sentence="patchy fog, about 850 m visibility, clearing by mid morning" />
          </div>
          <div className="level">
            <h3>Poor</h3>
            <p>Dense fog on the line. Trains run late and road visibility drops under 200 m.</p>
            <ConditionLine level="severe" sentence="visibility under 200 m along this line before sunrise" />
          </div>
        </div>
      </section>

      <section className="container sec" aria-labelledby="safety">
        <h2 id="safety">What we do not do</h2>
        <ul className="feat">
          <li>
            <h3>No payments</h3>
            <p>
              Nothing is sold and no money moves through Caravan. Whatever you split, you
              split between yourselves.
            </p>
          </li>
          <li>
            <h3>No open directory</h3>
            <p>
              You cannot browse students. A trip is only visible to someone searching that
              exact route and day.
            </p>
          </li>
          <li>
            <h3>No contact details on display</h3>
            <p>
              Your email is used to verify you are a student and to send you alerts. It is
              never shown to another user.
            </p>
          </li>
        </ul>
        <p className="sec__more">
          <Link className="btn btn--primary" to="/">
            Find your route
          </Link>
        </p>
      </section>
    </>
  );
}
