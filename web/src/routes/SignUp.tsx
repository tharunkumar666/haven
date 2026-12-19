import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isCollegeEmail, useSession } from '@/lib/session';

/**
 * Create an account, in two steps on one screen.
 *
 * The address and a password first, then the code from the inbox. Keeping both
 * steps on one route means the back button never strands anyone halfway, which
 * is the usual failure of a three-page sign-up.
 *
 * Who you are comes after, on the profile screen, because the board needs a
 * name and a college and the account does not exist until the code is in.
 */
export function SignUp() {
  const navigate = useNavigate();
  const { pendingEmail, signUp, confirmSignUp, resendCode, signIn } = useSession();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [note, setNote] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  async function submitAddress(e: FormEvent) {
    e.preventDefault();
    if (!isCollegeEmail(email)) {
      setError('Use your college address, the one ending in .ac.in or .edu.');
      return;
    }
    if (password.length < 10) {
      setError('Use at least 10 characters, with an upper case letter and a number.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await signUp(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not work.');
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(e: FormEvent) {
    e.preventDefault();
    if (code.trim().length < 4) {
      setError('Enter the code from your inbox.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await confirmSignUp(code);
      // Straight in, so nobody has to type the password they just chose.
      await signIn(pendingEmail ?? email, password);
      navigate('/profile', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not work.');
    } finally {
      setBusy(false);
    }
  }

  if (!pendingEmail) {
    return (
      <section className="gap-s">
        <div className="container split">
          <div>
            <h1>Create your account</h1>
            <p className="lead">
              One address, one account. We send a code to check the inbox is yours.
            </p>
            <dl className="facts">
              <div>
                <dt>Students only</dt>
                <dd>A college address, verified. Public mailboxes are refused.</dd>
              </div>
              <div>
                <dt>Your email stays yours</dt>
                <dd>It is never shown to another student.</dd>
              </div>
            </dl>
          </div>

          <div className="card">
            <div className="card__head">
              <h2>Your college email</h2>
              <span className="small">step 1 of 2</span>
            </div>
            <div className="card__body">
              <form className="gate" onSubmit={submitAddress} noValidate>
                <label className="field">
                  <span>College email</span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    placeholder="you@iiitd.ac.in"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.currentTarget.value);
                      setError(undefined);
                    }}
                  />
                </label>
                <label className="field">
                  <span>Choose a password</span>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.currentTarget.value);
                      setError(undefined);
                    }}
                  />
                </label>
                <button className="btn btn--primary" type="submit" disabled={busy}>
                  {busy ? 'Sending the code' : 'Send me a code'}
                </button>
                <p className="help" role="alert">
                  {error ?? 'At least 10 characters, with an upper case letter and a number.'}
                </p>
              </form>
            </div>
            <div className="card__foot">
              <p className="small">
                Already have an account? <Link to="/signin">Sign in</Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="gap-s">
      <div className="container split">
        <div>
          <h1>Check your inbox</h1>
          <p className="lead">
            We sent a six digit code to {pendingEmail}. It is good for an hour.
          </p>
        </div>

        <div className="card">
          <div className="card__head">
            <h2>The code</h2>
            <span className="small">step 2 of 2</span>
          </div>
          <div className="card__body">
            <form className="gate" onSubmit={submitCode} noValidate>
              <label className="field">
                <span>Six digit code</span>
                <input
                  id="code"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="123456"
                  maxLength={6}
                  value={code}
                  onChange={(e) => {
                    setCode(e.currentTarget.value);
                    setError(undefined);
                  }}
                />
              </label>
              <button className="btn btn--primary" type="submit" disabled={busy}>
                {busy ? 'Checking' : 'Confirm and continue'}
              </button>
              <p className="help" role="alert">
                {error ?? note ?? ''}
              </p>
            </form>
          </div>
          <div className="card__foot">
            <p className="small">
              Nothing arrived?{' '}
              <button
                className="linkish"
                type="button"
                onClick={async () => {
                  setError(undefined);
                  try {
                    await resendCode();
                    setNote('Sent again. It can take a minute.');
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'That did not work.');
                  }
                }}
              >
                Send it again
              </button>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
