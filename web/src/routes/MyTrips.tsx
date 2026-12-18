import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { myRequests, myTrips, type TripView } from '@/lib/api';
import { useSession } from '@/lib/session';
import { TripRow, TripRowSkeleton } from '@/features/trips/TripRow';
import { cityName, conditionOf, formatDate, modeWord, seatsLabel } from '@/lib/format';

/** Everything you are part of: trips you posted, trips you were accepted on, and asks. */
export function MyTrips() {
  const { me } = useSession();
  const userId = me?.userId ?? '';

  const trips = useQuery({
    queryKey: ['me', 'trips', userId],
    queryFn: () => myTrips(userId),
    enabled: Boolean(userId),
  });

  const asks = useQuery({
    queryKey: ['me', 'requests', userId],
    queryFn: () => myRequests(userId),
    enabled: Boolean(userId),
  });

  const pending = (asks.data ?? []).filter((r) => r.status === 'pending');

  return (
    <>
      <section className="container hero hero--inner">
        <h1>Your trips</h1>
        <p className="lead">Everything you posted, everything you were accepted on.</p>
      </section>

      <section className="container sec sec--trip">
        <Group
          title="Posted by you"
          empty={
            <div className="empty">
              <h3>You have not posted a trip</h3>
              <p>Post one and students searching your route will find it.</p>
              <Link className="btn btn--primary" to="/trips/new">
                Post a trip
              </Link>
            </div>
          }
          loading={trips.isPending}
          views={trips.data?.posted ?? []}
        />

        <Group
          title="You are travelling on"
          empty={
            <div className="empty">
              <h3>Nothing yet</h3>
              <p>Search a route and ask to join someone going the same way.</p>
              <Link className="btn btn--secondary" to="/">
                Search a route
              </Link>
            </div>
          }
          loading={trips.isPending}
          views={trips.data?.joined ?? []}
        />

        {pending.length > 0 ? (
          <div className="board">
            <div className="board__head">
              <h2>Waiting on a reply</h2>
              <span>{pending.length}</span>
            </div>
            <ul className="board__list">
              {pending.map((r) => (
                <TripRow
                  key={r.trip.tripId}
                  to={`/trips/${r.trip.tripId}`}
                  departStart={r.trip.departStart}
                  departEnd={r.trip.departEnd}
                  title={`${cityName(r.trip.fromCity)} to ${cityName(r.trip.toCity)}`}
                  meta={`${formatDate(r.trip.date)}. Asked to join.`}
                  aside="Pending"
                />
              ))}
            </ul>
          </div>
        ) : null}
      </section>
    </>
  );
}

function Group({
  title,
  views,
  loading,
  empty,
}: {
  title: string;
  views: TripView[];
  loading: boolean;
  empty: ReactNode;
}) {
  return (
    <div className="board">
      <div className="board__head">
        <h2>{title}</h2>
        <span>{loading ? '' : views.length}</span>
      </div>
      {loading ? (
        <ul className="board__list">
          <TripRowSkeleton />
        </ul>
      ) : views.length === 0 ? (
        empty
      ) : (
        <ul className="board__list">
          {views.map((v) => (
            <TripRow
              key={v.trip.tripId}
              to={`/trips/${v.trip.tripId}`}
              departStart={v.trip.departStart}
              departEnd={v.trip.departEnd}
              title={`${cityName(v.trip.fromCity)} to ${cityName(v.trip.toCity)}`}
              meta={`${formatDate(v.trip.date)} by ${modeWord(v.trip.mode).toLowerCase()}. ${seatsLabel(v.seatsLeft)}.`}
              aside={
                v.viewerRole === 'owner' && v.requests && v.requests.length > 0
                  ? `${v.requests.length} waiting`
                  : undefined
              }
              condition={conditionOf(v.trip.latestAlert)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
