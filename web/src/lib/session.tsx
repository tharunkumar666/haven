import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Gender, Profile } from '@saath-home/shared';
import { mutate, read } from './mockStore';
import { setIdToken } from './api';

/**
 * Who is signed in.
 *
 * Cognito is the real thing here: a hosted sign-up gated to college email
 * domains by a preSignUp Lambda, then an ID token on every request. Until that
 * is deployed this keeps the same shape, so swapping it touches this file and
 * nothing else: the screens only ever ask for `me`.
 */

const KEY = 'caravan.session.v1';

export interface Session {
  me: Profile | null;
  /** The address awaiting its code, between sign-up and verification. */
  pendingEmail: string | null;
  startSignUp: (email: string) => void;
  confirmSignUp: (
    code: string,
    name: string,
    college: string,
    homeCity: string,
    gender: Gender,
  ) => Profile;
  signIn: (email: string) => Profile;
  signOut: () => void;
  setMe: (p: Profile) => void;
}

const Ctx = createContext<Session | null>(null);

/** Colleges issue addresses on their own domains, never on a public mailbox. */
const PUBLIC_DOMAINS = new Set([
  'gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com',
  'live.com', 'proton.me', 'protonmail.com', 'icloud.com', 'rediffmail.com',
]);

export function isCollegeEmail(email: string): boolean {
  const at = email.trim().toLowerCase().split('@');
  const domain = at[1];
  if (!domain || at.length !== 2 || !domain.includes('.')) return false;
  if (PUBLIC_DOMAINS.has(domain)) return false;
  return /\.(ac\.in|edu|edu\.in|ernet\.in)$/.test(domain) || domain.endsWith('.ac.in');
}

/** A stable id from the address, so signing in twice lands on one account. */
const idFor = (email: string) =>
  `u-${email.trim().toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 40)}`;

function loadStoredUserId(): string | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? ((JSON.parse(raw) as { userId?: string }).userId ?? null) : null;
  } catch {
    return null;
  }
}

function storeUserId(userId: string | null): void {
  try {
    if (userId) localStorage.setItem(KEY, JSON.stringify({ userId }));
    else localStorage.removeItem(KEY);
  } catch {
    /* the session simply does not survive a reload */
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMeState] = useState<Profile | null>(() => {
    const userId = loadStoredUserId();
    const profile = userId ? (read().profiles[userId] ?? null) : null;
    // Without this, every request after a page reload goes out unauthenticated
    // the moment the real API is wired up.
    if (profile) setIdToken(`mock.${profile.userId}`);
    return profile;
  });
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const land = useCallback((p: Profile) => {
    storeUserId(p.userId);
    setIdToken(`mock.${p.userId}`);
    setMeState(p);
    return p;
  }, []);

  const value = useMemo<Session>(
    () => ({
      me,
      pendingEmail,
      startSignUp: (email) => setPendingEmail(email.trim().toLowerCase()),
      confirmSignUp: (_code, name, college, homeCity, gender) => {
        const email = pendingEmail ?? '';
        const userId = idFor(email);
        const profile: Profile = {
          userId,
          name,
          college,
          homeCity,
          gender,
          emailAlerts: true,
          createdAt: new Date().toISOString(),
        };
        mutate((s) => {
          s.profiles[userId] = profile;
        });
        setPendingEmail(null);
        return land(profile);
      },
      signIn: (email) => {
        const userId = idFor(email);
        const existing = read().profiles[userId];
        if (existing) return land(existing);
        // No account yet: make one so the demo never dead-ends on sign in.
        const profile: Profile = {
          userId,
          name: email.split('@')[0] ?? 'Student',
          college: 'Add your college',
          homeCity: 'delhi',
          gender: 'unsaid',
          emailAlerts: true,
          createdAt: new Date().toISOString(),
        };
        mutate((s) => {
          s.profiles[userId] = profile;
        });
        return land(profile);
      },
      signOut: () => {
        storeUserId(null);
        setIdToken(null);
        setMeState(null);
      },
      setMe: (p) => {
        land(p);
      },
    }),
    [me, pendingEmail, land],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSession outside SessionProvider');
  return ctx;
}

/** Sends a signed-out visitor to sign in, and back here once they are in. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { me } = useSession();
  const location = useLocation();
  if (!me) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/signin?next=${encodeURIComponent(next)}`} replace />;
  }
  return <>{children}</>;
}
