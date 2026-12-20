import { Link } from 'react-router-dom';

/** How a trip works, start to finish. Kept off the home page on purpose. */
export function How() {
  return (
    <>
      <div className="strip">
        <div className="container strip__in">
          <div>
            <h1>How a trip works</h1>
            <p className="small">
              Four steps, no payments, and nothing about you is public until you choose it.
            </p>
          </div>
          <Link className="btn btn--primary" to="/">
            Find your route
          </Link>
        </div>
      </div>

      <section className="gap-s" aria-labelledby="steps">
        <div className="container">
          <div className="head-block">
            <h2 id="steps">From a search to the platform</h2>
            <p className="lead">
              The same four steps every time, whether you post the trip or join one.
            </p>
          </div>
          <ol className="rows mt">
            <li>
              <h3>
                <span className="num">1</span> Say where you are going
              </h3>
              <p>
                The route and the day. Until you do, we show you nobody: a list of
                students&rsquo; travel plans is not something to hand out to a visitor.
              </p>
            </li>
            <li>
              <h3>
                <span className="num">2</span> Post your trip, or ask to join one
              </h3>
              <p>
                Posting means giving the hours you could leave. Anyone whose window overlaps
                yours is a match, which is how two people on different trains still travel to
                the station together.
              </p>
            </li>
            <li>
              <h3>
                <span className="num">3</span> The person who posted decides
              </h3>
              <p>
                They see your name, college and note, and accept or decline. Only then does
                the trip chat open, and only then do full names appear.
              </p>
            </li>
            <li>
              <h3>
                <span className="num">4</span> We read the conditions before you leave
              </h3>
              <p>
                About three hours before your window, we check visibility and temperature at
                both ends of the route and put one line on the trip.
              </p>
            </li>
          </ol>
          {/*
            The assistant lives on the board, because it answers from the
            board and there is nothing to answer from anywhere else. It was
            invisible until someone had already searched, so it is named here
            instead of left to be stumbled on.
          */}
          <p className="note mt">
            Once a board is open you can also ask it a question in plain words, under the
            list: <em>is anyone leaving before 8am?</em> It reads that day&rsquo;s board and
            nothing else, so it never knows a surname, an address, or another route.
          </p>
        </div>
      </section>

      <section className="gap-l" aria-labelledby="levels">
        <div className="container">
          <div className="head-block">
            <h2 id="levels">The three readings</h2>
            <p className="lead">
              One line, three states, and the worst one is still information rather than an
              alarm.
            </p>
          </div>
          <dl className="legend3">
            <div>
              <dt>
                <span className="state state--clear">Clear</span>
              </dt>
              <dd>Nothing on the route worth changing your plan for.</dd>
            </div>
            <div>
              <dt>
                <span className="state state--heads">Heads up</span>
              </dt>
              <dd>
                Patchy fog or real cold, about 850 m. Leave a margin, and check again before
                you go.
              </dd>
            </div>
            <div>
              <dt>
                <span className="state state--poor">Poor</span>
              </dt>
              <dd>
                Dense fog on the line. Trains run late and road visibility drops under 200 m.
              </dd>
            </div>
          </dl>
          <p className="caption">
            A trip with no reading yet is the normal case. The check runs about three hours
            before departure.
          </p>
        </div>
      </section>

      <section className="gap-l" aria-labelledby="safety">
        <div className="container split">
          <div>
            <h2 id="safety">What we do not do</h2>
            <p className="lead">
              The three things Haven leaves out are as much the product as the board itself.
            </p>
            <p className="mt">
              <Link className="btn btn--primary" to="/">
                Find your route
              </Link>
            </p>
          </div>
          <dl className="facts">
            <div>
              <dt>No payments</dt>
              <dd>
                Nothing is sold and no money moves through Haven. Whatever you split, you
                split between yourselves.
              </dd>
            </div>
            <div>
              <dt>No open directory</dt>
              <dd>
                You cannot browse students. A trip is only visible to someone searching that
                exact route and day.
              </dd>
            </div>
            <div>
              <dt>No contact details on display</dt>
              <dd>
                Your email is used to verify you are a student and to send you alerts. It is
                never shown to another user.
              </dd>
            </div>
          </dl>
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
