import { useQuery } from '@tanstack/react-query';
import { TripRow, TripRowSkeleton } from '@/features/trips/TripRow';
import type { ConditionDisplay } from '@/components/ConditionLine';
import { getCity } from '@saath-home/shared';

/** Shape the board renders. Replaced by the API response once /v1 is live. */
interface BoardTrip {
  tripId: string;
  fromCity: string;
  toCity: string;
  departStart: string;
  departEnd: string;
  title: string;
  meta: string;
  aside: string;
  condition?: { level: ConditionDisplay; sentence: string };
}

async function fetchBoard(): Promise<BoardTrip[]> {
  // Stands in for GET /v1/trips/search until the API is deployed. Kept behind
  // the same query boundary so swapping it changes one function, not the view.
  await new Promise((r) => setTimeout(r, 400));
  return [
    {
      tripId: 't1',
      fromCity: 'delhi',
      toCity: 'lucknow',
      departStart: '05:20',
      departEnd: '06:30',
      title: 'Priya Sharma',
      meta: 'IIIT Delhi, train 12004, 2 more can join',
      aside: 'Overlaps your window',
    },
    {
      tripId: 't2',
      fromCity: 'delhi',
      toCity: 'lucknow',
      departStart: '06:40',
      departEnd: '07:30',
      title: 'Arjun Mehta',
      meta: 'IIIT Delhi, train 12230, 3 more can join',
      aside: 'Leaves after you',
    },
  ];
}

export function Home() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['trips', 'search', { from: 'delhi', to: 'lucknow', date: '2026-12-22' }],
    queryFn: fetchBoard,
  });

  const from = getCity('delhi');
  const to = getCity('lucknow');

  return (
    <>
      <section className="container hero">
        <h1>Find someone on your train home</h1>
        <p className="lead">From your college, with a fog reading before you leave.</p>

        <form className="search" aria-label="Post your trip home">
          <div className="search__row">
            <label className="field">
              <span className="field__label">From</span>
              <span className="field__value">{from?.name ?? 'Delhi'}</span>
            </label>
            <label className="field">
              <span className="field__label">To</span>
              <span className="field__value">{to?.name ?? 'Lucknow'}</span>
            </label>
            <label className="field">
              <span className="field__label">Date</span>
              <span className="field__value">22 Dec</span>
            </label>
            <label className="field">
              <span className="field__label">Leaving between</span>
              <span className="field__value">05:00 and 07:00</span>
            </label>
            <button className="btn btn--primary" type="button">
              Post my trip
            </button>
          </div>
        </form>

        <p className="assure">
          <span>
            <b>Students only</b>, verified by college email.
          </span>
          <span>
            <b>You approve</b> who joins.
          </span>
          <span>
            <b>No payments.</b>
          </span>
        </p>
      </section>

      <section className="container board-sec" aria-labelledby="matches">
        <div className="board">
          <div className="board__head">
            <h2 id="matches">Who else is going</h2>
            <span>Delhi to Lucknow, Tue 22 Dec</span>
          </div>

          {isError ? (
            <div className="board__state" role="alert">
              <p>We could not load the board just now.</p>
              <button className="btn btn--secondary btn--small" type="button" onClick={() => refetch()}>
                Try again
              </button>
            </div>
          ) : isPending ? (
            <ul className="board__list">
              <TripRowSkeleton />
              <TripRowSkeleton />
            </ul>
          ) : data.length === 0 ? (
            <div className="board__state">
              <p>
                Nobody has posted this route yet. Yours stays up, and we message you the
                moment someone posts the same way.
              </p>
            </div>
          ) : (
            <ul className="board__list">
              {data.map((trip) => (
                <TripRow
                  key={trip.tripId}
                  to={`/trips/${trip.tripId}`}
                  departStart={trip.departStart}
                  departEnd={trip.departEnd}
                  title={trip.title}
                  meta={trip.meta}
                  aside={trip.aside}
                  condition={trip.condition}
                />
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
