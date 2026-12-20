import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { REPORT_REASONS, type ReportReason } from '@saath-home/shared';
import { Loading, TripSkeleton } from '@/components/Skeleton';
import {
  blockUser,
  cancelTrip,
  decideRequest,
  getShareLink,
  getTrip,
  reportUser,
  requestJoin,
} from '@/lib/api';
import { useSession } from '@/lib/session';
import { SurveyMap } from '@/components/SurveyMap';
import { VisibilityScale } from '@/components/VisibilityScale';
import { TripChat } from '@/features/chat/TripChat';
import { cityName, firstName, formatDate, modeWord, seatsLabel } from '@/lib/format';
import { stateOf } from '@/lib/reading';

/**
 * One trip, revealed in layers.
 *
 * Anyone signed in sees the route, the window and the reading. Full name, the
 * notes, the meeting point, who else is on it and the chat are for the owner
 * and accepted members. The requests list is the owner's alone. TripView
 * carries that cut as a type, so a screen cannot render what the server would
 * not have sent.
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
    void qc.invalidateQueries({ queryKey: ['me'] });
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
      <section className="gap-s">
        <div className="container">
          <Loading what="Opening this trip.">
            <TripSkeleton />
          </Loading>
        </div>
      </section>
    );
  }

  if (isError || !data) {
    return (
      <section className="gap-s">
        <div className="container head-block">
          <h1>That trip is not here</h1>
          <p className="lead">
            {error instanceof Error ? error.message : 'It may have been cancelled.'}
          </p>
          <p>
            <Link className="btn btn--primary" to="/">
              Start a new search
            </Link>
          </p>
        </div>
      </section>
    );
  }

  const { trip, viewerRole, seatsLeft, members, requests } = data;
  const onTrip = viewerRole === 'owner' || viewerRole === 'member';
  const reading = stateOf(trip.latestAlert);
  const owner = firstName(trip.owner.name);

  return (
    <>
      <div className="strip">
        <div className="container strip__in">
          <div>
            <h1>
              {cityName(trip.fromCity)} to {cityName(trip.toCity)}, {trip.departStart}
            </h1>
            <p className="small">
              {formatDate(trip.date)}, leaving between {trip.departStart} and {trip.departEnd}{' '}
              by {modeWord(trip.mode).toLowerCase()}.{' '}
              {onTrip ? `${trip.owner.name} posted it.` : `${owner} posted it.`}
            </p>
          </div>
          {onTrip ? (
            <a className="btn btn--primary" href="#chat">
              Open the trip chat
            </a>
          ) : null}
        </div>
      </div>

      <section className="gap-s">
        <div className="container split split--flip">
          <figure className="routemap">
            <SurveyMap />
          </figure>
          <article className="card">
            <div className="card__head">
              <h2>The reading</h2>
              <span className="small">
                {reading.tone === 'pending' ? 'not yet taken' : 'three hours out'}
              </span>
            </div>
            <div className="card__body">
              <span className={`state state--${reading.tone}`}>{reading.word}</span>
              <span className="verdict verdict--big">{reading.headline}</span>
              <p className="small mt-s">{reading.sentence}</p>
              {reading.metres !== undefined ? (
                <figure className="reading__fig">
                  <VisibilityScale metres={reading.metres} />
                  <figcaption className="caption">
                    The darker band is poor, under 200 m.
                  </figcaption>
                </figure>
              ) : null}
            </div>
          </article>
        </div>
      </section>

      {trip.womenOnly ? (
        <section className="gap-s">
          <div className="container">
            <p className="note">
              <span className="state state--heads">Women only</span> {owner} set this trip open
              to women. Haven verifies a college email, not gender, so it is their choice and
              their approval, not a check Haven can make.
            </p>
          </div>
        </section>
      ) : null}

      <section>
        <div className="container layout">
          <div>
            <h2>{onTrip ? 'Who is on it, and where you meet' : 'What opens if they accept'}</h2>

            {onTrip && members ? (
              <ul className="members mt">
                {members.map((m) => (
                  <li key={m.userId}>
                    <span>
                      <b>{m.userId === me?.userId ? 'You' : m.name}</b>, {m.college}
                    </span>
                    <span className="small">
                      {m.role === 'owner' ? 'Posted this trip' : 'Approved by the poster'}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}

            <dl className="facts">
              {onTrip ? (
                <div>
                  <dt>Meeting point</dt>
                  <dd>{trip.meetingPoint ?? `Not set yet by ${owner}.`}</dd>
                </div>
              ) : (
                <div>
                  <dt>Meeting point</dt>
                  <dd>Shown once you are on the trip.</dd>
                </div>
              )}
              <div>
                <dt>The line</dt>
                <dd>
                  {cityName(trip.fromCity)} to {cityName(trip.toCity)} by{' '}
                  {modeWord(trip.mode).toLowerCase()}.
                </dd>
              </div>
              <div>
                <dt>Room</dt>
                <dd>
                  <span className="num">{seatsLabel(seatsLeft)}</span> on this trip.
                </dd>
              </div>
              {onTrip && trip.notes ? (
                <div>
                  <dt>{viewerRole === 'owner' ? 'What you said' : `What ${owner} said`}</dt>
                  <dd>{trip.notes}</dd>
                </div>
              ) : null}
            </dl>

            {viewerRole === 'none' ? (
              <article className="card mt">
                <div className="card__head">
                  <h3>Ask to travel together</h3>
                  <span className="small">
                    {owner}, {trip.owner.college}
                  </span>
                </div>
                <div className="card__body">
                  {seatsLeft <= 0 ? (
                    <p className="note">
                      No room left on this trip. The other trips on this route are still open.
                    </p>
                  ) : (
                    <form
                      className="gate"
                      onSubmit={(e: FormEvent) => {
                        e.preventDefault();
                        join.mutate();
                      }}
                    >
                      <label className="field">
                        <span>Your note to {owner}</span>
                        <input
                          id="note"
                          name="note"
                          type="text"
                          autoComplete="off"
                          maxLength={200}
                          placeholder="Same college, I have one bag."
                          value={note}
                          onChange={(e) => setNote(e.currentTarget.value)}
                        />
                      </label>
                      <button
                        className="btn btn--primary"
                        type="submit"
                        disabled={join.isPending}
                      >
                        {join.isPending ? 'Sending' : 'Send request'}
                      </button>
                      <p className="help" role="alert">
                        {join.isError ? 'That did not send. Try once more.' : ''}
                      </p>
                    </form>
                  )}
                </div>
                <div className="card__foot">
                  <p className="small">
                    {owner} sees your first name, your college and the note. The chat does not
                    open until they accept.
                  </p>
                </div>
              </article>
            ) : null}

            {viewerRole === 'requested' ? (
              <p className="note mt">
                Your request is with {owner}. The trip chat opens here if they accept.
              </p>
            ) : null}

            {viewerRole === 'declined' ? (
              <div className="note mt">
                <h3>Not this time</h3>
                <p>
                  {owner} did not take this request. Other students are going the same way.
                </p>
                <p className="mt-s">
                  <Link
                    className="btn btn--sm"
                    to={`/search?from=${trip.fromCity}&to=${trip.toCity}&date=${trip.date}`}
                  >
                    See the rest of this route
                  </Link>
                </p>
              </div>
            ) : null}

            {viewerRole === 'owner' ? (
              <article className="card mt">
                <div className="card__head">
                  <h3>Requests to join</h3>
                  <span className="small">{requests?.length ?? 0} waiting</span>
                </div>
                <div className="card__body">
                  {!requests || requests.length === 0 ? (
                    <p className="note">
                      Nobody has asked yet. Your trip stays on the board for this route.
                    </p>
                  ) : (
                    <ul className="members">
                      {requests.map((r) => (
                        <li key={r.user.userId}>
                          {/*
                            Who is asking, then what they said, on separate
                            lines. The note is a stranger's own words and is
                            the thing the poster is deciding on, so it is not
                            run together with their college.
                          */}
                          <span className="asker">
                            <span className="asker__who">
                              <b>{r.user.name}</b>, {r.user.college}
                            </span>
                            {r.message ? (
                              <span className="asker__said">{r.message}</span>
                            ) : null}
                          </span>
                          <span className="keys">
                            <button
                              className="btn btn--sm btn--primary"
                              type="button"
                              disabled={decide.isPending}
                              onClick={() =>
                                decide.mutate({ userId: r.user.userId, decision: 'accepted' })
                              }
                            >
                              Accept
                            </button>
                            <button
                              className="btn btn--sm"
                              type="button"
                              disabled={decide.isPending}
                              onClick={() =>
                                decide.mutate({ userId: r.user.userId, decision: 'declined' })
                              }
                            >
                              Decline
                            </button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            ) : null}
          </div>

          <aside className="panel">
            <div className="panel__body">
              <h3>Keeping it safe</h3>
              <p className="small">
                Everyone here was verified by a college email, and {owner} approved every
                request themselves.
              </p>

              {onTrip ? (
                <>
                  <p>
                    <button
                      className="btn btn--sm"
                      type="button"
                      disabled={share.isPending}
                      onClick={() => share.mutate()}
                    >
                      {share.isPending ? 'Making the link' : 'Send a parent the link'}
                    </button>
                  </p>
                  {shareUrl ? (
                    <p className="share small" role="status">
                      {shareCopied ? 'Copied to your clipboard.' : 'Copy this and send it.'}
                      <code>{shareUrl}</code>
                    </p>
                  ) : null}
                  {/*
                    This was two checkboxes that were wired to nothing. The
                    reading email is real and is switched on in your profile,
                    so it says that and links there. A request email is not
                    built, and a page that says so is better than a tick box
                    that quietly promises it.
                  */}
                  <p className="small mt-s">
                    {me?.emailAlerts
                      ? 'If the reading is poor before you leave, Haven emails you.'
                      : 'Haven can email you if the reading is poor before you leave.'}{' '}
                    <Link to="/profile">
                      {me?.emailAlerts ? 'Change that in your profile' : 'Switch that on'}
                    </Link>
                    . There is no email for a new request yet; the requests show up here.
                  </p>
                </>
              ) : null}

              {me && viewerRole !== 'owner' ? (
                <div className="mt-s">
                  {reportDone ? (
                    <p className="small" role="status">
                      Reported. Nothing you wrote is shown to them.
                    </p>
                  ) : reportOpen ? (
                    <form
                      className="gate"
                      onSubmit={(e: FormEvent) => {
                        e.preventDefault();
                        report.mutate({ userId: trip.owner.userId });
                      }}
                    >
                      <label className="field">
                        <span>What happened</span>
                        <select
                          id="reason"
                          value={reportReason}
                          onChange={(e) =>
                            setReportReason(e.currentTarget.value as ReportReason)
                          }
                        >
                          {REPORT_REASONS.map((r) => (
                            <option key={r} value={r}>
                              {REASON_WORD[r]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="field">
                        <span>Anything else, optional</span>
                        <textarea
                          id="detail"
                          rows={3}
                          maxLength={500}
                          value={reportDetail}
                          onChange={(e) => setReportDetail(e.currentTarget.value)}
                        />
                      </label>
                      <span className="keys">
                        <button
                          className="btn btn--sm btn--primary"
                          type="submit"
                          disabled={report.isPending}
                        >
                          {report.isPending ? 'Sending' : 'Send the report'}
                        </button>
                        <button
                          className="linkish"
                          type="button"
                          onClick={() => setReportOpen(false)}
                        >
                          Never mind
                        </button>
                      </span>
                    </form>
                  ) : (
                    <p className="keys">
                      <button
                        className="btn btn--sm"
                        type="button"
                        onClick={() => setReportOpen(true)}
                      >
                        Report {owner}
                      </button>
                      <button
                        className="btn btn--sm"
                        type="button"
                        disabled={block.isPending}
                        onClick={() => block.mutate({ userId: trip.owner.userId })}
                      >
                        Block
                      </button>
                    </p>
                  )}
                </div>
              ) : null}

              <div className="sos sos--light">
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

              {viewerRole === 'owner' && trip.status !== 'cancelled' ? (
                <div className="mt-s">
                  {confirmCancel ? (
                    <>
                      <p className="small">
                        Everyone on it loses the chat, and it comes off the board. This cannot
                        be undone.
                      </p>
                      <p className="keys">
                        <button
                          className="btn btn--sm btn--primary"
                          type="button"
                          disabled={drop.isPending}
                          onClick={() => drop.mutate()}
                        >
                          {drop.isPending ? 'Cancelling' : 'Yes, cancel it'}
                        </button>
                        <button
                          className="linkish"
                          type="button"
                          onClick={() => setConfirmCancel(false)}
                        >
                          Keep it
                        </button>
                      </p>
                    </>
                  ) : (
                    <p>
                      <button
                        className="btn btn--sm"
                        type="button"
                        onClick={() => setConfirmCancel(true)}
                      >
                        Cancel this trip
                      </button>
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </aside>
        </div>
      </section>

      {onTrip && me ? (
        <section id="chat" className="gap-l">
          <div className="container split">
            <div>
              <h2>The chat, open to this trip only</h2>
              <p className="lead">
                Open only to the people on the trip. Nobody on the board can read it.
              </p>
              <dl className="facts">
                <div>
                  <dt>{members?.length ?? 0} on this trip</dt>
                  <dd>{members?.map((m) => firstName(m.name)).join(', ')}</dd>
                </div>
                <div>
                  <dt>Report and block</dt>
                  <dd>On any member, at any point.</dd>
                </div>
              </dl>
            </div>
            <TripChat tripId={tripId} me={me} />
          </div>
        </section>
      ) : null}
    </>
  );
}

const REASON_WORD: Record<ReportReason, string> = {
  harassment: 'They harassed or threatened someone',
  unsafe: 'Something unsafe happened, or was planned',
  impersonation: 'They are not who they say they are',
  spam: 'Spam, or trying to sell something',
  other: 'Something else',
};
