import type {
  ChatMessage,
  Gender,
  JoinRequest,
  Profile,
  PublicUser,
  Report,
  Trip,
  TripAlert,
  TripMember,
} from '@saath-home/shared';

/**
 * The browser-side stand-in for DynamoDB.
 *
 * Every screen talks to lib/api.ts, never to this file. When VITE_API_URL is
 * set the adapter calls the real API instead and this module is never loaded
 * into a request path, so the backend lands without touching a single screen.
 *
 * Persisted to localStorage so a reload keeps the trip you just posted, which
 * is what makes the demo believable.
 */

const KEY = 'caravan.store.v2';

export interface StoredTrip extends Omit<Trip, 'latestAlert'> {
  alerts: TripAlert[];
  /** Opaque token behind the read-only link you send a parent. */
  shareToken: string;
}

export interface Store {
  profiles: Record<string, Profile>;
  trips: Record<string, StoredTrip>;
  members: Record<string, TripMember[]>;
  requests: Record<string, JoinRequest[]>;
  messages: Record<string, ChatMessage[]>;
  /** userId -> the users they blocked. Blocking hides both ways. */
  blocks: Record<string, string[]>;
  reports: Report[];
}

const iso = (d: Date) => d.toISOString();

/** A date n days from today, as YYYY-MM-DD in IST terms. */
export function dayOffset(n: number): string {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000 + n * 86_400_000);
  return iso(ist).slice(0, 10);
}

const person = (
  userId: string,
  name: string,
  college: string,
  homeCity: string,
  gender: Gender,
): Profile => ({
  userId,
  name,
  college,
  homeCity,
  gender,
  emailAlerts: true,
  createdAt: iso(new Date(Date.now() - 86_400_000 * 30)),
});

/** Short, unguessable enough for a link you send one person. */
export const makeToken = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');

export const publicOf = (p: Profile): PublicUser => ({
  userId: p.userId,
  name: p.name,
  college: p.college,
  avatarUrl: p.avatarUrl,
});

const SEED_PEOPLE: Profile[] = [
  person('u-priya', 'Priya Sharma', 'IIIT Delhi', 'lucknow', 'woman'),
  person('u-arjun', 'Arjun Mehta', 'IIIT Delhi', 'lucknow', 'man'),
  person('u-neha', 'Neha Verma', 'Delhi Technological University', 'kanpur', 'woman'),
  person('u-rohit', 'Rohit Nair', 'NSUT Delhi', 'lucknow', 'man'),
  person('u-aisha', 'Aisha Khan', 'Jamia Millia Islamia', 'patna', 'woman'),
  person('u-sahil', 'Sahil Gupta', 'IIT Bombay', 'ahmedabad', 'man'),
  person('u-divya', 'Divya Rao', 'VIT Vellore', 'bengaluru', 'woman'),
];

interface SeedTrip {
  id: string;
  owner: string;
  from: string;
  to: string;
  dayIn: number;
  start: string;
  end: string;
  mode: Trip['mode'];
  seatsTotal: number;
  seatsTaken: number;
  notes?: string;
  meetingPoint?: string;
  womenOnly?: boolean;
}

const SEED_TRIPS: SeedTrip[] = [
  { id: 'tr-1001', owner: 'u-priya', from: 'delhi', to: 'lucknow', dayIn: 2, start: '05:20', end: '06:30', mode: 'train', seatsTotal: 3, seatsTaken: 1, womenOnly: true, meetingPoint: 'IIIT Delhi main gate, then one cab to New Delhi station', notes: 'Booked on 12004. Sharing a cab to New Delhi station from the IIIT gate.' },
  { id: 'tr-1002', owner: 'u-arjun', from: 'delhi', to: 'lucknow', dayIn: 2, start: '06:40', end: '07:30', mode: 'train', seatsTotal: 4, seatsTaken: 0, meetingPoint: 'New Delhi station, Ajmeri Gate side, platform 9 end', notes: 'Same platform as the Shatabdi crowd. Happy to wait if your cab is late.' },
  { id: 'tr-1003', owner: 'u-rohit', from: 'delhi', to: 'lucknow', dayIn: 2, start: '21:00', end: '22:15', mode: 'bus', seatsTotal: 2, seatsTaken: 0 },
  { id: 'tr-1004', owner: 'u-neha', from: 'delhi', to: 'kanpur', dayIn: 3, start: '06:00', end: '07:00', mode: 'train', seatsTotal: 3, seatsTaken: 1, womenOnly: true },
  { id: 'tr-1005', owner: 'u-aisha', from: 'delhi', to: 'patna', dayIn: 4, start: '16:30', end: '18:00', mode: 'train', seatsTotal: 4, seatsTaken: 2, notes: 'Second AC, coach A1. Two of us from Jamia already.' },
  { id: 'tr-1006', owner: 'u-sahil', from: 'mumbai', to: 'ahmedabad', dayIn: 2, start: '07:00', end: '08:00', mode: 'train', seatsTotal: 3, seatsTaken: 0 },
  { id: 'tr-1007', owner: 'u-divya', from: 'chennai', to: 'bengaluru', dayIn: 3, start: '09:00', end: '10:30', mode: 'bus', seatsTotal: 2, seatsTaken: 1 },
];

function seed(): Store {
  const profiles: Record<string, Profile> = {};
  for (const p of SEED_PEOPLE) profiles[p.userId] = p;

  const trips: Record<string, StoredTrip> = {};
  const members: Record<string, TripMember[]> = {};
  const requests: Record<string, JoinRequest[]> = {};
  const messages: Record<string, ChatMessage[]> = {};

  for (const s of SEED_TRIPS) {
    const owner = profiles[s.owner];
    if (!owner) continue;
    trips[s.id] = {
      tripId: s.id,
      owner: publicOf(owner),
      fromCity: s.from,
      toCity: s.to,
      date: dayOffset(s.dayIn),
      departStart: s.start,
      departEnd: s.end,
      mode: s.mode,
      seatsTotal: s.seatsTotal,
      seatsTaken: s.seatsTaken,
      notes: s.notes,
      meetingPoint: s.meetingPoint,
      womenOnly: s.womenOnly ?? false,
      status: s.seatsTaken >= s.seatsTotal ? 'full' : 'open',
      createdAt: iso(new Date(Date.now() - 86_400_000)),
      alerts: [],
      shareToken: makeToken(),
    };
    members[s.id] = [
      { ...publicOf(owner), role: 'owner', joinedAt: iso(new Date(Date.now() - 86_400_000)) },
    ];
    requests[s.id] = [];
    messages[s.id] = [];
  }

  // One trip arrives with a conversation already on it, so the chat screen has
  // something to show the first time anyone opens it.
  const priya = profiles['u-priya'];
  const neha = profiles['u-neha'];
  if (priya && neha) {
    members['tr-1001'] = [
      ...(members['tr-1001'] ?? []),
      { ...publicOf(neha), role: 'member', joinedAt: iso(new Date(Date.now() - 3_600_000 * 5)) },
    ];
    messages['tr-1001'] = [
      { messageId: 'm1', tripId: 'tr-1001', sender: publicOf(priya), text: 'Hi! I am leaving the hostel gate at 4:40 am, cab booked.', sentAt: iso(new Date(Date.now() - 3_600_000 * 4)) },
      { messageId: 'm2', tripId: 'tr-1001', sender: publicOf(neha), text: 'Works for me. I will wait at the main gate with my bags.', sentAt: iso(new Date(Date.now() - 3_600_000 * 3)) },
      { messageId: 'm3', tripId: 'tr-1001', sender: publicOf(priya), text: 'If the fog check says poor we push to the 6:40 train instead.', sentAt: iso(new Date(Date.now() - 3_600_000 * 2)) },
    ];
  }

  return { profiles, trips, members, requests, messages, blocks: {}, reports: [] };
}

let cache: Store | null = null;

export function read(): Store {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      cache = JSON.parse(raw) as Store;
      return cache;
    }
  } catch {
    // A corrupt or blocked store is not worth a broken app: reseed.
  }
  cache = seed();
  write(cache);
  return cache;
}

export function write(next: Store): void {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or a full quota. The session still works, in memory.
  }
}

export function mutate(fn: (s: Store) => void): Store {
  const s = read();
  fn(s);
  write(s);
  return s;
}

/** Wipes the store, for the demo reset in the footer. */
export function resetStore(): void {
  cache = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}
