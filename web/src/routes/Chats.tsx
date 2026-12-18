import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { listChats } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Avatar } from '@/components/Avatar';
import { Empty, LoadFail } from '@/components/States';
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
      <section className="container hero hero--inner">
        <h1>Chats</h1>
        <p className="lead">One conversation per trip, open to the people on it.</p>
      </section>

      <section className="container sec sec--trip">
        <div className="board">
          {isError ? (
            <LoadFail onRetry={() => refetch()} />
          ) : isPending ? (
            <ul className="board__list">
              <ChatRowSkeleton />
              <ChatRowSkeleton />
            </ul>
          ) : !data || data.length === 0 ? (
            <Empty
              title="No conversations yet"
              action={
                <Link className="btn btn--secondary" to="/">
                  Search a route
                </Link>
              }
            >
              A trip gets its chat when you are accepted on it, or you accept someone.
            </Empty>
          ) : (
            <ul className="board__list">
              {data.map((row) => (
                <li className="chat" key={row.trip.tripId}>
                  <span className="chat__faces">
                    {row.members.slice(0, 3).map((m) => (
                      <span className="chat__face" key={m.userId}>
                        <Avatar name={m.name} src={m.avatarUrl} />
                      </span>
                    ))}
                  </span>
                  <span>
                    <span className="chat__route">
                      <Link className="chat__link" to={`/trips/${row.trip.tripId}`}>
                        {cityName(row.trip.fromCity)} to {cityName(row.trip.toCity)}
                      </Link>
                    </span>
                    <span className="chat__last">
                      {row.last
                        ? `${firstName(row.last.sender.name)}: ${row.last.text}`
                        : `${formatDate(row.trip.date)}, nothing said yet`}
                    </span>
                  </span>
                  <span className="chat__when">{row.last ? timeAgo(row.last.sentAt) : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}

function ChatRowSkeleton() {
  return (
    <li className="chat" aria-hidden="true">
      <span className="skel skel--face" />
      <span>
        <span className="skel skel--title" />
        <span className="skel skel--meta" />
      </span>
      <span />
    </li>
  );
}
