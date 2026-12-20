import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { askAssistant } from '@/lib/api';

/**
 * A question about the board that is already on screen.
 *
 * The server builds the model's context from this same route and day, so the
 * answer can only come from trips the asker could already read: no surname, no
 * email, nothing from another route. It says so on the page, because a person
 * deciding whether to type a question deserves to know what is read.
 */
export function AskBox({ from, to, date }: { from: string; to: string; date: string }) {
  const [question, setQuestion] = useState('');

  const ask = useMutation({
    mutationFn: (q: string) => askAssistant({ from, to, date }, q),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (q.length < 3) return;
    ask.mutate(q);
  }

  return (
    <article className="card">
      <div className="card__head">
        <h2>Ask about this board</h2>
        <span className="small">
          {ask.data ? `${ask.data.remainingToday} left today` : 'ten a day'}
        </span>
      </div>
      <div className="card__body">
        <form className="ask" onSubmit={submit}>
          <label className="field">
            <span>Your question</span>
            <input
              id="ask"
              name="question"
              type="text"
              autoComplete="off"
              maxLength={300}
              placeholder="Is anyone leaving before 8am?"
              value={question}
              onChange={(e) => setQuestion(e.currentTarget.value)}
            />
          </label>
          <button
            className="btn btn--primary"
            type="submit"
            disabled={ask.isPending || question.trim().length < 3}
          >
            {ask.isPending ? 'Reading the board' : 'Ask'}
          </button>
        </form>

        {ask.isError ? (
          <p className="ask__out" role="alert">
            {ask.error instanceof Error ? ask.error.message : 'That did not work.'}
          </p>
        ) : ask.data ? (
          <p className="ask__out">{ask.data.answer}</p>
        ) : null}
      </div>
      <div className="card__foot">
        <p className="small">
          Answered only from the trips above. It cannot see a surname, an email, or any other
          day.
        </p>
      </div>
    </article>
  );
}
