import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Profile } from '@saath-home/shared';
import { useTripChat } from './useTripChat';
import { Avatar } from '@/components/Avatar';
import { clockTime, firstName } from '@/lib/format';

/**
 * The conversation on one trip, for people who are on it.
 *
 * Grouped by sender rather than one bubble per line, because a travel chat is
 * mostly short bursts from the same person and a bubble each turns it into
 * noise.
 */
export function TripChat({ tripId, me }: { tripId: string; me: Profile }) {
  const { messages, isPending, isError, error, send, isSending } = useTripChat(tripId, me, true);
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value || isSending) return;
    send(value);
    setText('');
  }

  return (
    <section className="talk" aria-labelledby="talk-head">
      <h2 className="talk__head" id="talk-head">
        Trip chat
      </h2>

      <div className="talk__log" role="log" aria-live="polite" aria-label="Trip chat">
        {isError ? (
          <p className="talk__state">
            {error instanceof Error ? error.message : 'The chat could not be loaded.'}
          </p>
        ) : isPending ? (
          <p className="talk__state">Loading the conversation.</p>
        ) : messages.length === 0 ? (
          <p className="talk__state">
            Nothing here yet. Say when and where you are meeting, and the chat keeps it
            straight for everyone.
          </p>
        ) : (
          messages.map((m, i) => {
            const mine = m.sender.userId === me.userId;
            const runOn = i > 0 && messages[i - 1]?.sender.userId === m.sender.userId;
            return (
              <div className={`say${mine ? ' say--mine' : ''}${runOn ? ' say--run' : ''}`} key={m.messageId}>
                {runOn ? (
                  <span className="say__gap" aria-hidden="true" />
                ) : (
                  <Avatar name={m.sender.name} src={m.sender.avatarUrl} size={28} />
                )}
                <div className="say__body">
                  {runOn ? null : (
                    <div className="say__who">
                      {mine ? 'You' : firstName(m.sender.name)}
                      <span className="say__at">{clockTime(m.sentAt)}</span>
                    </div>
                  )}
                  <p className="say__text">{m.text}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <form className="talk__form" onSubmit={submit}>
        <label className="visually-hidden" htmlFor="say">
          Message this trip
        </label>
        <input
          className="f__input"
          id="say"
          name="say"
          autoComplete="off"
          placeholder="Write a message"
          value={text}
          maxLength={1000}
          onChange={(e) => setText(e.currentTarget.value)}
        />
        <button className="btn btn--primary" type="submit" disabled={!text.trim() || isSending}>
          {isSending ? 'Sending' : 'Send'}
        </button>
      </form>
    </section>
  );
}
