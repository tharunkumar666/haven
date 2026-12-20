import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { myRequests, myTrips, type TripView } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Empty, LoadFail } from '@/components/States';
import { Loading, RowsSkeleton } from '@/components/Skeleton';
import { cityName, formatDate, modeWord, seatsLabel } from '@/lib/format';
import { stateOf } from '@/lib/reading';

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
      <div className="strip">
        <div className="container strip__in">
          <div>
            <h1>Your trips</h1>
            <p className="small">Everything you posted, everything you were accepted on.</p>
          </div>
          <Link className="btn btn--primary" to="/trips/new">
            Post a trip
          </Link>
        </div>
      </div>

      <section className="gap-s">
        <div className="container">
          <Group
            title="Posted by you"
            empty={
              <Empty
                title="You have not posted a trip"
                action={
                  <Link className="btn btn--sm" to="/trips/new">
                    Post a trip
                  </Link>
                }
              >
                Post one and students searching your route will find it.
              </Empty>
            }
            loading={trips.isPending}
            failed={trips.isError}
            onRetry={() => trips.refetch()}
            views={trips.data?.posted ?? []}
          />

          <div className="mt">
            <Group
              title="You are travelling on"
              empty={
                <Empty
                  title="Nothing yet"
                  action={
                    <Link className="btn btn--sm" to="/">
                      Search a route
                    </Link>
                  }
                >
                  Search a route and ask to join someone going the same way.
                </Empty>
              }
              loading={trips.isPending}
              failed={trips.isError}
              onRetry={() => trips.refetch()}
              views={trips.data?.joined ?? []}
            />
          </div>

          {pending.length > 0 ? (
            <article className="card mt">
              <div className="card__head">
                <h2>Waiting on a reply</h2>
                <span className="small">{pending.length}</span>
              </div>
              <table className="board">
                <caption>Asks the poster has not answered yet.</caption>
                <thead>
                  <tr>
                    <th scope="col">Leaves</th>
                    <th scope="col">Route</th>
                    <th scope="col">
                      <span className="visually-hidden">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pending.map((r) => (
                    <tr key={r.trip.tripId}>
                      <td>
                        <span className="when">{r.trip.departStart}</span>
                        <span className="until">to {r.trip.departEnd}</span>
                      </td>
                      <td>
                        <span className="who">
                          {cityName(r.trip.fromCity)} to {cityName(r.trip.toCity)}
                        </span>
                        <span className="where">
                          {formatDate(r.trip.date)}. Asked to join.
                        </span>
                      </td>
                      <td className="act">
                        <Link className="btn btn--sm" to={`/trips/${r.trip.tripId}`}>
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </article>
          ) : null}
        </div>
      </section>
    </>
  );
}

function Group({
  title,
  views,
  loading,
  failed,
  onRetry,
  empty,
}: {
  title: string;
  views: TripView[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  empty: ReactNode;
}) {
  return (
    <article className="card">
      <div className="card__head">
        <h2>{title}</h2>
        <span className="small">{loading ? 'looking' : failed ? '' : views.length}</span>
      </div>
      {failed ? (
        <LoadFail onRetry={onRetry} />
      ) : loading ? (
        <Loading what="Opening your trips.">
          <RowsSkeleton rows={2} cols={3} />
        </Loading>
      ) : views.length === 0 ? (
        empty
      ) : (
        <table className="board">
          <caption>Only you and the people on a trip see this list.</caption>
          <thead>
            <tr>
              <th scope="col">Leaves</th>
              <th scope="col">Route</th>
              <th scope="col">Reading</th>
              <th scope="col">
                <span className="visually-hidden">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {views.map((v) => (
              <MineRow key={v.trip.tripId} view={v} />
            ))}
          </tbody>
        </table>
      )}
    </article>
  );
}

function MineRow({ view }: { view: TripView }) {
  const { trip, seatsLeft, viewerRole, requests } = view;
  const reading = stateOf(trip.latestAlert);
  const waiting = viewerRole === 'owner' && requests && requests.length > 0 ? requests.length : 0;
  return (
    <tr>
      <td>
        <span className="when">{trip.departStart}</span>
        <span className="until">to {trip.departEnd}</span>
      </td>
      <td>
        <span className="who">
          {cityName(trip.fromCity)} to {cityName(trip.toCity)}
        </span>
        <span className="where">
          {formatDate(trip.date)}, by {modeWord(trip.mode).toLowerCase()}.{' '}
          {seatsLabel(seatsLeft)}.
        </span>
        {waiting > 0 ? <span className="only">{waiting} waiting</span> : null}
      </td>
      <td>
        <span className={`state state--${reading.tone}`}>{reading.word}</span>
        <span className="where">{reading.sentence}</span>
      </td>
      <td className="act">
        <Link className="btn btn--sm" to={`/trips/${trip.tripId}`}>
          Open
        </Link>
      </td>
    </tr>
  );
}
