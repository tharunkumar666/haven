import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { profileSchema } from '@saath-home/shared';
import { updateProfile } from '@/lib/api';
import { useSession } from '@/lib/session';
import { CitySelect } from '@/components/CitySelect';
import { TextField } from '@/components/Field';
import { Avatar } from '@/components/Avatar';
import { cityName } from '@/lib/format';

/** Your profile: the three facts other students judge a trip on, and alerts. */
export function Profile() {
  const { me, setMe } = useSession();
  const [name, setName] = useState(me?.name ?? '');
  const [college, setCollege] = useState(me?.college ?? '');
  const [homeCity, setHomeCity] = useState(me?.homeCity ?? '');
  const [emailAlerts, setEmailAlerts] = useState(me?.emailAlerts ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const save = useMutation({
    mutationFn: (input: { name: string; college: string; homeCity: string; emailAlerts: boolean }) => {
      if (!me) throw new Error('Sign in first');
      return updateProfile(me.userId, input);
    },
    onSuccess: (profile) => {
      setMe(profile);
      setSaved(true);
    },
  });

  if (!me) return null;

  function submit(e: FormEvent) {
    e.preventDefault();
    setSaved(false);
    const parsed = profileSchema.safeParse({ name, college, homeCity, emailAlerts });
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
    save.mutate(parsed.data);
  }

  return (
    <section className="container hero hero--inner hero--narrow">
      <div className="who">
        <Avatar name={me.name} src={me.avatarUrl} size={56} />
        <div>
          <h1>{me.name}</h1>
          <p className="who__at">
            {me.college}. Home is {cityName(me.homeCity)}.
          </p>
        </div>
      </div>

      <p className="lead">
        Students see your first name and college when they find your trip. The rest shows once
        you accept them, or they accept you.
      </p>

      <form className="stack" onSubmit={submit} noValidate>
        <TextField
          id="name"
          label="Your name"
          autoComplete="name"
          value={name}
          error={errors['name']}
          onChange={(e) => setName(e.currentTarget.value)}
        />
        <TextField
          id="college"
          label="Your college"
          autoComplete="organization"
          value={college}
          error={errors['college']}
          onChange={(e) => setCollege(e.currentTarget.value)}
        />
        <CitySelect
          id="homeCity"
          label="The city you go home to"
          value={homeCity}
          onChange={setHomeCity}
          error={errors['homeCity']}
        />

        <div className="f f--check">
          <input
            className="f__check"
            id="emailAlerts"
            name="emailAlerts"
            type="checkbox"
            checked={emailAlerts}
            onChange={(e) => setEmailAlerts(e.currentTarget.checked)}
          />
          <label htmlFor="emailAlerts">
            Email me when someone asks to join, and when the fog read on my route turns poor
          </label>
        </div>

        <div className="stack__act">
          <button className="btn btn--primary" type="submit" disabled={save.isPending}>
            {save.isPending ? 'Saving' : 'Save changes'}
          </button>
          {saved ? <p className="f__ok" role="status">Saved.</p> : null}
          {save.isError ? (
            <p className="f__error" role="alert">
              That did not save. Try once more.
            </p>
          ) : null}
        </div>
      </form>
    </section>
  );
}
