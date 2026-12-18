import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { createTripSchema, todayIST, TRIP_MODES, type CreateTripInput } from '@saath-home/shared';
import { createTrip } from '@/lib/api';
import { useSession } from '@/lib/session';
import { CitySelect } from '@/components/CitySelect';
import { SelectField, TextField } from '@/components/Field';
import { modeWord } from '@/lib/format';

/**
 * Post a trip.
 *
 * Validated with the same zod schema the Lambda uses, so the two can never
 * disagree about what a valid trip is.
 */
export function NewTrip() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { me } = useSession();

  const [fromCity, setFromCity] = useState(params.get('from') ?? '');
  const [toCity, setToCity] = useState(params.get('to') ?? me?.homeCity ?? '');
  const [date, setDate] = useState(params.get('date') ?? '');
  const [departStart, setDepartStart] = useState('');
  const [departEnd, setDepartEnd] = useState('');
  const [mode, setMode] = useState<CreateTripInput['mode']>('train');
  const [seatsTotal, setSeatsTotal] = useState('2');
  const [notes, setNotes] = useState('');
  const [meetingPoint, setMeetingPoint] = useState('');
  const [womenOnly, setWomenOnly] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const post = useMutation({
    mutationFn: (input: CreateTripInput) => {
      if (!me) throw new Error('Sign in first');
      return createTrip(input, me);
    },
    onSuccess: (trip) => navigate(`/trips/${trip.tripId}`),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = createTripSchema.safeParse({
      fromCity,
      toCity,
      date,
      departStart,
      departEnd,
      mode,
      seatsTotal: Number(seatsTotal),
      notes: notes.trim() || undefined,
      meetingPoint: meetingPoint.trim() || undefined,
      womenOnly,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    post.mutate(parsed.data);
  }

  return (
    <>
      <div className="strip">
        <div className="container strip__in">
          <div>
            <h1>Post your trip home</h1>
            <p className="small">
              Students searching this route and day will see it. You decide who joins.
            </p>
          </div>
        </div>
      </div>

      <section className="gap-s">
        <div className="container">
          <div className="head-block">
            <h2>The route and the hours</h2>
            <p className="lead">
              Anyone whose departure window overlaps yours is a match, and nobody sees your
              trip chat until you accept them.
            </p>
          </div>

          <form className="stack" onSubmit={submit} noValidate>
            <div className="pair">
              <CitySelect
                id="from"
                label="Leaving from"
                value={fromCity}
                onChange={setFromCity}
                exclude={toCity}
                error={errors['fromCity']}
              />
              <CitySelect
                id="to"
                label="Going to"
                value={toCity}
                onChange={setToCity}
                exclude={fromCity}
                error={errors['toCity']}
              />
            </div>

            <div className="pair">
              <TextField
                id="date"
                label="Day you travel"
                type="date"
                min={todayIST()}
                value={date}
                error={errors['date']}
                onChange={(e) => setDate(e.currentTarget.value)}
              />
              <SelectField
                id="mode"
                label="How you are going"
                value={mode}
                error={errors['mode']}
                onChange={(e) => setMode(e.currentTarget.value as CreateTripInput['mode'])}
              >
                {TRIP_MODES.map((m) => (
                  <option key={m} value={m}>
                    {modeWord(m)}
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="pair">
              <TextField
                id="departStart"
                label="Can leave from"
                type="time"
                value={departStart}
                hint="The earliest you could set off."
                error={errors['departStart']}
                onChange={(e) => setDepartStart(e.currentTarget.value)}
              />
              <TextField
                id="departEnd"
                label="Can leave until"
                type="time"
                value={departEnd}
                hint="Anyone whose window overlaps yours is a match."
                error={errors['departEnd']}
                onChange={(e) => setDepartEnd(e.currentTarget.value)}
              />
            </div>

            <SelectField
              id="seatsTotal"
              label="How many others can join"
              value={seatsTotal}
              error={errors['seatsTotal']}
              onChange={(e) => setSeatsTotal(e.currentTarget.value)}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={String(n)}>
                  {n}
                </option>
              ))}
            </SelectField>

            <TextField
              id="meetingPoint"
              label="Where you meet, optional"
              placeholder="IIIT main gate, then one cab to the station"
              maxLength={120}
              value={meetingPoint}
              hint="Only the people you accept ever see this."
              error={errors['meetingPoint']}
              onChange={(e) => setMeetingPoint(e.currentTarget.value)}
            />

            {me?.gender === 'woman' ? (
              <label className="field--check">
                <input
                  id="womenOnly"
                  name="womenOnly"
                  type="checkbox"
                  checked={womenOnly}
                  onChange={(e) => setWomenOnly(e.currentTarget.checked)}
                />
                <span>
                  Open this trip to women only. It will not be listed to anyone else. We
                  verify a college email, not gender, so your approval is still what decides
                  who joins.
                </span>
              </label>
            ) : null}

            <div>
              <label className="field" htmlFor="notes">
                <span>Anything they should know, optional</span>
                <textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  maxLength={200}
                  placeholder="Train 12004, meeting at the hostel gate at 4:40 am, sharing a cab to the station."
                  value={notes}
                  aria-invalid={errors['notes'] ? true : undefined}
                  aria-describedby={errors['notes'] ? 'notes-error' : undefined}
                  onChange={(e) => setNotes(e.currentTarget.value)}
                />
              </label>
              {errors['notes'] ? (
                <p className="help err" id="notes-error" role="alert">
                  {errors['notes']}
                </p>
              ) : null}
            </div>

            <div className="stack__act">
              <button className="btn btn--primary" type="submit" disabled={post.isPending}>
                {post.isPending ? 'Posting' : 'Post this trip'}
              </button>
              {post.isError ? (
                <p className="err" role="alert">
                  That did not post. Try once more.
                </p>
              ) : null}
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
