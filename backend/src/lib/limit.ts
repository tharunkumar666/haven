import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { ddb, TABLE } from './ddb.js';
import { forbidden } from './http.js';

/**
 * A per account cap on the things that cost somebody else attention.
 *
 * Posting a trip or saving a profile only affects you. Asking to join reaches
 * a stranger, and a message lands in somebody's chat, so those are the two
 * that are worth a ceiling: without one, a single account can work down a
 * whole board, or flood a trip it was let into.
 *
 * The counter is the row itself. The window is baked into the key, so a new
 * window is simply a key nobody has written to yet and there is nothing to
 * reset. `ttl` lets DynamoDB throw the row away afterwards, which costs
 * nothing and keeps the table from filling with spent counters.
 *
 * The count is incremented first and judged second, on purpose. Two requests
 * racing each other both get a number, so neither slips past the cap, and
 * hammering after a refusal only pushes the count further out of reach until
 * the window turns over.
 */
export interface Limit {
  /** What is being counted, which becomes part of the key. */
  name: string;
  /** How many are allowed inside one window. */
  max: number;
  /** The window, in seconds. */
  seconds: number;
  /** What the person is told when they go over. */
  message: string;
}

export const JOIN_REQUESTS: Limit = {
  name: 'join',
  max: 10,
  seconds: 60 * 60,
  message: 'That is a lot of requests in an hour. Give the posters a chance to answer.',
};

export const MESSAGES: Limit = {
  name: 'msg',
  max: 30,
  seconds: 5 * 60,
  message: 'That is a lot of messages at once. Wait a minute before sending more.',
};

export async function enforce(limit: Limit, userId: string): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  const window = Math.floor(now / limit.seconds);

  const res = await ddb.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: { PK: `USER#${userId}`, SK: `RATE#${limit.name}#${window}` },
      UpdateExpression: 'SET #c = if_not_exists(#c, :zero) + :one, #t = :ttl',
      ExpressionAttributeNames: { '#c': 'count', '#t': 'ttl' },
      ExpressionAttributeValues: {
        ':zero': 0,
        ':one': 1,
        // Two windows of slack, so a row never expires while it is still counting.
        ':ttl': now + limit.seconds * 2,
      },
      ReturnValues: 'UPDATED_NEW',
    }),
  );

  const count = Number(res.Attributes?.['count'] ?? 0);
  if (count > limit.max) throw forbidden(limit.message);
}
