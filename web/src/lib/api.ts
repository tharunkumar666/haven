import {
  getCity,
  type ChatMessage,
  type CreateTripInput,
  type JoinRequest,
  type Profile,
  type ProfileInput,
  type SearchTripsInput,
  type Trip,
  type TripAlert,
  type TripMember,
} from '@saath-home/shared';
import { mutate, publicOf, read, type StoredTrip } from './mockStore';

/**
 * The one place the app talks to the server.
 *
 * Every function here mirrors a route in docs/ARCHITECTURE.md. Today they run
 * against the local store; when VITE_API_URL is set they call the deployed API
 * instead. Screens import from this file only, so the cutover is one file.
 */

const BASE = import.meta.env['VITE_API_URL'] as string | undefined;

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {}),
      ...authHeader(),
    },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as
      | { error?: { code?: string; message?: string } }
      | null;
    throw new ApiError(
      body?.error?.code ?? String(res.status),
      body?.error?.message ?? 'Something went wrong. Try again.',
    );
  }
  return (await res.json()) as T;
}

let idToken: string | null = null;
export function setIdToken(token: string | null): void {
  idToken = token;
}
function authHeader(): Record<string, string> {
  return idToken ? { authorization: `Bearer ${idToken}` } : {};
}

// --- latency, so loading states are real in the demo ---
const wait = (ms = 320) => new Promise((r) => setTimeout(r, ms));

// --- helpers shared by the mock paths ---

const toMinutes = (hhmm: string): number => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string): boolean =>
  toMinutes(aStart) <= toMinutes(bEnd) && toMinutes(bStart) <= toMinutes(aEnd);

/**
 * Stands in for the fogCheck Lambda.
 *
 * The real one reads Open-Meteo visibility and temperature about three hours
 * before departure, so most trips have no reading at all. This keeps that
 * shape: only fog-belt routes leaving early get one, and the rest stay pending.
 */
function mockAlert(trip: StoredTrip): TripAlert | undefined {
  const from = getCity(trip.fromCity);
  const to = getCity(trip.toCity);
  if (!from?.fogBelt || !to?.fogBelt) return undefined;

  const depart = toMinutes(trip.departStart);
  const checkedAt = new Date().toISOString();
  if (depart < 330) {
    return { tripId: trip.tripId, level: 'severe', kind: 'fog', visibilityM: 180, tempC: 6, checkedAt, message: 'visibility under 200 m along this line before sunrise' };
  }
  if (depart < 480) {
    return { tripId: trip.tripId, level: 'warning', kind: 'fog', visibilityM: 850, tempC: 8, checkedAt, message: 'patchy fog, about 850 m visibility, clearing by mid morning' };
  }
  if (depart > 1200) {
    return { tripId: trip.tripId, level: 'warning', kind: 'cold', tempC: 4, checkedAt, message: 'near 4 C at departure, carry something warm for the platform' };
  }
  return { tripId: trip.tripId, level: 'info', kind: 'clear', visibilityM: 6000, tempC: 15, checkedAt, message: 'clear along the route at your departure time' };
}

const withAlert = (t: StoredTrip): Trip => {
  const { alerts: _alerts, ...rest } = t;
  const latest = mockAlert(t);
  return latest ? { ...rest, latestAlert: latest } : rest;
};

// --- what a screen is allowed to see ---

export type ViewerRole = 'owner' | 'member' | 'requested' | 'declined' | 'none';

/**
 * A trip as one viewer sees it.
 *
 * Who is on a trip, and the conversation, are deliberately not part of Trip:
 * they are only ever sent to the owner and to accepted members. The same cut is
 * enforced server side; this type is what keeps the UI honest about it.
 */
export interface TripView {
  trip: Trip;
  viewerRole: ViewerRole;
  memberCount: number;
  seatsLeft: number;
  /** Owner and accepted members only. */
  members?: TripMember[];
  /** Owner only. */
  requests?: JoinRequest[];
}

function viewerRoleOf(tripId: string, userId: string | null): ViewerRole {
  if (!userId) return 'none';
  const s = read();
  const trip = s.trips[tripId];
  if (trip?.owner.userId === userId) return 'owner';
  if ((s.members[tripId] ?? []).some((m) => m.userId === userId)) return 'member';
  const req = (s.requests[tripId] ?? []).find((r) => r.user.userId === userId);
  if (req?.status === 'pending') return 'requested';
  if (req?.status === 'declined') return 'declined';
  return 'none';
}

function toView(t: StoredTrip, userId: string | null): TripView {
  const s = read();
  const role = viewerRoleOf(t.tripId, userId);
  const members = s.members[t.tripId] ?? [];
  const view: TripView = {
    trip: withAlert(t),
    viewerRole: role,
    memberCount: members.length,
    seatsLeft: Math.max(0, t.seatsTotal - t.seatsTaken),
  };
  if (role === 'owner' || role === 'member') view.members = members;
  if (role === 'owner') {
    view.requests = (s.requests[t.tripId] ?? []).filter((r) => r.status === 'pending');
  }
  return view;
}

// --- trips ---

export async function searchTrips(
  q: SearchTripsInput,
  userId: string | null,
): Promise<TripView[]> {
  if (BASE) {
    const params = new URLSearchParams({ from: q.from, to: q.to, date: q.date, start: q.start, end: q.end });
    if (q.mode) params.set('mode', q.mode);
    return request<TripView[]>(`/v1/trips/search?${params.toString()}`);
  }
  await wait();
  const s = read();
  return Object.values(s.trips)
    .filter(
      (t) =>
        t.fromCity === q.from &&
        t.toCity === q.to &&
        t.date === q.date &&
        t.status !== 'cancelled' &&
        (!q.mode || t.mode === q.mode) &&
        overlaps(t.departStart, t.departEnd, q.start, q.end),
    )
    .sort((a, b) => toMinutes(a.departStart) - toMinutes(b.departStart))
    .map((t) => toView(t, userId));
}

export async function getTrip(tripId: string, userId: string | null): Promise<TripView> {
  if (BASE) return request<TripView>(`/v1/trips/${tripId}`);
  await wait(220);
  const t = read().trips[tripId];
  if (!t) throw new ApiError('not_found', 'That trip is not here any more.');
  return toView(t, userId);
}

export async function createTrip(input: CreateTripInput, me: Profile): Promise<Trip> {
  if (BASE) return request<Trip>('/v1/trips', { method: 'POST', body: JSON.stringify(input) });
  await wait();
  const tripId = `tr-${Math.random().toString(36).slice(2, 9)}`;
  const now = new Date().toISOString();
  const stored: StoredTrip = {
    tripId,
    owner: publicOf(me),
    fromCity: input.fromCity,
    toCity: input.toCity,
    date: input.date,
    departStart: input.departStart,
    departEnd: input.departEnd,
    mode: input.mode,
    seatsTotal: input.seatsTotal,
    seatsTaken: 0,
    notes: input.notes,
    status: 'open',
    createdAt: now,
    alerts: [],
  };
  mutate((s) => {
    s.trips[tripId] = stored;
    s.members[tripId] = [{ ...publicOf(me), role: 'owner', joinedAt: now }];
    s.requests[tripId] = [];
    s.messages[tripId] = [];
  });
  return withAlert(stored);
}

export async function cancelTrip(tripId: string): Promise<void> {
  if (BASE) {
    await request(`/v1/trips/${tripId}`, { method: 'PATCH', body: JSON.stringify({ status: 'cancelled' }) });
    return;
  }
  await wait(200);
  mutate((s) => {
    const t = s.trips[tripId];
    if (t) t.status = 'cancelled';
  });
}

/** Trips you posted and trips you were accepted on. */
export async function myTrips(userId: string): Promise<{ posted: TripView[]; joined: TripView[] }> {
  if (BASE) return request<{ posted: TripView[]; joined: TripView[] }>('/v1/me/trips');
  await wait(260);
  const s = read();
  const all = Object.values(s.trips).filter((t) => t.status !== 'cancelled');
  const byDate = (a: StoredTrip, b: StoredTrip) =>
    a.date === b.date ? toMinutes(a.departStart) - toMinutes(b.departStart) : a.date < b.date ? -1 : 1;
  return {
    posted: all.filter((t) => t.owner.userId === userId).sort(byDate).map((t) => toView(t, userId)),
    joined: all
      .filter((t) => t.owner.userId !== userId && (s.members[t.tripId] ?? []).some((m) => m.userId === userId))
      .sort(byDate)
      .map((t) => toView(t, userId)),
  };
}

// --- join requests: the "booking" ---

export async function requestJoin(tripId: string, message: string | undefined, me: Profile): Promise<void> {
  if (BASE) {
    await request(`/v1/trips/${tripId}/requests`, { method: 'POST', body: JSON.stringify({ message }) });
    return;
  }
  await wait();
  mutate((s) => {
    const list = s.requests[tripId] ?? (s.requests[tripId] = []);
    if (list.some((r) => r.user.userId === me.userId && r.status === 'pending')) return;
    const entry: JoinRequest = { user: publicOf(me), status: 'pending', createdAt: new Date().toISOString() };
    if (message) entry.message = message;
    list.push(entry);
  });
}

export async function decideRequest(
  tripId: string,
  requesterId: string,
  decision: 'accepted' | 'declined',
): Promise<void> {
  if (BASE) {
    await request(`/v1/trips/${tripId}/requests/${requesterId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: decision }),
    });
    return;
  }
  await wait();
  mutate((s) => {
    const req = (s.requests[tripId] ?? []).find((r) => r.user.userId === requesterId);
    const trip = s.trips[tripId];
    if (!req || !trip) return;
    req.status = decision;
    if (decision !== 'accepted') return;
    const list = s.members[tripId] ?? (s.members[tripId] = []);
    if (!list.some((m) => m.userId === requesterId)) {
      list.push({ ...req.user, role: 'member', joinedAt: new Date().toISOString() });
      trip.seatsTaken = Math.min(trip.seatsTotal, trip.seatsTaken + 1);
      if (trip.seatsTaken >= trip.seatsTotal) trip.status = 'full';
    }
  });
}

/** Requests you have sent that are still waiting, for the Requests tab. */
export async function myRequests(userId: string): Promise<{ trip: Trip; status: JoinRequest['status'] }[]> {
  if (BASE) return request<{ trip: Trip; status: JoinRequest['status'] }[]>('/v1/me/requests');
  await wait(240);
  const s = read();
  const out: { trip: Trip; status: JoinRequest['status'] }[] = [];
  for (const [tripId, list] of Object.entries(s.requests)) {
    const mine = list.find((r) => r.user.userId === userId);
    const trip = s.trips[tripId];
    if (mine && trip && trip.status !== 'cancelled') out.push({ trip: withAlert(trip), status: mine.status });
  }
  return out;
}

// --- chat, members only ---

export async function listMessages(tripId: string, userId: string | null): Promise<ChatMessage[]> {
  if (BASE) return request<ChatMessage[]>(`/v1/trips/${tripId}/messages`);
  await wait(200);
  const role = viewerRoleOf(tripId, userId);
  if (role !== 'owner' && role !== 'member') {
    throw new ApiError('forbidden', 'Only people on this trip can read the chat.');
  }
  return read().messages[tripId] ?? [];
}

export async function sendMessage(tripId: string, text: string, me: Profile): Promise<ChatMessage> {
  if (BASE) {
    return request<ChatMessage>(`/v1/trips/${tripId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ tripId, text }),
    });
  }
  await wait(140);
  const message: ChatMessage = {
    messageId: `m-${Math.random().toString(36).slice(2, 9)}`,
    tripId,
    sender: publicOf(me),
    text,
    sentAt: new Date().toISOString(),
  };
  mutate((s) => {
    const list = s.messages[tripId] ?? (s.messages[tripId] = []);
    list.push(message);
  });
  return message;
}

/** Every trip you are on that has a conversation, newest first. */
export async function listChats(
  userId: string,
): Promise<{ trip: Trip; members: TripMember[]; last?: ChatMessage }[]> {
  if (BASE) return request<{ trip: Trip; members: TripMember[]; last?: ChatMessage }[]>('/v1/me/chats');
  await wait(240);
  const s = read();
  return Object.values(s.trips)
    .filter((t) => t.status !== 'cancelled' && (s.members[t.tripId] ?? []).some((m) => m.userId === userId))
    .map((t) => {
      const list = s.messages[t.tripId] ?? [];
      const last = list[list.length - 1];
      const row: { trip: Trip; members: TripMember[]; last?: ChatMessage } = {
        trip: withAlert(t),
        members: s.members[t.tripId] ?? [],
      };
      if (last) row.last = last;
      return row;
    })
    .sort((a, b) => (b.last?.sentAt ?? '').localeCompare(a.last?.sentAt ?? ''));
}

// --- profile ---

export async function getProfile(userId: string): Promise<Profile> {
  if (BASE) return request<Profile>(`/v1/users/${userId}`);
  await wait(180);
  const p = read().profiles[userId];
  if (!p) throw new ApiError('not_found', 'No profile for that account.');
  return p;
}

export async function updateProfile(userId: string, input: ProfileInput): Promise<Profile> {
  if (BASE) return request<Profile>('/v1/me', { method: 'PUT', body: JSON.stringify(input) });
  await wait();
  let next: Profile | undefined;
  mutate((s) => {
    const existing = s.profiles[userId];
    next = {
      userId,
      name: input.name,
      college: input.college,
      homeCity: input.homeCity,
      emailAlerts: input.emailAlerts,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      ...(existing?.avatarUrl ? { avatarUrl: existing.avatarUrl } : {}),
    };
    s.profiles[userId] = next;
  });
  if (!next) throw new ApiError('failed', 'Could not save your profile.');
  return next;
}
