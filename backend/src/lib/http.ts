import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda';

/** The shape every error leaves as, matching ApiError in shared/src/types.ts. */
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (what = 'That is not here any more.') =>
  new HttpError(404, 'not_found', what);
export const forbidden = (why = 'That is not yours to do.') =>
  new HttpError(403, 'forbidden', why);
export const badRequest = (why: string) => new HttpError(400, 'bad_request', why);

export interface Reply {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const CORS = {
  'content-type': 'application/json',
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type,authorization',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
};

export const ok = (body: unknown, statusCode = 200): Reply => ({
  statusCode,
  headers: CORS,
  body: JSON.stringify(body),
});

export const noContent = (): Reply => ({ statusCode: 204, headers: CORS, body: '' });

export const fail = (e: unknown): Reply => {
  if (e instanceof HttpError) {
    return {
      statusCode: e.status,
      headers: CORS,
      body: JSON.stringify({ error: { code: e.code, message: e.message } }),
    };
  }
  // Never leak an internal message to a client. CloudWatch keeps the real one.
  console.error('unhandled', e);
  return {
    statusCode: 500,
    headers: CORS,
    body: JSON.stringify({
      error: { code: 'internal', message: 'Something went wrong on our side.' },
    }),
  };
};

/**
 * Who is calling, from the JWT the API Gateway authorizer already verified.
 *
 * The token is checked by API Gateway before this function is reached, so a
 * claim here is trustworthy. Never read a user id from the body or the path.
 */
export interface Caller {
  userId: string;
  email: string;
}

export function callerOf(event: APIGatewayProxyEventV2WithJWTAuthorizer): Caller {
  const claims = event.requestContext.authorizer?.jwt?.claims ?? {};
  const userId = String(claims['sub'] ?? '');
  if (!userId) throw forbidden('Sign in first.');
  return { userId, email: String(claims['email'] ?? '') };
}

export function body<T>(event: { body?: string | undefined; isBase64Encoded?: boolean }): T {
  if (!event.body) return {} as T;
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw badRequest('That request body is not JSON.');
  }
}

/** Short, unguessable enough for a link sent to one person. */
export const token = (bytes = 12): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
