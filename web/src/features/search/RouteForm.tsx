import { useId, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CITIES, todayIST } from '@saath-home/shared';

/**
 * Where are you going. The only thing the home page asks, and the gate on
 * everything else: nobody is listed until this is answered.
 *
 * Drawn as the theme's notebook card, with the fields inside it.
 */
export function RouteForm({
  initial,
  action = 'Find students going there',
  head = 'Your route',
}: {
  initial?: Partial<{ from: string; to: string; date: string }>;
  action?: string;
  head?: string;
}) {
  const navigate = useNavigate();
  const uid = useId().replace(/:/g, '');
  const [from, setFrom] = useState(initial?.from ?? '');
  const [to, setTo] = useState(initial?.to ?? '');
  const [date, setDate] = useState(initial?.date ?? '');
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!from || !to) return setError('Pick both cities.');
    if (from === to) return setError('Pick two different cities.');
    if (!date) return setError('Pick the day you travel.');
    setError(null);
    navigate(`/search?from=${from}&to=${to}&date=${date}`);
  }

  return (
    <div className="card">
      <div className="card__head">
        <h2>{head}</h2>
        <span className="small">{CITIES.length} cities</span>
      </div>
      <div className="card__body">
        <form className="gate" onSubmit={submit} noValidate>
          <div className="gate__row">
            <label className="field">
              <span>Leaving from</span>
              <select
                id={`${uid}-from`}
                name="from"
                value={from}
                onChange={(e) => setFrom(e.currentTarget.value)}
              >
                <option value="">Choose</option>
                {CITIES.filter((c) => c.slug !== to).map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Going to</span>
              <select
                id={`${uid}-to`}
                name="to"
                value={to}
                onChange={(e) => setTo(e.currentTarget.value)}
              >
                <option value="">Choose</option>
                {CITIES.filter((c) => c.slug !== from).map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="field">
            <span>Day</span>
            <input
              id={`${uid}-date`}
              type="date"
              name="day"
              min={todayIST()}
              value={date}
              onChange={(e) => setDate(e.currentTarget.value)}
            />
          </label>
          <button className="btn btn--primary" type="submit">
            {action}
          </button>
          <p className="help" role="alert">
            {error ?? ''}
          </p>
        </form>
      </div>
      <div className="card__foot">
        <p className="small">
          Students only, verified by college email. The cities are weighted to the North
          Indian fog belt.
        </p>
      </div>
    </div>
  );
}
