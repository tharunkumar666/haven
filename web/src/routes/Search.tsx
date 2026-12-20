import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { isCitySlug } from '@saath-home/shared';
import { nearbyDates, searchTrips, type TripView } from '@/lib/api';
import { useSession } from '@/lib/session';
import { RouteForm } from '@/features/search/RouteForm';
import { AskBox } from '@/features/search/AskBox';
import { Loading, RowsSkeleton } from '@/components/Skeleton';
import { SurveyMap } from '@/components/SurveyMap';
import { cityName, firstName, formatDate, modeWord, seatsLabel } from '@/lib/format';
import { stateOf } from '@/lib/reading';

/**
 * The gate.
 *
 * With no complete route in the URL this renders the form and nothing else: no
 * request goes out and no name appears. The API enforces the same cut, since
 * the search index is keyed on route and date and cannot be asked for everyone.
 */
export function Search() {
  const [params] = useSearchParams();
  const { me } = useSession();

  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const date = params.get('date') ?? '';
  const ready =
    isCitySlug(from) && isCitySlug(to) && from !== to && /^\d{4}-\d{2}-\d{2}$/.test(date);

  const near = useQuery({
    queryKey: ['trips', 'nearby', from, to, date, me?.userId ?? null],
    queryFn: () => nearbyDates({ from, to, date, start: '00:00', end: '23:59' }, me),
    enabled: ready,
  });

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['trips', 'search', from, to, date, me?.userId ?? null],
    queryFn: () => searchTrips({ from, to, date, start: '00:00', end: '23:59' }, me),
    enabled: ready,
  });

  if (!ready) {
    return (
      <section className="gap-s">
        <div className="container split">
          <div>
            <h1>Say where you are going</h1>
            <p className="lead">
              Pick the route and the day. Nobody appears before that, and this page fetches
              nothing until then.
            </p>
          </div>
          <RouteForm initial={{ from, to, date }} />
        </div>
      </section>
    );
  }

  const womenOnly = (data ?? []).filter((v) => v.trip.womenOnly);

  return (
    <>
      <div className="strip">
        <div className="container strip__in">
          <div>
            <h1>
              {cityName(from)} to {cityName(to)}
            </h1>
            <p className="small">
              {formatDate(date)}. The board opened when you named the route.
            </p>
          </div>
          <Link className="btn" to={`/trips/new?from=${from}&to=${to}&date=${date}`}>
            Post this trip instead
          </Link>
        </div>
      </div>

      <section className="gap-s">
        <div className="container">
          <article className="card">
            <div className="card__head">
              <h2>Who is going</h2>
              <span className="small">
                {isPending
                  ? 'looking'
                  : `${data?.length ?? 0} ${data?.length === 1 ? 'student' : 'students'}`}
              </span>
            </div>

            {isError ? (
              <div className="locked" role="alert">
                <p>{error instanceof Error ? error.message : 'That did not load.'}</p>
                <button className="btn btn--sm" type="button" onClick={() => refetch()}>
                  Try again
                </button>
              </div>
            ) : isPending ? (
              <Loading what="Opening the board for this route.">
                <RowsSkeleton rows={3} cols={4} />
              </Loading>
            ) : data.length === 0 ? (
              <div className="locked">
                <p>
                  Nobody has posted this route yet. Post yours and it stays up for the next
                  student searching the same way.
                </p>
                <Link
                  className="btn btn--primary"
                  to={`/trips/new?from=${from}&to=${to}&date=${date}`}
                >
                  Post this trip
                </Link>
                {near.data && near.data.length > 0 ? (
                  <p className="small">
                    Other days on this route:{' '}
                    {near.data.map((d, i) => (
                      <span key={d.date}>
                        {i > 0 ? ', ' : ''}
                        <Link to={`/search?from=${from}&to=${to}&date=${d.date}`}>
                          {formatDate(d.date)}
                        </Link>{' '}
                        ({d.count})
                      </span>
                    ))}
                  </p>
                ) : null}
              </div>
            ) : (
              <table className="board">
                <colgroup className="board__cols">
                  <col />
                  <col />
                  <col />
                  <col />
                  <col />
                  <col />
                </colgroup>
                <caption>Only a first name and a college appear here.</caption>
                <thead>
                  <tr>
                    <th scope="col">Leaves</th>
                    <th scope="col">Who</th>
                    <th scope="col">Mode</th>
                    <th scope="col">Room</th>
                    <th scope="col">Reading</th>
                    <th scope="col">
                      <span className="visually-hidden">Request</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((v) => (
                    <BoardRow key={v.trip.tripId} view={v} />
                  ))}
                </tbody>
              </table>
            )}

            {womenOnly.length > 0 ? (
              <div className="card__foot">
                <p className="small">
                  {womenOnly.length === 1
                    ? `${firstName(womenOnly[0]!.trip.owner.name)}'s trip is women only.`
                    : 'Some trips here are women only.'}{' '}
                  We verify a college email, not gender, so it is the poster&rsquo;s choice and
                  their approval, not a check Haven can make.
                </p>
              </div>
            ) : null}
          </article>
        </div>
      </section>

      {data && data.length > 0 ? (
        <section className="gap-s">
          <div className="container">
            <AskBox from={from} to={to} date={date} />
          </div>
        </section>
      ) : null}

      <section className="gap-l">
        <div className="container">
          <h2>The line they all take</h2>
          <figure className="routestrip mt">
            <SurveyMap />
          </figure>
          <dl className="legend3">
            <div>
              <dt>
                <span className="state state--clear">Clear</span>
              </dt>
              <dd>Nothing to plan around.</dd>
            </div>
            <div>
              <dt>
                <span className="state state--heads">Heads up</span>
              </dt>
              <dd>Worth an earlier start.</dd>
            </div>
            <div>
              <dt>
                <span className="state state--poor">Poor</span>
              </dt>
              <dd>Visibility under 200 m.</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="gap-l">
        <div className="container">
          <h2>What the board never shows</h2>
          <ul className="grid4">
            <li>
              <h3>Full names</h3>
              <p>A first name and a college, and nothing more.</p>
            </li>
            <li>
              <h3>The meeting point</h3>
              <p>It appears once you are on the trip.</p>
            </li>
            <li>
              <h3>The chat</h3>
              <p>Closed to everyone who is not on the trip.</p>
            </li>
            <li>
              <h3>Any way to pay</h3>
              <p>No payments pass through Haven.</p>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}

function BoardRow({ view }: { view: TripView }) {
  const { trip, seatsLeft, viewerRole } = view;
  const reading = stateOf(trip.latestAlert);
  return (
    <tr>
      <td>
        <span className="when">{trip.departStart}</span>
        <span className="until">to {trip.departEnd}</span>
      </td>
      <td>
        <span className="who">{firstName(trip.owner.name)}</span>
        <span className="where">{trip.owner.college}</span>
        {trip.womenOnly ? <span className="only">Women only</span> : null}
      </td>
      <td>
        <span className="num">{modeWord(trip.mode)}</span>
      </td>
      <td>
        <span className="num">{seatsLabel(seatsLeft)}</span>
      </td>
      <td>
        <span className={`state state--${reading.tone}`}>{reading.word}</span>
        <span className="where">{reading.sentence}</span>
      </td>
      <td className="act">
        <Link className="btn btn--sm" to={`/trips/${trip.tripId}`}>
          {viewerRole === 'owner'
            ? 'Your trip'
            : viewerRole === 'member'
              ? 'Open'
              : viewerRole === 'requested'
                ? 'Asked'
                : 'Ask to join'}
        </Link>
      </td>
    </tr>
  );
}
