import { GetCommand, PutCommand, UpdateCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { getCity, type AlertKind, type AlertLevel } from '@saath-home/shared';
import { ddb, TABLE, kTrip, kAlert, kProfile } from './lib/ddb.js';

/**
 * The reading. This is the thing the product is for.
 *
 * EventBridge Scheduler fires this about three hours before a trip's departure
 * window opens. It asks Open-Meteo for hourly visibility and temperature at
 * BOTH ends of the route, keeps the worst values across the window, writes one
 * alert on the trip, and emails the people on it when the news is bad.
 */

const ses = new SESv2Client({});
const ALERT_EMAIL = process.env['ALERT_EMAIL'] ?? '';

interface Hourly {
  time: string[];
  visibility?: (number | null)[];
  temperature_2m?: (number | null)[];
}

async function forecast(lat: number, lon: number): Promise<Hourly> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&hourly=visibility,temperature_2m&timezone=Asia%2FKolkata&forecast_days=3`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  const json = (await res.json()) as { hourly?: Hourly };
  return json.hourly ?? { time: [] };
}

const minutes = (hhmm: string): number => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/**
 * The window we care about: from the start of departure to two hours after it
 * ends, because a train that leaves in clear air can still run into fog.
 */
function worstOver(hourly: Hourly, date: string, fromMin: number, toMin: number) {
  let visibility: number | null = null;
  let temp: number | null = null;
  hourly.time.forEach((t, i) => {
    if (!t.startsWith(date)) return;
    const hhmm = t.slice(11, 16);
    const at = minutes(hhmm);
    if (at < fromMin || at > toMin) return;
    const v = hourly.visibility?.[i];
    const c = hourly.temperature_2m?.[i];
    if (typeof v === 'number' && (visibility === null || v < visibility)) visibility = v;
    if (typeof c === 'number' && (temp === null || c < temp)) temp = c;
  });
  return { visibility, temp };
}

/**
 * The rules, written out rather than buried in a condition, because this is
 * the judgement the whole product rests on.
 */
export function readingFor(visibilityM: number | null, tempC: number | null): {
  level: AlertLevel;
  kind: AlertKind;
  message: string;
} {
  if (visibilityM !== null && visibilityM < 200) {
    return {
      level: 'severe',
      kind: 'fog',
      message: `visibility under 200 m on this route around your departure`,
    };
  }
  if (visibilityM !== null && visibilityM < 1000) {
    return {
      level: 'warning',
      kind: 'fog',
      message: `patchy fog, about ${Math.round(visibilityM)} m visibility around your departure`,
    };
  }
  if (tempC !== null && tempC <= 5) {
    return {
      level: 'warning',
      kind: 'cold',
      message: `near ${Math.round(tempC)} C at departure, carry something warm for the platform`,
    };
  }
  return { level: 'info', kind: 'clear', message: 'clear along the route at your departure time' };
}

export const handler = async (event: { tripId?: string }) => {
  const tripId = event.tripId;
  if (!tripId) throw new Error('fogCheck called with no tripId');

  const got = await ddb.send(new GetCommand({ TableName: TABLE, Key: kTrip(tripId) }));
  const trip = got.Item;
  if (!trip || trip['status'] === 'cancelled') return { skipped: true };

  const from = getCity(String(trip['fromCity']));
  const to = getCity(String(trip['toCity']));
  if (!from || !to) throw new Error(`unknown city on trip ${tripId}`);

  const date = String(trip['date']);
  const fromMin = minutes(String(trip['departStart']));
  const toMin = Math.min(24 * 60 - 1, minutes(String(trip['departEnd'])) + 120);

  // Both ends of the route. Fog at the destination strands you just as well.
  const [a, b] = await Promise.all([forecast(from.lat, from.lon), forecast(to.lat, to.lon)]);
  const wa = worstOver(a, date, fromMin, toMin);
  const wb = worstOver(b, date, fromMin, toMin);

  const pick = (x: number | null, y: number | null) =>
    x === null ? y : y === null ? x : Math.min(x, y);
  const visibilityM = pick(wa.visibility, wb.visibility);
  const tempC = pick(wa.temp, wb.temp);

  const reading = readingFor(visibilityM, tempC);
  const checkedAt = new Date().toISOString();

  const alert = {
    ...kAlert(tripId, checkedAt),
    tripId,
    level: reading.level,
    kind: reading.kind,
    message: reading.message,
    ...(visibilityM !== null ? { visibilityM: Math.round(visibilityM) } : {}),
    ...(tempC !== null ? { tempC: Math.round(tempC) } : {}),
    checkedAt,
  };

  await ddb.send(new PutCommand({ TableName: TABLE, Item: alert }));
  await ddb.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: kTrip(tripId),
      UpdateExpression: 'SET latestAlert = :a',
      ExpressionAttributeValues: { ':a': alert },
    }),
  );

  // A poor reading is worth an email. A clear one is news nobody needs.
  const sent: string[] = [];
  if ((reading.level === 'severe' || reading.level === 'warning') && ALERT_EMAIL) {
    const members = await ddb.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: 'PK = :p AND begins_with(SK, :s)',
        ExpressionAttributeValues: { ':p': `TRIP#${tripId}`, ':s': 'MEMBER#' },
      }),
    );
    const items = members.Items ?? [];
    const names = items.map((m) => String(m['name'])).join(', ');

    // The people actually travelling, each at the address on their own
    // profile, and only those who asked to be told.
    const travellers = await Promise.all(
      items.map(async (m) => {
        const userId = String(m['SK']).slice('MEMBER#'.length);
        const got = await ddb.send(
          new GetCommand({ TableName: TABLE, Key: kProfile(userId) }),
        );
        const p = got.Item;
        if (!p || p['emailAlerts'] !== true) return null;
        const email = String(p['email'] ?? '').trim();
        return email.length > 0 ? email : null;
      }),
    );

    // The alert address is always on the list, so a reading is never lost when
    // nobody on the trip has alerts switched on.
    const recipients = [
      ...new Set([ALERT_EMAIL, ...travellers.filter((e): e is string => e !== null)]),
    ];

    const heading =
      reading.level === 'severe'
        ? `Haven: poor reading on ${from.name} to ${to.name}`
        : `Haven: rough reading on ${from.name} to ${to.name}`;
    const text =
      `The reading on ${from.name} to ${to.name}, ${date}, taken about three ` +
      `hours before you leave: ${reading.message}.\n\n` +
      `On this trip: ${names}.\n\n` +
      `This is a measurement, not a warning. Decide with it.`;

    // One message per address, each with its own catch, so an address SES will
    // not deliver to does not stop the rest.
    await Promise.all(
      recipients.map((address) =>
        ses
          .send(
            new SendEmailCommand({
              FromEmailAddress: ALERT_EMAIL,
              Destination: { ToAddresses: [address] },
              Content: {
                Simple: {
                  Subject: { Data: heading },
                  Body: { Text: { Data: text } },
                },
              },
            }),
          )
          .then(() => {
            sent.push(address);
          })
          .catch((e) => console.error('ses send failed for one recipient', e)),
      ),
    );
  }

  return { tripId, level: reading.level, visibilityM, tempC, sent: sent.length };
};
