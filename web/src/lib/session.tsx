import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { createCognitoAuth } from 'amazon-cognito-identity-js';
import type { Profile } from '@saath-home/shared';
import { getProfile, setTokenSource } from './api';

/**
 * Who is signed in, on Amazon Cognito.
 *
 * The pool refuses anything that is not a college address, in a preSignUp
 * Lambda. The check below runs first only so someone is told before a round
 * trip; the server is what decides.
 *
 * Cognito keeps and refreshes its own tokens, so nothing here stores one. The
 * API client is handed a function instead and asks for a fresh ID token on
 * every request, because an hour-old token is the commonest way an app like
 * this starts failing silently.
 */

const POOL_ID = import.meta.env['VITE_COGNITO_USER_POOL_ID'] as string | undefined;
const CLIENT_ID = import.meta.env['VITE_COGNITO_CLIENT_ID'] as string | undefined;

/** Null when the app runs on its local store with no AWS behind it. */
const auth =
  POOL_ID && CLIENT_ID
    ? createCognitoAuth({ userPoolId: POOL_ID, clientId: CLIENT_ID })
    : null;

export const hasCognito = (): boolean => auth !== null;

const PUBLIC_DOMAINS = new Set([
  'gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com',
  'live.com', 'proton.me', 'protonmail.com', 'icloud.com', 'rediffmail.com',
]);

export function isCollegeEmail(email: string): boolean {
  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2) return false;
  if (!parts[0]) return false;
  const domain = parts[1];
  if (!domain || !domain.includes('.')) return false;
  if (PUBLIC_DOMAINS.has(domain)) return false;
  return /\.(ac\.in|edu|edu\.in|ernet\.in)$/.test(domain);
}

/**
 * Whether the account that just signed in is an administrator.
 *
 * Nothing here says which accounts those are. Membership of the `admin` group
 * is held on the account in Cognito and arrives as a claim on the token the
 * pool has just issued, so the answer comes from the server every time. No
 * address is listed in this app, and none is published to anyone's browser.
 */
const ADMIN_GROUP = 'admin';

async function isAdmin(): Promise<boolean> {
  if (!auth) return false;
  try {
    const session = await auth.fetchAuthSession();
    const claim = session.tokens?.idToken?.payload?.['cognito:groups'];
    return Array.isArray(claim) && claim.includes(ADMIN_GROUP);
  } catch {
    return false;
  }
}

/** Cognito's messages are written for developers. These are for students. */
function readable(e: unknown): string {
  const name = (e as { name?: string })?.name ?? '';
  const message = (e as { message?: string })?.message ?? 'That did not work.';
  switch (name) {
    case 'UserNotFoundException':
    case 'NotAuthorizedException':
      return 'That email and password do not match an account.';
    case 'UsernameExistsException':
      return 'There is already an account on that address. Sign in instead.';
    case 'CodeMismatchException':
      return 'That code is not right. Check the latest email.';
    case 'ExpiredCodeException':
      return 'That code has expired. Ask for a new one.';
    case 'InvalidPasswordException':
      return 'Use at least 10 characters, with an upper case letter and a number.';
    case 'TooManyRequestsException':
      return 'Too many tries. Wait a minute and go again.';
    default:
      // The preSignUp Lambda's refusal arrives as a plain message, and it is
      // already written for a student, so it is passed through as it is.
      return message;
  }
}

export interface Session {
  me: Profile | null;
  /** True until the stored Cognito session has been checked on first paint. */
  loading: boolean;
  /** Set between sign-up and the code, so the verify step knows the address. */
  pendingEmail: string | null;
  /** True when Cognito knows you but Haven has no profile row yet. */
  needsProfile: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  confirmSignUp: (code: string) => Promise<void>;
  resendCode: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  setMe: (p: Profile) => void;
}

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMeState] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);

  // The API client asks per request rather than being handed a token, so a
  // refresh inside Cognito is picked up without anything here firing.
  useEffect(() => {
    setTokenSource(async () => {
      if (!auth) return null;
      try {
        const session = await auth.fetchAuthSession();
        return session.tokens?.idToken?.toString() ?? null;
      } catch {
        return null;
      }
    });
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      const profile = await getProfile('me');
      setMeState(profile);
      setNeedsProfile(false);
    } catch {
      // Signed in to Cognito, but Haven has no profile row yet. That is the
      // normal state between confirming an address and filling in the form.
      setMeState(null);
      setNeedsProfile(true);
    }
  }, []);

  // Pick up a session left by a previous visit.
  useEffect(() => {
    let live = true;
    if (!auth) {
      setLoading(false);
      return;
    }
    auth
      .fetchAuthSession()
      .then((session) => {
        if (!live) return;
        if (!session.tokens?.idToken) return;
        return loadProfile();
      })
      .catch(() => undefined)
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [loadProfile]);

  const value = useMemo<Session>(
    () => ({
      me,
      loading,
      pendingEmail,
      needsProfile,

      signUp: async (email, password) => {
        if (!auth) throw new Error('Sign up is not available here.');
        const username = email.trim().toLowerCase();
        try {
          await auth.signUp({
            username,
            password,
            options: { userAttributes: { email: username } },
          });
          setPendingEmail(username);
        } catch (e) {
          throw new Error(readable(e));
        }
      },

      confirmSignUp: async (code) => {
        if (!auth || !pendingEmail) throw new Error('Start again from sign up.');
        try {
          await auth.confirmSignUp({
            username: pendingEmail,
            confirmationCode: code.trim(),
          });
        } catch (e) {
          throw new Error(readable(e));
        }
      },

      resendCode: async () => {
        if (!auth || !pendingEmail) throw new Error('Start again from sign up.');
        try {
          await auth.resendSignUpCode({ username: pendingEmail });
        } catch (e) {
          throw new Error(readable(e));
        }
      },

      signIn: async (email, password) => {
        if (!auth) throw new Error('Sign in is not available here.');
        const username = email.trim().toLowerCase();
        try {
          // Someone already signed in on this device would otherwise be
          // refused with UserAlreadyAuthenticatedException.
          await auth.signOut().catch(() => undefined);
          const out = await auth.signIn({ username, password });
          if (!out.isSignedIn) {
            throw new Error(
              out.nextStep.signInStep === 'CONFIRM_SIGN_UP'
                ? 'Check your inbox for the code first.'
                : 'That sign in needs another step we do not support yet.',
            );
          }
          // Haven is students only, and a college address is how that holds.
          // The rule cannot be checked before the attempt, because the one
          // kind of account that is exempt, an administrator's, is only known
          // to be exempt once the pool has said so. So the attempt happens,
          // the token is read, and anyone who is neither a student address nor
          // an administrator is signed straight back out.
          if (!isCollegeEmail(username) && !(await isAdmin())) {
            await auth.signOut().catch(() => undefined);
            throw new Error('Use your college address, the one ending in .ac.in or .edu.');
          }
          setPendingEmail(null);
          await loadProfile();
        } catch (e) {
          throw new Error(readable(e));
        }
      },

      signOut: () => {
        void auth?.signOut().catch(() => undefined);
        setMeState(null);
        setNeedsProfile(false);
      },

      setMe: (p) => {
        setMeState(p);
        setNeedsProfile(false);
      },
    }),
    [me, loading, pendingEmail, needsProfile, loadProfile],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSession outside SessionProvider');
  return ctx;
}

/**
 * Sends a signed-out visitor to sign in, and back here once they are in.
 *
 * Someone Cognito knows but Haven has no profile for goes to the profile form
 * instead, because every screen behind this needs a name and a college.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { me, loading, needsProfile } = useSession();
  const location = useLocation();
  const next = `${location.pathname}${location.search}`;

  if (loading) {
    return (
      <section className="gap-s">
        <div className="container">
          <p className="lead">One moment.</p>
        </div>
      </section>
    );
  }
  if (!me && needsProfile && location.pathname !== '/profile') {
    return <Navigate to="/profile" replace />;
  }
  if (!me && !needsProfile) {
    return <Navigate to={`/signin?next=${encodeURIComponent(next)}`} replace />;
  }
  return <>{children}</>;
}
