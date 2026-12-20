import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { profileSchema, type Gender } from '@saath-home/shared';
import { listBlocked, unblockUser, updateProfile } from '@/lib/api';
import { useSession } from '@/lib/session';
import { CitySelect } from '@/components/CitySelect';
import { SelectField, TextField } from '@/components/Field';
import { Avatar } from '@/components/Avatar';
import { cityName } from '@/lib/format';

/**
 * Your profile: the three facts other students judge a trip on, and alerts.
 *
 * Also the first screen a new account sees. Cognito knows the address by then,
 * but Haven has no row until this is saved, and the board needs a name and a
 * college before anyone can post or ask.
 */
export function Profile() {
  const { me, setMe, signOut, needsProfile } = useSession();
  const qc = useQueryClient();
  const [name, setName] = useState(me?.name ?? '');
  const [college, setCollege] = useState(me?.college ?? '');
  const [homeCity, setHomeCity] = useState(me?.homeCity ?? '');
  const [gender, setGender] = useState<Gender>(me?.gender ?? 'unsaid');
  const [emailAlerts, setEmailAlerts] = useState(me?.emailAlerts ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const save = useMutation({
    mutationFn: (input: {
      name: string;
      college: string;
      homeCity: string;
      gender: Gender;
      emailAlerts: boolean;
    }) =>
      // Cognito says who is asking, so the id in the path is ignored by the
      // server. A new account has no profile to carry one anyway.
      updateProfile(me?.userId ?? 'me', input),
    onSuccess: (profile) => {
      setMe(profile);
      setSaved(true);
    },
  });

  const blocked = useQuery({
    queryKey: ['me', 'blocks', me?.userId ?? ''],
    queryFn: () => listBlocked(me?.userId ?? ''),
    enabled: Boolean(me),
  });

  const unblock = useMutation({
    mutationFn: (userId: string) => unblockUser(userId, me?.userId ?? ''),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['me'] });
      void qc.invalidateQueries({ queryKey: ['trips'] });
    },
  });

  // A brand new account has no profile yet, which is not an error state.
  if (!me && !needsProfile) return null;

  function submit(e: FormEvent) {
    e.preventDefault();
    setSaved(false);
    const parsed = profileSchema.safeParse({ name, college, homeCity, gender, emailAlerts });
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
    <>
      <div className="strip">
        <div className="container strip__in">
          {me ? (
            <>
              <div>
                <h1>{me.name}</h1>
                <p className="small">
                  {me.college}. Home is {cityName(me.homeCity)}.
                </p>
              </div>
              <Avatar name={me.name} src={me.avatarUrl} size={56} decorative />
            </>
          ) : (
            <div>
              <h1>Tell us who you are</h1>
              <p className="small">
                Your address is verified. This is the last step: the board shows a first
                name and a college, and it needs them before you can post or ask.
              </p>
            </div>
          )}
        </div>
      </div>

      <section className="gap-s">
        <div className="container">
          <div className="head-block">
            <h2>What other students see</h2>
            <p className="lead">
              Students see your first name and college when they find your trip. The rest
              shows once you accept them, or they accept you.
            </p>
          </div>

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

            <SelectField
              id="gender"
              label="Gender"
              value={gender}
              hint="Never shown to another student. It is only what lets you post, or see, a trip that is open to women only."
              onChange={(e) => setGender(e.currentTarget.value as Gender)}
            >
              <option value="unsaid">Rather not say</option>
              <option value="woman">Woman</option>
              <option value="man">Man</option>
              <option value="other">Other</option>
            </SelectField>

            <label className="field--check">
              <input
                id="emailAlerts"
                name="emailAlerts"
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.currentTarget.checked)}
              />
              <span>
                Email me when someone asks to join, and when the fog read on my route turns
                poor
              </span>
            </label>

            <div className="stack__act">
              <button className="btn btn--primary" type="submit" disabled={save.isPending}>
                {save.isPending ? 'Saving' : 'Save changes'}
              </button>
              {saved ? (
                <p className="ok" role="status">
                  Saved.
                </p>
              ) : null}
              {save.isError ? (
                <p className="err" role="alert">
                  That did not save. Try once more.
                </p>
              ) : null}
            </div>
          </form>
        </div>
      </section>

      <section className="gap-s">
        <div className="container split">
          <div>
            <h2>People you blocked</h2>
            <p className="lead">
              Blocking hides their trips from you and yours from them, on every route.
            </p>
          </div>
          <article className="card">
            <div className="card__head">
              <h3>Blocked</h3>
              <span className="small">
                {blocked.isPending ? 'looking' : (blocked.data?.length ?? 0)}
              </span>
            </div>
            <div className="card__body">
              {blocked.isPending ? (
                <p className="note">Loading.</p>
              ) : !blocked.data || blocked.data.length === 0 ? (
                <p className="note">Nobody is blocked.</p>
              ) : (
                <ul className="members">
                  {blocked.data.map((b) => (
                    <li key={b.userId}>
                      <span>
                        <Avatar name={b.name} decorative /> <b>{b.name}</b>, {b.college}
                      </span>
                      <button
                        className="linkish"
                        type="button"
                        disabled={unblock.isPending}
                        onClick={() => unblock.mutate(b.userId)}
                      >
                        Unblock
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        </div>
      </section>

      <section className="band">
        <div className="container bandgrid">
          <div>
            <h2>Signing out</h2>
            <p>You can sign back in with the same college address. Nothing is deleted.</p>
          </div>
          <div>
            <button className="btn" type="button" onClick={signOut}>
              Sign out
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
