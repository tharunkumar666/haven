import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  blockUser,
  cancelTrip,
  decideRequest,
  getShareLink,
  getTrip,
  reportUser,
  requestJoin,
} from '@/lib/api';
import { REPORT_REASONS, type ReportReason } from '@saath-home/shared';
import { useSession } from '@/lib/session';
import { ConditionLine } from '@/components/ConditionLine';
import { Avatar } from '@/components/Avatar';
import { TripChat } from '@/features/chat/TripChat';
import { RouteLine } from '@/components/RouteLine';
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
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('harassment');
  const [reportDetail, setReportDetail] = useState('');
  const [reportDone, setReportDone] = useState(false);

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

  const share = useMutation({
    mutationFn: () => getShareLink(tripId),
    onSuccess: async (url) => {
      setShareUrl(url);
      try {
        await navigator.clipboard.writeText(url);
        setShareCopied(true);
      } catch {
        // Clipboard access is often refused. The link is on screen either way.
      }
    },
  });

  const report = useMutation({
    mutationFn: (args: { userId: string }) => {
      if (!me) throw new Error('Sign in first');
      return reportUser(
        {
          userId: args.userId,
          tripId,
          reason: reportReason,
          ...(reportDetail.trim() ? { detail: reportDetail.trim() } : {}),
        },
        me.userId,
      );
    },
    onSuccess: () => {
      setReportDone(true);
      setReportOpen(false);
    },
  });

  const block = useMutation({
    mutationFn: (args: { userId: string }) => {
      if (!me) throw new Error('Sign in first');
      return blockUser(args.userId, me.userId);
    },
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

        {trip.womenOnly ? (
          <p className="flag">
            <span className="flag__word">Women only</span>
            <span>
              {firstName(trip.owner.name)} set this trip open to women. We verify a college
              email, not gender, so this is their choice and their approval, not a check we
              can make.
            </span>
          </p>
        ) : null}

        <RouteLine
          fromCity={trip.fromCity}
          toCity={trip.toCity}
          mode={modeWord(trip.mode)}
          departStart={trip.departStart}
          departEnd={trip.departEnd}
        />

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
            <h2>{viewerRole === 'owner' ? 'What you said' : 'What they said'}</h2>
            <p>{trip.notes}</p>
          </div>
        ) : null}

        {trip.meetingPoint && onTrip ? (
          <div className="panel">
            <h2>Where you meet</h2>
            <p>{trip.meetingPoint}</p>
            <p className="panel__fine">
              Only the people on this trip can see this.
            </p>
          </div>
        ) : null}

        {viewerRole === 'declined' ? (
          <div className="panel">
            <h2>Not this time</h2>
            <p>
              {firstName(trip.owner.name)} did not take this request. It happens, and it is
              not something to read into. Other students are going the same way.
            </p>
            <p className="panel__act">
              <Link
                className="btn btn--secondary"
                to={`/search?from=${trip.fromCity}&to=${trip.toCity}&date=${trip.date}`}
              >
                See the rest of this route
              </Link>
            </p>
          </div>
        ) : null}

        {viewerRole === 'none' ? (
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

        {onTrip ? (
          <div className="panel">
            <h2>Tell someone you trust</h2>
            <p>
              A link with the route, the time and who you are travelling with. No chat, no
              email addresses, and nothing they can sign in to. Send it to a parent or a
              friend.
            </p>
            <p className="panel__act">
              <button
                className="btn btn--secondary"
                type="button"
                disabled={share.isPending}
                onClick={() => share.mutate()}
              >
                {share.isPending ? 'Making the link' : 'Get the link'}
              </button>
            </p>
            {shareUrl ? (
              <p className="share" role="status">
                <code>{shareUrl}</code>
                <span>{shareCopied ? 'Copied to your clipboard.' : 'Copy this and send it.'}</span>
              </p>
            ) : null}
            <p className="panel__fine">
              In an emergency on the road, call <a href="tel:112">112</a>. The women's
              helpline is <a href="tel:1091">1091</a>. We cannot reach either for you.
            </p>
          </div>
        ) : null}

        {onTrip && me ? <TripChat tripId={tripId} me={me} /> : null}

        {me && viewerRole !== 'owner' ? (
          <div className="panel panel--quiet">
            <h2>Something wrong with this trip</h2>
            {reportDone ? (
              <p role="status">
                Reported. We read every one of these, and nothing you wrote is shown to
                them.
              </p>
            ) : reportOpen ? (
              <form
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  report.mutate({ userId: trip.owner.userId });
                }}
              >
                <div className="f">
                  <label className="f__label" htmlFor="reason">
                    What happened
                  </label>
                  <select
                    className="f__input"
                    id="reason"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.currentTarget.value as ReportReason)}
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {REASON_WORD[r]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="f">
                  <label className="f__label" htmlFor="detail">
                    Anything else, optional
                  </label>
                  <textarea
                    className="f__input"
                    id="detail"
                    rows={3}
                    maxLength={500}
                    value={reportDetail}
                    onChange={(e) => setReportDetail(e.currentTarget.value)}
                  />
                </div>
                <p className="panel__act">
                  <button className="btn btn--primary btn--small" type="submit" disabled={report.isPending}>
                    {report.isPending ? 'Sending' : 'Send the report'}
                  </button>
                  <button
                    className="linkish"
                    type="button"
                    onClick={() => setReportOpen(false)}
                  >
                    Never mind
                  </button>
                </p>
              </form>
            ) : (
              <p className="panel__act">
                <button className="btn btn--secondary btn--small" type="button" onClick={() => setReportOpen(true)}>
                  Report {firstName(trip.owner.name)}
                </button>
                <button
                  className="btn btn--secondary btn--small"
                  type="button"
                  disabled={block.isPending}
                  onClick={() => block.mutate({ userId: trip.owner.userId })}
                >
                  Block, so neither of you sees the other
                </button>
              </p>
            )}
          </div>
        ) : null}

        {viewerRole === 'owner' && trip.status !== 'cancelled' ? (
          <div className="panel panel--quiet">
            <h2>Cancel this trip</h2>
            {confirmCancel ? (
              <>
                <p>
                  Everyone on it loses the chat, and it comes off the board. This cannot be
                  undone.
                </p>
                <p className="panel__act">
                  <button
                    className="btn btn--danger btn--small"
                    type="button"
                    disabled={drop.isPending}
                    onClick={() => drop.mutate()}
                  >
                    {drop.isPending ? 'Cancelling' : 'Yes, cancel it'}
                  </button>
                  <button className="linkish" type="button" onClick={() => setConfirmCancel(false)}>
                    Keep it
                  </button>
                </p>
              </>
            ) : (
              <p className="panel__act">
                <button
                  className="btn btn--secondary btn--small"
                  type="button"
                  onClick={() => setConfirmCancel(true)}
                >
                  Cancel this trip
                </button>
              </p>
            )}
          </div>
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

const REASON_WORD: Record<ReportReason, string> = {
  harassment: 'They harassed or threatened someone',
  unsafe: 'Something unsafe happened, or was planned',
  impersonation: 'They are not who they say they are',
  spam: 'Spam, or trying to sell something',
  other: 'Something else',
};
