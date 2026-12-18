import { Link } from 'react-router-dom';
import { RouteForm } from '@/features/search/RouteForm';
import { useSession } from '@/lib/session';

/**
 * The home page asks one question and explains what the product does.
 *
 * No trips are fetched here and no names appear. Who is travelling is only ever
 * shown once someone has said where they are going, which is the whole premise:
 * a board of strangers' plans is not something to hand out.
 */
export function Home() {
  const { me } = useSession();

  return (
    <>
      <section className="container hero">
        <h1>Where are you going home to?</h1>
        <p className="lead">
          Tell us the route and the day. We show you students from your city travelling the
          same way, and read the fog before you leave.
        </p>
        <RouteForm initial={me ? { to: me.homeCity } : undefined} />
        <p className="assure">
          <span>
            <b>Students only</b>, verified by college email.
          </span>
          <span>
            <b>You approve</b> who travels with you.
          </span>
          <span>
            <b>No payments</b> pass through us.
          </span>
        </p>
      </section>

      <section className="container sec sec--features" aria-labelledby="what">
        <h2 id="what">What you get once you say where you are going</h2>
        <ul className="feat">
          <li>
            <h3>People on your route, not a map of strangers</h3>
            <p>
              Matched on the city pair, the day and the hours you can leave. First name and
              college only, until someone accepts you.
            </p>
          </li>
          <li>
            <h3>You decide who comes along</h3>
            <p>
              Ask to join with a note. The person who posted the trip accepts or declines.
              Nothing is automatic and no seat is ever sold.
            </p>
          </li>
          <li>
            <h3>A group chat per trip</h3>
            <p>
              Once you are accepted, the trip gets its own conversation. Agree a gate, a
              platform, a cab, and keep it in one place.
            </p>
          </li>
          <li>
            <h3>The fog read before you leave</h3>
            <p>
              Winter mornings on the northern lines close in. We check visibility and
              temperature on your route about three hours ahead and tell you plainly.
            </p>
          </li>
        </ul>
        <p className="sec__more">
          <Link to="/how">How a trip works, start to finish</Link>
        </p>
      </section>
    </>
  );
}
