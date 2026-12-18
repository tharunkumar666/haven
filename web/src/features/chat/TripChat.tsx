import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Profile } from '@saath-home/shared';
import { useTripChat } from './useTripChat';
import { clockTime, firstName } from '@/lib/format';

/**
 * The conversation on one trip, for people who are on it.
 *
 * Grouped by sender rather than one bubble per line, because a travel chat is
 * mostly short bursts from the same person and a name on each turns it into
 * noise.
 */
/** Break a run of messages when the gap is long enough to be a new thought. */
const GROUP_GAP_MS = 5 * 60 * 1000;

export function TripChat({ tripId, me }: { tripId: string; me: Profile }) {
  const { messages, isPending, isError, error, send, isSending, sendError } = useTripChat(
    tripId,
    me,
    true,
  );
  const [text, setText] = useState('');
  const logRef = useRef<HTMLDivElement>(null);

  /**
   * Scroll the log, never the window.
   *
   * scrollIntoView walks every scrollable ancestor, so the old version pushed
   * the whole page down past the route and the condition reading on load. This
   * also leaves the scroll alone when someone is reading back through history.
   */
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 48;
    if (atBottom) log.scrollTop = log.scrollHeight;
  }, [messages.length]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value || isSending) return;
    // The text stays put until the send lands, so a failure does not eat it.
    send(value, () => setText(''));
  }

  return (
    <article className="card" aria-labelledby="talk-head">
      <div className="card__head">
        <h3 id="talk-head">Trip chat</h3>
        <span className="small">this trip only</span>
      </div>
      <div className="card__body">
        <div
          ref={logRef}
          role="log"
          tabIndex={0}
          aria-live="polite"
          aria-relevant="additions"
          aria-label="Trip chat"
        >
          {isError ? (
            <p className="note">
              {error instanceof Error ? error.message : 'The chat could not be loaded.'}
            </p>
          ) : isPending ? (
            <p className="note">Loading the conversation.</p>
          ) : messages.length === 0 ? (
            <p className="note">
              Nothing here yet. Say when and where you are meeting, and the chat keeps it
              straight for everyone.
            </p>
          ) : (
            <ul className="chat">
              {messages.map((m, i) => {
                const mine = m.sender.userId === me.userId;
                const prev = i > 0 ? messages[i - 1] : undefined;
                const runOn =
                  prev?.sender.userId === m.sender.userId &&
                  new Date(m.sentAt).getTime() - new Date(prev.sentAt).getTime() <
                    GROUP_GAP_MS;
                return (
                  <li className={mine ? 'me' : undefined} key={m.messageId}>
                    {runOn ? null : (
                      <span className="by">
                        {mine ? 'You' : firstName(m.sender.name)},{' '}
                        <time dateTime={m.sentAt}>{clockTime(m.sentAt)}</time>
                      </span>
                    )}
                    {m.text}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <form className="composer mt-s" onSubmit={submit}>
          <label className="field" htmlFor="say">
            <span>Write to the trip</span>
            <input
              id="say"
              name="say"
              autoComplete="off"
              value={text}
              maxLength={1000}
              onChange={(e) => setText(e.currentTarget.value)}
            />
          </label>
          <button className="btn" type="submit" disabled={!text.trim() || isSending}>
            {isSending ? 'Sending' : 'Send'}
          </button>
        </form>
        {sendError ? (
          <p className="help err" role="alert">
            That did not send. Your message is still in the box, try again.
          </p>
        ) : null}
      </div>
    </article>
  );
}
