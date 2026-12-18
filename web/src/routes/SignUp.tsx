import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isCollegeEmail, useSession } from '@/lib/session';
import type { Gender } from '@saath-home/shared';
import { CitySelect } from '@/components/CitySelect';
import { SelectField, TextField } from '@/components/Field';

/**
 * Create an account, in two steps on one screen.
 *
 * The address first, then the code and who you are. Keeping both steps on one
 * route means the back button never strands anyone halfway through, which is
 * the usual failure of a three-page sign-up.
 */
export function SignUp() {
  const navigate = useNavigate();
  const { pendingEmail, startSignUp, confirmSignUp } = useSession();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [college, setCollege] = useState('');
  const [homeCity, setHomeCity] = useState('');
  const [gender, setGender] = useState<Gender>('unsaid');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submitEmail(e: FormEvent) {
    e.preventDefault();
    if (!isCollegeEmail(email)) {
      setEmailError('Use your college address, the one ending in .ac.in or .edu.');
      return;
    }
    startSignUp(email);
  }

  function submitDetails(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (code.trim().length < 4) next['code'] = 'Enter the code from your inbox';
    if (name.trim().length < 2) next['name'] = 'Tell us your name';
    if (college.trim().length < 2) next['college'] = 'Which college?';
    if (!homeCity) next['homeCity'] = 'Pick the city you go home to';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    confirmSignUp(code.trim(), name.trim(), college.trim(), homeCity, gender);
    navigate('/trips', { replace: true });
  }

  if (!pendingEmail) {
    return (
      <section className="container hero hero--inner hero--narrow">
        <h1>Create your account</h1>
        <p className="lead">
          One address, one account. We send a code to check the inbox is yours, and your
          address is never shown to anyone.
        </p>
        <form className="stack" onSubmit={submitEmail} noValidate>
          <TextField
            id="email"
            label="College email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@iiitd.ac.in"
            value={email}
            error={emailError}
            onChange={(e) => {
              setEmail(e.currentTarget.value);
              setEmailError(undefined);
            }}
          />
          <div className="stack__act">
            <button className="btn btn--primary" type="submit">
              Send me a code
            </button>
          </div>
        </form>
        <p className="sec__more">
          Already have an account? <Link to="/signin">Sign in</Link>
        </p>
      </section>
    );
  }

  return (
    <section className="container hero hero--inner hero--narrow">
      <h1>Check your inbox</h1>
      <p className="lead">We sent a six digit code to {pendingEmail}. It is good for an hour.</p>
      <form className="stack" onSubmit={submitDetails} noValidate>
        <TextField
          id="code"
          label="The code"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          maxLength={6}
          value={code}
          error={errors['code']}
          onChange={(e) => setCode(e.currentTarget.value)}
        />
        <TextField
          id="name"
          label="Your name"
          autoComplete="name"
          placeholder="Priya Sharma"
          hint="Only your first name shows on the board. The rest appears once someone accepts you."
          value={name}
          error={errors['name']}
          onChange={(e) => setName(e.currentTarget.value)}
        />
        <TextField
          id="college"
          label="Your college"
          autoComplete="organization"
          placeholder="IIIT Delhi"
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
        <div className="stack__act">
          <button className="btn btn--primary" type="submit">
            Create my account
          </button>
        </div>
      </form>
    </section>
  );
}
