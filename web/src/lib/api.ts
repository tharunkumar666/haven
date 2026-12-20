import {
  getCity,
  type ChatMessage,
  type CreateTripInput,
  type JoinRequest,
  type Profile,
  type ProfileInput,
  type Report,
  type ReportInput,
  type SearchTripsInput,
  type SharedTrip,
  type Trip,
  type TripAlert,
  type TripMember,
} from '@saath-home/shared';
import { makeToken, mutate, publicOf, read, type StoredTrip } from './mockStore';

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

/**
 * Where the ID token comes from.
 *
 * A function rather than a value, because Cognito refreshes tokens on its own
 * and an hour-old one is the commonest way an app like this starts failing
 * silently. The session registers this at start-up.
 */
type TokenSource = () => Promise<string | null>;
let tokenSource: TokenSource = async () => null;
export function setTokenSource(fn: TokenSource): void {
  tokenSource = fn;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await tokenSource();
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: {
        'content-type': 'application/json',
        ...(init?.headers ?? {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    // fetch only throws for a network or CORS failure, never for a 4xx.
    throw new ApiError('offline', 'Could not reach Haven. Check your connection.');
  }
  if (res.status === 401) {
    throw new ApiError('unauthenticated', 'Your session has expired. Sign in again.');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as
      | { error?: { code?: string; message?: string } }
      | null;
    throw new ApiError(
      body?.error?.code ?? String(res.status),
      body?.error?.message ?? 'Something went wrong. Try again.',
    );
  }
  if (res.status === 204 || res.headers.get('content-length') === '0') {
    return undefined as T;
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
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

/**
 * A stored trip as the wire shape, with everything private stripped.
 *
 * `notes` and `meetingPoint` are removed unless the viewer is on the trip. The
 * old version only hid them in the view layer, which meant a meeting point sat
 * in the payload of anyone who opened the page. The server does the same cut.
 */
const toWire = (t: StoredTrip, onTrip: boolean): Trip => {
  const { alerts: _alerts, shareToken: _token, ...rest } = t;
  const latest = mockAlert(t);
  const base: Trip = latest ? { ...rest, latestAlert: latest } : rest;
  if (onTrip) return base;
  const { notes: _notes, meetingPoint: _meeting, ...stripped } = base;
  return stripped;
};

// --- what a screen is allowed to see ---

export type { ViewerRole, TripView } from '@saath-home/shared';
import type { TripView, ViewerRole } from '@saath-home/shared';

/** Who this account has blocked, and who blocked it. Hidden both ways. */
function hiddenFrom(userId: string | null): Set<string> {
  if (!userId) return new Set();
  const s = read();
  const out = new Set(s.blocks[userId] ?? []);
  for (const [other, list] of Object.entries(s.blocks)) {
    if (list.includes(userId)) out.add(other);
  }
  return out;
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
  const onTrip = role === 'owner' || role === 'member';
  const members = s.members[t.tripId] ?? [];
  const view: TripView = {
    trip: toWire(t, onTrip),
    viewerRole: role,
    memberCount: members.length,
    seatsLeft: Math.max(0, t.seatsTotal - t.seatsTaken),
  };
  if (onTrip) view.members = members;
  if (role === 'owner') {
    view.requests = (s.requests[t.tripId] ?? []).filter((r) => r.status === 'pending');
  }
  return view;
}

// --- trips ---

export async function searchTrips(
  q: SearchTripsInput,
  viewer: Profile | null,
): Promise<TripView[]> {
  if (BASE) {
    const params = new URLSearchParams({ from: q.from, to: q.to, date: q.date, start: q.start, end: q.end });
    if (q.mode) params.set('mode', q.mode);
    return request<TripView[]>(`/trips/search?${params.toString()}`);
  }
  await wait();
  const s = read();
  const userId = viewer?.userId ?? null;
  const hidden = hiddenFrom(userId);
  // A women-only trip is simply not listed to anyone who did not answer
  // `woman`. The poster still approves every request on top of that.
  const seesWomenOnly = viewer?.gender === 'woman';
  return Object.values(s.trips)
    .filter(
      (t) =>
        t.fromCity === q.from &&
        t.toCity === q.to &&
        t.date === q.date &&
        t.status !== 'cancelled' &&
        (!q.mode || t.mode === q.mode) &&
        (!t.womenOnly || seesWomenOnly) &&
        !hidden.has(t.owner.userId) &&
        overlaps(t.departStart, t.departEnd, q.start, q.end),
    )
    .sort((a, b) => toMinutes(a.departStart) - toMinutes(b.departStart))
    .map((t) => toView(t, userId));
}

/**
 * How many trips sit on the days either side of an empty search.
 *
 * Counts only: no names leave this call, so it does not reopen the gate. It is
 * what stops an empty route from being a dead end.
 */
export async function nearbyDates(
  q: SearchTripsInput,
  viewer: Profile | null,
): Promise<{ date: string; count: number }[]> {
  if (BASE) {
    const params = new URLSearchParams({ from: q.from, to: q.to, date: q.date });
    return request<{ date: string; count: number }[]>(`/trips/nearby?${params.toString()}`);
  }
  await wait(160);
  const s = read();
  const hidden = hiddenFrom(viewer?.userId ?? null);
  const seesWomenOnly = viewer?.gender === 'woman';
  const counts = new Map<string, number>();
  for (const t of Object.values(s.trips)) {
    if (t.fromCity !== q.from || t.toCity !== q.to) continue;
    if (t.status === 'cancelled' || t.date === q.date) continue;
    if (t.womenOnly && !seesWomenOnly) continue;
    if (hidden.has(t.owner.userId)) continue;
    counts.set(t.date, (counts.get(t.date) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
}

export async function getTrip(tripId: string, userId: string | null): Promise<TripView> {
  if (BASE) return request<TripView>(`/trips/${tripId}`);
  await wait(220);
  const t = read().trips[tripId];
  if (!t) throw new ApiError('not_found', 'That trip is not here any more.');
  return toView(t, userId);
}

export async function createTrip(input: CreateTripInput, me: Profile): Promise<Trip> {
  if (BASE) return request<Trip>('/trips', { method: 'POST', body: JSON.stringify(input) });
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
    meetingPoint: input.meetingPoint,
    // Refused unless the poster answered `woman`, the same check the handler
    // makes. A client flag is never the thing that decides this.
    womenOnly: input.womenOnly && me.gender === 'woman',
    status: 'open',
    createdAt: now,
    alerts: [],
    shareToken: makeToken(),
  };
  mutate((s) => {
    s.trips[tripId] = stored;
    s.members[tripId] = [{ ...publicOf(me), role: 'owner', joinedAt: now }];
    s.requests[tripId] = [];
    s.messages[tripId] = [];
  });
  return toWire(stored, true);
}

export async function cancelTrip(tripId: string): Promise<void> {
  if (BASE) {
    await request(`/trips/${tripId}`, { method: 'PATCH', body: JSON.stringify({ status: 'cancelled' }) });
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
  if (BASE) return request<{ posted: TripView[]; joined: TripView[] }>('/me/trips');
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
    await request(`/trips/${tripId}/requests`, { method: 'POST', body: JSON.stringify({ message }) });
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
    await request(`/trips/${tripId}/requests/${requesterId}`, {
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
  if (BASE) return request<{ trip: Trip; status: JoinRequest['status'] }[]>('/me/requests');
  await wait(240);
  const s = read();
  const out: { trip: Trip; status: JoinRequest['status'] }[] = [];
  for (const [tripId, list] of Object.entries(s.requests)) {
    const mine = list.find((r) => r.user.userId === userId);
    const trip = s.trips[tripId];
    if (mine && trip && trip.status !== 'cancelled') out.push({ trip: toWire(trip, false), status: mine.status });
  }
  return out;
}

// --- chat, members only ---

export async function listMessages(tripId: string, userId: string | null): Promise<ChatMessage[]> {
  if (BASE) return request<ChatMessage[]>(`/trips/${tripId}/messages`);
  await wait(200);
  const role = viewerRoleOf(tripId, userId);
  if (role !== 'owner' && role !== 'member') {
    throw new ApiError('forbidden', 'Only people on this trip can read the chat.');
  }
  return read().messages[tripId] ?? [];
}

export async function sendMessage(tripId: string, text: string, me: Profile): Promise<ChatMessage> {
  if (BASE) {
    return request<ChatMessage>(`/trips/${tripId}/messages`, {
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
  if (BASE) return request<{ trip: Trip; members: TripMember[]; last?: ChatMessage }[]>('/me/chats');
  await wait(240);
  const s = read();
  return Object.values(s.trips)
    .filter((t) => t.status !== 'cancelled' && (s.members[t.tripId] ?? []).some((m) => m.userId === userId))
    .map((t) => {
      const list = s.messages[t.tripId] ?? [];
      const last = list[list.length - 1];
      const row: { trip: Trip; members: TripMember[]; last?: ChatMessage } = {
        trip: toWire(t, true),
        members: s.members[t.tripId] ?? [],
      };
      if (last) row.last = last;
      return row;
    })
    .sort((a, b) => (b.last?.sentAt ?? '').localeCompare(a.last?.sentAt ?? ''));
}

// --- the read-only link you send a parent ---

export async function getShareLink(tripId: string): Promise<string> {
  if (BASE) {
    const { token } = await request<{ token: string }>(`/trips/${tripId}/share`, {
      method: 'POST',
    });
    return `${window.location.origin}/s/${token}`;
  }
  const token = read().trips[tripId]?.shareToken;
  if (!token) throw new ApiError('not_found', 'That trip is not here any more.');
  return `${window.location.origin}/s/${token}`;
}

/**
 * What the link shows.
 *
 * No auth, because the point is that a parent can open it. So it carries only
 * what a parent needs: the route, the window, first names and colleges, and
 * the condition reading. No chat, no email, no way to join, no surnames.
 */
export async function getSharedTrip(token: string): Promise<SharedTrip> {
  if (BASE) return request<SharedTrip>(`/shared/${token}`);
  await wait(220);
  const s = read();
  const trip = Object.values(s.trips).find((t) => t.shareToken === token);
  if (!trip || trip.status === 'cancelled') {
    throw new ApiError('not_found', 'This link has expired, or the trip was cancelled.');
  }
  const members = s.members[trip.tripId] ?? [];
  const alert = mockAlert(trip);
  const out: SharedTrip = {
    fromCity: trip.fromCity,
    toCity: trip.toCity,
    date: trip.date,
    departStart: trip.departStart,
    departEnd: trip.departEnd,
    mode: trip.mode,
    travellers: members.map((m) => ({ name: m.name.split(' ')[0] ?? m.name, college: m.college })),
    sharedBy: trip.owner.name.split(' ')[0] ?? trip.owner.name,
  };
  if (alert) out.latestAlert = alert;
  return out;
}

// --- reporting and blocking ---

export async function reportUser(input: ReportInput, byUserId: string): Promise<void> {
  if (BASE) {
    await request('/reports', { method: 'POST', body: JSON.stringify(input) });
    return;
  }
  await wait();
  mutate((s) => {
    const entry: Report = {
      reportId: makeToken(),
      reportedUserId: input.userId,
      byUserId,
      reason: input.reason,
      createdAt: new Date().toISOString(),
    };
    if (input.tripId) entry.tripId = input.tripId;
    if (input.detail) entry.detail = input.detail;
    s.reports.push(entry);
  });
}

/**
 * Block someone.
 *
 * Hides both ways, so a blocked person's trips vanish from your search and
 * yours vanish from theirs. Deliberately not reversible from the trip screen:
 * it belongs on the profile, where it is a considered act.
 */
export async function blockUser(userId: string, byUserId: string): Promise<void> {
  if (BASE) {
    await request('/blocks', { method: 'POST', body: JSON.stringify({ userId }) });
    return;
  }
  await wait(200);
  mutate((s) => {
    const list = s.blocks[byUserId] ?? (s.blocks[byUserId] = []);
    if (!list.includes(userId)) list.push(userId);
  });
}

export async function unblockUser(userId: string, byUserId: string): Promise<void> {
  if (BASE) {
    await request(`/blocks/${userId}`, { method: 'DELETE' });
    return;
  }
  await wait(200);
  mutate((s) => {
    s.blocks[byUserId] = (s.blocks[byUserId] ?? []).filter((id) => id !== userId);
  });
}

export async function listBlocked(byUserId: string): Promise<PublicUserLite[]> {
  if (BASE) return request<PublicUserLite[]>('/blocks');
  await wait(160);
  const s = read();
  return (s.blocks[byUserId] ?? []).flatMap((id) => {
    const p = s.profiles[id];
    return p ? [{ userId: p.userId, name: p.name, college: p.college }] : [];
  });
}

export interface PublicUserLite {
  userId: string;
  name: string;
  college: string;
}

// --- profile ---

export interface AssistantReply {
  answer: string;
  suggestions: string[];
  remainingToday: number;
}

/**
 * A question about one day's board, answered from that board and nothing else.
 *
 * The route goes in the query string because the server builds the model's
 * context from it, exactly the board the asker can already read. Without the
 * API behind it there is no model, so the local store says so rather than
 * inventing an answer.
 */
export async function askAssistant(
  route: { from: string; to: string; date: string },
  question: string,
): Promise<AssistantReply> {
  if (BASE) {
    const qs = new URLSearchParams(route).toString();
    return request<AssistantReply>(`/assistant?${qs}`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    });
  }
  await wait(200);
  throw new ApiError('unavailable', 'The assistant needs the live API behind it.');
}

export async function getProfile(userId: string): Promise<Profile> {
  // Cognito says who is asking, so the server only ever returns your own.
  if (BASE) return request<Profile>('/me');
  await wait(180);
  const p = read().profiles[userId];
  if (!p) throw new ApiError('not_found', 'No profile for that account.');
  return p;
}

export async function updateProfile(userId: string, input: ProfileInput): Promise<Profile> {
  if (BASE) return request<Profile>('/me', { method: 'PUT', body: JSON.stringify(input) });
  await wait();
  let next: Profile | undefined;
  mutate((s) => {
    const existing = s.profiles[userId];
    next = {
      userId,
      name: input.name,
      college: input.college,
      homeCity: input.homeCity,
      gender: input.gender,
      emailAlerts: input.emailAlerts,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      ...(existing?.avatarUrl ? { avatarUrl: existing.avatarUrl } : {}),
    };
    s.profiles[userId] = next;
  });
  if (!next) throw new ApiError('failed', 'Could not save your profile.');
  return next;
}
