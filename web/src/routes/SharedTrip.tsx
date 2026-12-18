import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getSharedTrip } from '@/lib/api';
import { cityName, formatDate, modeWord } from '@/lib/format';
import { stateOf } from '@/lib/reading';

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
      <section className="gap-s">
        <div className="container">
          <p className="lead">Loading this trip.</p>
        </div>
      </section>
    );
  }

  if (isError || !data) {
    return (
      <section className="gap-s">
        <div className="container">
          <div className="head-block">
            <h1>This link does not work</h1>
            <p className="lead">
              {error instanceof Error
                ? error.message
                : 'It may have expired, or the trip may have been cancelled.'}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const reading = stateOf(data.latestAlert);

  return (
    <>
      <div className="strip">
        <div className="container strip__in">
          <div>
            <h1>
              {cityName(data.fromCity)} to {cityName(data.toCity)}
            </h1>
            <p className="small">Shared with you by {data.sharedBy}. A read only page.</p>
          </div>
        </div>
      </div>

      <section className="gap-s">
        <div className="container bandgrid">
          <div className="sheet">
            <h2>
              {cityName(data.fromCity)} to {cityName(data.toCity)}
            </h2>
            <p className="small">
              {formatDate(data.date)}. Leaves between {data.departStart} and {data.departEnd},
              by {modeWord(data.mode).toLowerCase()}.
            </p>
            <dl className="facts">
              <div>
                <dt>On this trip</dt>
                <dd>
                  {data.travellers.map((t, i) => (
                    <span key={`${t.name}-${i}`}>
                      {i > 0 ? '. ' : ''}
                      {t.name}, {t.college}
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt>Reading</dt>
                <dd>
                  <span className={`state state--${reading.tone}`}>{reading.word}</span>{' '}
                  {reading.sentence}
                </dd>
              </div>
            </dl>
            <p className="small">No chat, no messages, no way to write in.</p>
          </div>
          <div>
            <h2>What this page leaves out</h2>
            <p>
              First names and colleges only. Haven is a students only service, verified by
              college email. No money passes through it.
            </p>
            <dl className="facts">
              <div>
                <dt>The meeting point</dt>
                <dd>Only the people on the trip see it.</dd>
              </div>
              <div>
                <dt>The trip chat</dt>
                <dd>Closed to everyone who is not on the trip.</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="band inkband">
        <div className="container bandgrid">
          <div>
            <h2>If something goes wrong on the road</h2>
            <p>Both numbers sit on the trip page too, beside the chat.</p>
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
