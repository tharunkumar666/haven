import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { listChats } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Avatar } from '@/components/Avatar';
import { Empty, LoadFail } from '@/components/States';
import { Loading, RowsSkeleton } from '@/components/Skeleton';
import { cityName, firstName, formatDate, timeAgo } from '@/lib/format';

/** Every conversation you are in, one row per trip. */
export function Chats() {
  const { me } = useSession();
  const userId = me?.userId ?? '';

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['me', 'chats', userId],
    queryFn: () => listChats(userId),
    enabled: Boolean(userId),
  });

  return (
    <>
      <div className="strip">
        <div className="container strip__in">
          <div>
            <h1>Chats</h1>
            <p className="small">One conversation per trip, open to the people on it.</p>
          </div>
          <Link className="btn" to="/trips">
            Your trips
          </Link>
        </div>
      </div>

      <section className="gap-s">
        <div className="container">
          <article className="card">
            <div className="card__head">
              <h2>Your conversations</h2>
              <span className="small">
                {isPending ? 'looking' : isError ? '' : (data?.length ?? 0)}
              </span>
            </div>
            <div className="card__body">
              {isError ? (
                <LoadFail onRetry={() => refetch()} />
              ) : isPending ? (
                <Loading what="Opening your conversations.">
                  <RowsSkeleton rows={3} cols={2} />
                </Loading>
              ) : !data || data.length === 0 ? (
                <Empty
                  title="No conversations yet"
                  action={
                    <Link className="btn btn--sm" to="/">
                      Search a route
                    </Link>
                  }
                >
                  A trip gets its chat when you are accepted on it, or you accept someone.
                </Empty>
              ) : (
                <ul className="rows rows--chats">
                  {data.map((row) => (
                    <li key={row.trip.tripId}>
                      <h3>
                        <Link to={`/trips/${row.trip.tripId}`}>
                          {cityName(row.trip.fromCity)} to {cityName(row.trip.toCity)}
                        </Link>
                      </h3>
                      <div>
                        <p>
                          {row.last
                            ? `${firstName(row.last.sender.name)}: ${row.last.text}`
                            : `${formatDate(row.trip.date)}, nothing said yet`}
                        </p>
                        <p className="small mt-s">
                          {row.members.slice(0, 3).map((m) => (
                            <Avatar key={m.userId} name={m.name} src={m.avatarUrl} />
                          ))}{' '}
                          {row.last ? timeAgo(row.last.sentAt) : null}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
