import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { isCitySlug } from '@saath-home/shared';
import { nearbyDates, searchTrips } from '@/lib/api';
import { useSession } from '@/lib/session';
import { RouteForm } from '@/features/search/RouteForm';
import { TripRow, TripRowSkeleton } from '@/features/trips/TripRow';
import { cityName, conditionOf, firstName, formatDate, modeWord, seatsLabel } from '@/lib/format';

/**
 * The gate.
 *
 * With no complete route in the URL this renders the form and nothing else: no
 * request is made and no name is shown. That is the product rule, and the API
 * enforces the same cut, since the search index is keyed on route and date and
 * cannot be asked for "everyone".
 */
export function Search() {
  const [params] = useSearchParams();
  const { me } = useSession();

  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const date = params.get('date') ?? '';
  const ready = isCitySlug(from) && isCitySlug(to) && from !== to && /^\d{4}-\d{2}-\d{2}$/.test(date);

  const near = useQuery({
    queryKey: ['trips', 'nearby', from, to, date, me?.userId ?? null],
    queryFn: () => nearbyDates({ from, to, date, start: '00:00', end: '23:59' }, me),
    enabled: ready,
  });

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['trips', 'search', from, to, date, me?.userId ?? null],
    queryFn: () =>
      searchTrips({ from, to, date, start: '00:00', end: '23:59' }, me),
    enabled: ready,
  });

  if (!ready) {
    return (
      <section className="container hero hero--inner">
        <h1>Say where you are going</h1>
        <p className="lead">
          Pick the route and the day, and we will show you who else is travelling it. Nobody
          appears before that.
        </p>
        <RouteForm initial={{ from, to, date }} />
      </section>
    );
  }

  return (
    <>
      <section className="container hero hero--inner">
        <h1>
          {cityName(from)} to {cityName(to)}
        </h1>
        <p className="lead">{formatDate(date)}. Students travelling the same way that day.</p>
        <RouteForm initial={{ from, to, date }} action="Change route" compact />
      </section>

      <section className="container board-sec" aria-labelledby="results">
        <div className="board">
          <div className="board__head">
            <h2 id="results">Who else is going</h2>
            <span>
              {isPending ? 'Looking' : `${data?.length ?? 0} ${data?.length === 1 ? 'trip' : 'trips'}`}
            </span>
          </div>

          {isError ? (
            <div className="board__state" role="alert">
              <p>{error instanceof Error ? error.message : 'We could not load this route.'}</p>
              <button className="btn btn--secondary btn--small" type="button" onClick={() => refetch()}>
                Try again
              </button>
            </div>
          ) : isPending ? (
            <ul className="board__list">
              <TripRowSkeleton />
              <TripRowSkeleton />
              <TripRowSkeleton />
            </ul>
          ) : data.length === 0 ? (
            <div className="board__state">
              <h3>Nobody has posted this route yet</h3>
              <p>
                Post yours and it stays up for others searching the same way. You will be the
                first on it.
              </p>
              <Link className="btn btn--primary" to={`/trips/new?from=${from}&to=${to}&date=${date}`}>
                Post this trip
              </Link>
              {near.data && near.data.length > 0 ? (
                <div className="nearby">
                  <h4>Other days on this route</h4>
                  <ul>
                    {near.data.map((d) => (
                      <li key={d.date}>
                        <Link to={`/search?from=${from}&to=${to}&date=${d.date}`}>
                          {formatDate(d.date)}
                        </Link>
                        <span>
                          {d.count} {d.count === 1 ? 'trip' : 'trips'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : (
            <ul className="board__list">
              {data.map((v) => (
                <TripRow
                  key={v.trip.tripId}
                  to={`/trips/${v.trip.tripId}`}
                  departStart={v.trip.departStart}
                  departEnd={v.trip.departEnd}
                  title={`${firstName(v.trip.owner.name)} is on a ${modeWord(v.trip.mode).toLowerCase()}`}
                  meta={`${v.trip.owner.college}. ${seatsLabel(v.seatsLeft)}.${
                    v.trip.womenOnly ? ' Women only.' : ''
                  }`}
                  aside={v.viewerRole === 'none' ? undefined : roleWord(v.viewerRole)}
                  condition={conditionOf(v.trip.latestAlert)}
                />
              ))}
            </ul>
          )}

          <p className="board__note">
            Full names, contact details and the trip chat stay hidden until the person who
            posted a trip accepts your request.
          </p>
        </div>

        <p className="sec__more">
          <Link to={`/trips/new?from=${from}&to=${to}&date=${date}`}>
            Posting your own trip instead
          </Link>
        </p>
      </section>
    </>
  );
}

function roleWord(role: string): string {
  if (role === 'owner') return 'Your trip';
  if (role === 'member') return 'You are on this';
  if (role === 'requested') return 'Waiting on a reply';
  if (role === 'declined') return 'Declined';
  return '';
}
