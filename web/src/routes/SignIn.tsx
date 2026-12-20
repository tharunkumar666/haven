import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useSession } from '@/lib/session';
import { localPath } from '@/lib/localPath';


/**
 * Sign in, against the Cognito pool.
 *
 * There is deliberately no college address check here. The gate is on who can
 * open an account, and that is the pool's preSignUp Lambda, which runs at sign
 * up. Checking again at sign in gates nothing: the account already exists and
 * was already vetted. It only locks out someone whose address has since
 * changed, which is exactly what a college does when it renames a domain or
 * moves a student to an alumni address. Sign up still refuses a public mailbox.
 */
export function SignIn() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { signIn } = useSession();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const next = localPath(params.get('next'));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setError('Enter the email you signed up with.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await signIn(email, password);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not work.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="gap-s">
      <div className="container split">
        <div>
          <h1>Sign in</h1>
          <p className="lead">
            Haven is students only. Your college address is what keeps it that way.
          </p>
          <dl className="facts">
            <div>
              <dt>One address, one account</dt>
              <dd>Your email is never shown to another student.</dd>
            </div>
            <div>
              <dt>No money moves</dt>
              <dd>No payments pass through Haven.</dd>
            </div>
          </dl>
        </div>

        <div className="card">
          <div className="card__head">
            <h2>Welcome back</h2>
            <span className="small">students only</span>
          </div>
          <div className="card__body">
            <form className="gate" onSubmit={submit} noValidate>
              <label className="field">
                <span>Email</span>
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
                <span>Password</span>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.currentTarget.value);
                    setError(undefined);
                  }}
                />
              </label>
              <button className="btn btn--primary" type="submit" disabled={busy}>
                {busy ? 'Signing in' : 'Continue'}
              </button>
              <p className="help" role="alert">
                {error ?? ''}
              </p>
            </form>
          </div>
          <div className="card__foot">
            <p className="small">
              First time here? <Link to="/signup">Create your account</Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
