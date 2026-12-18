import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getSharedTrip } from '@/lib/api';
import { ConditionLine } from '@/components/ConditionLine';
import { RouteLine } from '@/components/RouteLine';
import { cityName, conditionOf, formatDate, modeWord } from '@/lib/format';

/**
 * What a parent or a friend sees when a student sends them the link.
 *
 * No sign in, because the point is that it opens anywhere. So it carries only
 * what someone worrying needs: the route, the window, first names and
 * colleges, and the condition reading. No chat, no contact details, no
 * surnames, and nothing to click into the product with.
 */
export function SharedTrip() {
  const { token = '' } = useParams();
  const { data, isPending, isError, error } = useQuery({
    queryKey: ['shared', token],
    queryFn: () => getSharedTrip(token),
  });

  if (isPending) {
    return (
      <section className="container sec">
        <p className="lead">Loading this trip.</p>
      </section>
    );
  }

  if (isError || !data) {
    return (
      <section className="container hero hero--inner hero--narrow">
        <h1>This link does not work</h1>
        <p className="lead">
          {error instanceof Error
            ? error.message
            : 'It may have expired, or the trip may have been cancelled.'}
        </p>
      </section>
    );
  }

  const condition = conditionOf(data.latestAlert);

  return (
    <section className="container hero hero--inner hero--narrow">
      <p className="crumb">Shared with you by {data.sharedBy}</p>
      <h1>
        {cityName(data.fromCity)} to {cityName(data.toCity)}
      </h1>
      <p className="lead">
        {formatDate(data.date)}, leaving between {data.departStart} and {data.departEnd} by{' '}
        {modeWord(data.mode).toLowerCase()}.
      </p>

      <RouteLine
        fromCity={data.fromCity}
        toCity={data.toCity}
        mode={modeWord(data.mode)}
        departStart={data.departStart}
        departEnd={data.departEnd}
      />

      <div className="cond-band">
        <ConditionLine level={condition.level} sentence={condition.sentence} />
      </div>

      <div className="panel">
        <h2>Travelling together</h2>
        <ul className="people">
          {data.travellers.map((t, i) => (
            <li key={`${t.name}-${i}`}>
              <div>
                <div className="people__who">{t.name}</div>
                <div className="people__at">{t.college}</div>
              </div>
            </li>
          ))}
        </ul>
        <p className="panel__fine">
          First names and colleges only. Caravan is a students-only service, verified by
          college email. No money passes through it.
        </p>
      </div>
    </section>
  );
}
