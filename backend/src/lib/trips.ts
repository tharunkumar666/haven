import { QueryCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import type {
  JoinRequest,
  Trip,
  TripAlert,
  TripMember,
  TripView,
  ViewerRole,
} from '@saath-home/shared';
import { ddb, TABLE } from './ddb.js';

/**
 * Everything stored under one trip, in a single query.
 *
 * The trip, its members, its requests, its alerts and its messages all share a
 * partition, so the trip page costs one read rather than five.
 */
export interface TripBundle {
  trip: Record<string, unknown> | undefined;
  members: TripMember[];
  requests: JoinRequest[];
  alerts: TripAlert[];
}

export async function loadTrip(tripId: string): Promise<TripBundle> {
  const res = await ddb.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: 'PK = :p',
      ExpressionAttributeValues: { ':p': `TRIP#${tripId}` },
    }),
  );
  const items = res.Items ?? [];
  return {
    trip: items.find((i) => i['SK'] === 'META'),
    members: items
      .filter((i) => String(i['SK']).startsWith('MEMBER#'))
      .map((i) => i as unknown as TripMember),
    requests: items
      .filter((i) => String(i['SK']).startsWith('REQ#'))
      .map((i) => i as unknown as JoinRequest),
    alerts: items
      .filter((i) => String(i['SK']).startsWith('ALERT#'))
      .map((i) => i as unknown as TripAlert),
  };
}

export function roleOf(bundle: TripBundle, userId: string | null): ViewerRole {
  if (!userId || !bundle.trip) return 'none';
  if (bundle.trip['ownerId'] === userId) return 'owner';
  if (bundle.members.some((m) => m.userId === userId)) return 'member';
  const req = bundle.requests.find((r) => r.user?.userId === userId);
  if (req?.status === 'pending') return 'requested';
  if (req?.status === 'declined') return 'declined';
  return 'none';
}

/**
 * A stored trip as the wire shape, with everything private stripped.
 *
 * `notes` and `meetingPoint` are removed unless the viewer is on the trip, and
 * a surname goes with them. The client makes the same cut, but this is the one
 * that matters: what is not sent cannot leak.
 */
export function toWire(item: Record<string, unknown>, onTrip: boolean): Trip {
  const owner = item['owner'] as Trip['owner'];
  const trip: Trip = {
    tripId: String(item['tripId']),
    owner: onTrip ? owner : { ...owner, name: firstName(owner.name) },
    fromCity: String(item['fromCity']),
    toCity: String(item['toCity']),
    date: String(item['date']),
    departStart: String(item['departStart']),
    departEnd: String(item['departEnd']),
    mode: item['mode'] as Trip['mode'],
    seatsTotal: Number(item['seatsTotal']),
    seatsTaken: Number(item['seatsTaken'] ?? 0),
    womenOnly: Boolean(item['womenOnly']),
    status: item['status'] as Trip['status'],
    createdAt: String(item['createdAt']),
  };
  if (item['latestAlert']) trip.latestAlert = publicAlert(item['latestAlert']);
  if (onTrip && item['notes']) trip.notes = String(item['notes']);
  if (onTrip && item['meetingPoint']) trip.meetingPoint = String(item['meetingPoint']);
  return trip;
}

/**
 * The reading, without the row it was stored in.
 *
 * The alert is written as its own item and then copied onto the trip, so it
 * arrives carrying `PK` and `SK`. Those name the trip, and the reading is the
 * one part of a trip that an unauthenticated parent link shows, so sending
 * them hands a trip id to someone who was given a link and nothing else. The
 * reading itself is what was promised; the keys are storage.
 */
export function publicAlert(raw: unknown): TripAlert {
  const { PK: _pk, SK: _sk, ...rest } = (raw ?? {}) as Record<string, unknown>;
  return rest as unknown as TripAlert;
}

export const firstName = (name: string): string => name.trim().split(/\s+/)[0] ?? name;

export function toView(bundle: TripBundle, userId: string | null): TripView {
  if (!bundle.trip) throw new Error('toView on a trip that is not there');
  const role = roleOf(bundle, userId);
  const onTrip = role === 'owner' || role === 'member';
  const seatsTotal = Number(bundle.trip['seatsTotal']);
  const seatsTaken = Number(bundle.trip['seatsTaken'] ?? 0);
  const view: TripView = {
    trip: toWire(bundle.trip, onTrip),
    viewerRole: role,
    memberCount: bundle.members.length,
    seatsLeft: Math.max(0, seatsTotal - seatsTaken),
  };
  if (onTrip) view.members = bundle.members;
  if (role === 'owner') view.requests = bundle.requests.filter((r) => r.status === 'pending');
  return view;
}

/** Who this account cannot see, and who cannot see it. Hidden both ways. */
export async function hiddenFrom(userId: string): Promise<Set<string>> {
  const mine = await ddb.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: 'PK = :p AND begins_with(SK, :s)',
      ExpressionAttributeValues: { ':p': `USER#${userId}`, ':s': 'BLOCK#' },
    }),
  );
  const out = new Set((mine.Items ?? []).map((i) => String(i['blockedId'])));
  // The other direction needs the reverse record, written at block time.
  const theirs = await ddb.send(
    new QueryCommand({
      TableName: TABLE,
      IndexName: 'GSI2',
      KeyConditionExpression: 'GSI2PK = :p AND begins_with(GSI2SK, :s)',
      ExpressionAttributeValues: { ':p': `BLOCKED#${userId}`, ':s': 'BY#' },
    }),
  );
  for (const i of theirs.Items ?? []) out.add(String(i['byUserId']));
  return out;
}

export async function profileOf(userId: string) {
  const got = await ddb.send(
    new GetCommand({ TableName: TABLE, Key: { PK: `USER#${userId}`, SK: 'PROFILE' } }),
  );
  return got.Item;
}
