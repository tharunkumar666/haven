import { useId, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { todayIST } from '@saath-home/shared';
import { CitySelect } from '@/components/CitySelect';
import { TextField } from '@/components/Field';

/**
 * Where are you going. The only thing the home page asks for, and the gate on
 * everything else: nobody sees who is travelling until this is answered.
 */
export interface RouteFormValues {
  from: string;
  to: string;
  date: string;
}

export function RouteForm({
  initial,
  action = 'Find people on this route',
  compact = false,
}: {
  initial?: Partial<RouteFormValues>;
  action?: string;
  compact?: boolean;
}) {
  const navigate = useNavigate();
  const uid = useId().replace(/:/g, '');
  const [from, setFrom] = useState(initial?.from ?? '');
  const [to, setTo] = useState(initial?.to ?? '');
  const [date, setDate] = useState(initial?.date ?? '');
  const [errors, setErrors] = useState<Partial<Record<keyof RouteFormValues, string>>>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: Partial<Record<keyof RouteFormValues, string>> = {};
    if (!from) next.from = 'Pick where you are leaving from';
    if (!to) next.to = 'Pick where you are going';
    if (from && to && from === to) next.to = 'Pick two different cities';
    if (!date) next.date = 'Pick the day you travel';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    navigate(`/search?from=${from}&to=${to}&date=${date}`);
  }

  return (
    <form className={`routeform${compact ? ' routeform--compact' : ''}`} onSubmit={submit} noValidate>
      <div className="routeform__row">
        <CitySelect
          id={`${uid}-from`}
          label="Leaving from"
          value={from}
          onChange={setFrom}
          exclude={to}
          error={errors.from}
        />
        <CitySelect
          id={`${uid}-to`}
          label="Going to"
          value={to}
          onChange={setTo}
          exclude={from}
          error={errors.to}
        />
        <TextField
          id={`${uid}-date`}
          label="Day you travel"
          type="date"
          min={todayIST()}
          value={date}
          error={errors.date}
          onChange={(e) => setDate(e.currentTarget.value)}
        />
        <div className="routeform__go">
          <button className="btn btn--primary" type="submit">
            {action}
          </button>
        </div>
      </div>
    </form>
  );
}
