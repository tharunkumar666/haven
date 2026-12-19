import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

/**
 * One document client for the whole Lambda, created at module scope so it is
 * reused across invocations and the TLS handshake is paid once.
 */
export const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

export const TABLE = process.env['TABLE'] ?? '';

// --- keys, in one place, because a typo in a key is a silent empty result ---

export const kTrip = (tripId: string) => ({ PK: `TRIP#${tripId}`, SK: 'META' });
export const kMember = (tripId: string, userId: string) => ({
  PK: `TRIP#${tripId}`,
  SK: `MEMBER#${userId}`,
});
export const kRequest = (tripId: string, userId: string) => ({
  PK: `TRIP#${tripId}`,
  SK: `REQ#${userId}`,
});
export const kMessage = (tripId: string, sentAt: string, id: string) => ({
  PK: `TRIP#${tripId}`,
  SK: `MSG#${sentAt}#${id}`,
});
export const kAlert = (tripId: string, at: string) => ({
  PK: `TRIP#${tripId}`,
  SK: `ALERT#${at}`,
});
export const kProfile = (userId: string) => ({ PK: `USER#${userId}`, SK: 'PROFILE' });
export const kBlock = (userId: string, blockedId: string) => ({
  PK: `USER#${userId}`,
  SK: `BLOCK#${blockedId}`,
});
export const kReport = (reportId: string) => ({ PK: `REPORT#${reportId}`, SK: 'META' });
export const kShare = (token: string) => ({ PK: `SHARE#${token}`, SK: 'META' });

/** The route index. This is the only way a board is ever read. */
export const routeKey = (from: string, to: string, date: string) =>
  `ROUTE#${from}#${to}#${date}`;

/** Everything one user is on. */
export const userKey = (userId: string) => `USER#${userId}`;
export const userTripKey = (date: string, tripId: string) => `TRIP#${date}#${tripId}`;
