import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { isCollegeEmail, useSession } from '@/lib/session';
import { TextField } from '@/components/Field';

/**
 * Sign in with a college address.
 *
 * Cognito does the real work, with a preSignUp Lambda that refuses anything
 * that is not a college domain. The domain check runs here too, so the person
 * is told before a round trip rather than after it.
 */
export function SignIn() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();

  const next = params.get('next') ?? '/trips';

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!isCollegeEmail(email)) {
      setError('Use your college address, the one ending in .ac.in or .edu.');
      return;
    }
    signIn(email);
    navigate(next, { replace: true });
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
            <h2>Your college email</h2>
            <span className="small">students only</span>
          </div>
          <div className="card__body">
            <form className="gate" onSubmit={submit} noValidate>
              <TextField
                id="email"
                label="College email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@iiitd.ac.in"
                value={email}
                error={error}
                onChange={(e) => {
                  setEmail(e.currentTarget.value);
                  setError(undefined);
                }}
              />
              <button className="btn btn--primary" type="submit">
                Continue
              </button>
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
