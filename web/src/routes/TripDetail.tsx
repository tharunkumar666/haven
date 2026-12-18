import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelTrip, decideRequest, getTrip, requestJoin } from '@/lib/api';
import { useSession } from '@/lib/session';
import { ConditionLine } from '@/components/ConditionLine';
import { Avatar } from '@/components/Avatar';
import { TripChat } from '@/features/chat/TripChat';
import {
  cityName,
  conditionOf,
  firstName,
  formatDate,
  modeWord,
  seatsLabel,
} from '@/lib/format';

/**
 * One trip.
 *
 * What you see depends on where you stand. Anyone signed in sees the route, the
 * window and the condition. Who is on it, the notes and the chat are for the
 * owner and accepted members only. The requests list is the owner's alone.
 */
export function TripDetail() {
  const { tripId = '' } = useParams();
  const { me } = useSession();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [note, setNote] = useState('');

  const { data, isPending, isError, error } = useQuery({
    queryKey: ['trips', tripId, me?.userId ?? null],
    queryFn: () => getTrip(tripId, me?.userId ?? null),
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['trips'] });
  };

  const join = useMutation({
    mutationFn: () => {
      if (!me) throw new Error('Sign in first');
      return requestJoin(tripId, note.trim() || undefined, me);
    },
    onSuccess: () => {
      setNote('');
      invalidate();
    },
  });

  const decide = useMutation({
    mutationFn: (args: { userId: string; decision: 'accepted' | 'declined' }) =>
      decideRequest(tripId, args.userId, args.decision),
    onSuccess: invalidate,
  });

  const drop = useMutation({
    mutationFn: () => cancelTrip(tripId),
    onSuccess: () => {
      invalidate();
      navigate('/trips');
    },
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
      <section className="container sec">
        <h1>That trip is not here</h1>
        <p className="lead">
          {error instanceof Error ? error.message : 'It may have been cancelled.'}
        </p>
        <p className="sec__more">
          <Link className="btn btn--primary" to="/">
            Start a new search
          </Link>
        </p>
      </section>
    );
  }

  const { trip, viewerRole, seatsLeft, members, requests } = data;
  const onTrip = viewerRole === 'owner' || viewerRole === 'member';
  const condition = conditionOf(trip.latestAlert);

  return (
    <>
      <section className="container hero hero--inner">
        <p className="crumb">
          <Link to={`/search?from=${trip.fromCity}&to=${trip.toCity}&date=${trip.date}`}>
            Back to {cityName(trip.fromCity)} to {cityName(trip.toCity)}
          </Link>
        </p>
        <h1>
          {cityName(trip.fromCity)} to {cityName(trip.toCity)}
        </h1>
        <p className="lead">
          {formatDate(trip.date)}, leaving between {trip.departStart} and {trip.departEnd} by{' '}
          {modeWord(trip.mode).toLowerCase()}.
        </p>

        <dl className="facts">
          <div>
            <dt>Posted by</dt>
            <dd>
              {onTrip ? trip.owner.name : firstName(trip.owner.name)}, {trip.owner.college}
            </dd>
          </div>
          <div>
            <dt>Room</dt>
            <dd>{seatsLabel(seatsLeft)}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{statusWord(trip.status)}</dd>
          </div>
        </dl>

        <div className="cond-band">
          <ConditionLine level={condition.level} sentence={condition.sentence} />
        </div>
      </section>

      <section className="container sec sec--trip">
        {trip.notes && onTrip ? (
          <div className="panel">
            <h2>What they said</h2>
            <p>{trip.notes}</p>
          </div>
        ) : null}

        {viewerRole === 'none' || viewerRole === 'declined' ? (
          <div className="panel">
            <h2>Ask to travel together</h2>
            <p>
              {firstName(trip.owner.name)} sees your name, college and note, and decides. You
              are not on the trip, and the chat does not open, until they accept.
            </p>
            {!me ? (
              <p className="panel__act">
                <Link className="btn btn--primary" to={`/signin?next=/trips/${tripId}`}>
                  Sign in to ask
                </Link>
              </p>
            ) : seatsLeft <= 0 ? (
              <p className="panel__act">
                <button className="btn btn--primary" type="button" disabled>
                  No room left
                </button>
              </p>
            ) : (
              <form
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  join.mutate();
                }}
              >
                <div className="f">
                  <label className="f__label" htmlFor="note">
                    A line about you, optional
                  </label>
                  <textarea
                    className="f__input"
                    id="note"
                    name="note"
                    rows={3}
                    maxLength={200}
                    placeholder="Same hostel, two bags, can reach the gate by 4:40."
                    value={note}
                    onChange={(e) => setNote(e.currentTarget.value)}
                  />
                </div>
                <p className="panel__act">
                  <button className="btn btn--primary" type="submit" disabled={join.isPending}>
                    {join.isPending ? 'Sending' : 'Ask to join'}
                  </button>
                </p>
                {join.isError ? (
                  <p className="f__error" role="alert">
                    That did not send. Try once more.
                  </p>
                ) : null}
              </form>
            )}
          </div>
        ) : null}

        {viewerRole === 'requested' ? (
          <div className="panel">
            <h2>Your request is with {firstName(trip.owner.name)}</h2>
            <p>
              We will email you the moment they answer, and the trip chat opens here if they
              accept.
            </p>
          </div>
        ) : null}

        {viewerRole === 'owner' ? (
          <div className="panel">
            <h2>Requests to join</h2>
            {!requests || requests.length === 0 ? (
              <p>Nobody has asked yet. Your trip stays on the board for this route.</p>
            ) : (
              <ul className="reqs">
                {requests.map((r) => (
                  <li className="req" key={r.user.userId}>
                    <Avatar name={r.user.name} src={r.user.avatarUrl} />
                    <div>
                      <div className="req__who">{r.user.name}</div>
                      <div className="req__at">{r.user.college}</div>
                      {r.message ? <p className="req__note">{r.message}</p> : null}
                      <div className="req__acts">
                        <button
                          className="btn btn--primary btn--small"
                          type="button"
                          disabled={decide.isPending}
                          onClick={() => decide.mutate({ userId: r.user.userId, decision: 'accepted' })}
                        >
                          Accept
                        </button>
                        <button
                          className="btn btn--secondary btn--small"
                          type="button"
                          disabled={decide.isPending}
                          onClick={() => decide.mutate({ userId: r.user.userId, decision: 'declined' })}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}

        {onTrip && members ? (
          <div className="panel">
            <h2>Travelling together</h2>
            <ul className="people">
              {members.map((m) => (
                <li key={m.userId}>
                  <Avatar name={m.name} src={m.avatarUrl} />
                  <div>
                    <div className="people__who">
                      {m.name}
                      {m.userId === me?.userId ? ' (you)' : ''}
                    </div>
                    <div className="people__at">
                      {m.college}
                      {m.role === 'owner' ? ', posted this trip' : ''}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {onTrip && me ? <TripChat tripId={tripId} me={me} /> : null}

        {viewerRole === 'owner' && trip.status !== 'cancelled' ? (
          <p className="sec__more">
            <button
              className="btn btn--secondary btn--small"
              type="button"
              disabled={drop.isPending}
              onClick={() => drop.mutate()}
            >
              Cancel this trip
            </button>
          </p>
        ) : null}
      </section>
    </>
  );
}

function statusWord(status: string): string {
  if (status === 'open') return 'Open to join';
  if (status === 'full') return 'Full';
  if (status === 'departed') return 'Left already';
  return 'Cancelled';
}
