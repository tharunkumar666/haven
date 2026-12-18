# Architecture

The React frontend is served by Cloudflare Pages. Everything else runs serverless on AWS in **ap-southeast-2 (Sydney)**, deployed from one AWS SAM template. Nothing runs all the time, so idle cost is near zero.

```
Cloudflare (free)                      AWS ap-southeast-2 (Sydney)
┌───────────────────────┐   HTTPS   ┌──────────────────────────────────────────────┐
│ Pages: React + Vite   │──────────▶│ API Gateway HTTP API (JWT authorizer=Cognito)│
│ DNS + CDN + SSL       │           │        └─▶ Lambda: api (Node 22, TS)         │
│ Turnstile on signup   │◀── WSS ───│ API Gateway WebSocket ─▶ Lambda: ws          │
└───────────────────────┘           │ DynamoDB: single table "SaathHome"           │
                                    │ Cognito User Pool (email sign-up)            │
                                    │ S3: avatars (presigned PUT)                  │
                                    │ EventBridge Scheduler: one-time per trip     │
                                    │   at departure−3h ─▶ Lambda: fogCheck        │
                                    │   ─▶ Open-Meteo ─▶ SNS + WebSocket push      │
                                    │ Bedrock (Nova Lite) via Strands Agents       │
                                    │ CloudWatch Logs · AWS Budgets                │
                                    └──────────────────────────────────────────────┘
                              Infrastructure: AWS SAM (sam build && sam deploy)
```

## Components

| Component | Service | Responsibility |
|---|---|---|
| Web app | Cloudflare Pages | Serves the React SPA over the CDN with SSL |
| Bot check | Cloudflare Turnstile | Blocks scripted sign-ups; token verified in a Cognito pre-sign-up Lambda |
| Identity | Cognito User Pool | Email sign-up with verification code, JWTs |
| REST API | API Gateway HTTP API | Routes `/v1/*`, validates the Cognito JWT, CORS locked to our origins |
| API logic | Lambda `api` (Node 22, TS) | All trip, request, profile and alert logic behind a small router |
| Realtime | API Gateway WebSocket API | Group chat and live alert push |
| Realtime logic | Lambda `ws` | `$connect`, `$disconnect`, `joinTrip`, `sendMessage`, fan-out |
| Database | DynamoDB `SaathHome` (on-demand) | All data, one table, two indexes, TTL on connections |
| Scheduler | EventBridge Scheduler | One one-time schedule per trip at departure − 3h |
| Fog check | Lambda `fogCheck` | Fetches forecast, applies rules, saves and sends alerts |
| Notifications | SNS + email subscriptions | Email alerts; in-app alerts go over the WebSocket |
| AI assistant | Lambda `assistant` (Python) + Bedrock | "When should I leave, and who with?" |
| File storage | S3 | Profile photos via presigned URLs; bucket blocks public access |
| Weather | Open-Meteo | Hourly visibility and temperature; free, no key |
| Monitoring | CloudWatch + Budgets | 7-day log retention; budget alarms live |

## Authentication

1. Sign-up form collects email, password and a Turnstile token, then calls Cognito `SignUp`.
2. A Cognito **pre-sign-up Lambda** verifies the Turnstile token with Cloudflare and rejects the sign-up if it fails.
3. Cognito emails a 6-digit code to confirm.
4. After login the ID token is held in memory, the refresh token in local storage, refreshed before the 1-hour expiry.
5. REST calls send `Authorization: Bearer <id token>`. API Gateway's JWT authorizer validates it; the Lambda reads only `sub` and `email` from verified claims.
6. The WebSocket connects with `?token=<id token>`; `$connect` verifies it with `aws-jwt-verify` and rejects bad tokens with 401.

**Authorisation is always server-side.** Owner-only and member-only checks run in the Lambda on every call, from the verified `sub`, never from anything the client sends.

## Data model

One DynamoDB table, `SaathHome`, partition key `PK`, sort key `SK`, both strings.

| Entity | PK | SK | Key attributes |
|---|---|---|---|
| User profile | `USER#<sub>` | `PROFILE` | name, email, college, homeCity, avatarKey |
| Trip | `TRIP#<tripId>` | `META` | ownerId, fromCity, toCity, date, departStart, departEnd, mode, seatsTotal, seatsTaken, status, scheduleName |
| Trip member | `TRIP#<tripId>` | `MEMBER#<sub>` | name, role, joinedAt, reachedAt |
| Join request | `TRIP#<tripId>` | `REQ#<sub>` | name, message, status, createdAt |
| Chat message | `TRIP#<tripId>` | `MSG#<ISO>#<id>` | senderId, senderName, text |
| Alert | `TRIP#<tripId>` | `ALERT#<ISO>` | level, kind, visibilityM, tempC, message |
| WS connection | `CONN#<connId>` | `META` | userId, tripId, ttl (2h) |
| Trip connections | `TRIP#<tripId>` | `CONN#<connId>` | userId, ttl (2h) |
| Assistant quota | `USER#<sub>` | `QUOTA#<yyyy-mm-dd>` | count, ttl (2 days) |

**GSI1, route search** (trip items only)
- `GSI1PK = ROUTE#<fromSlug>#<toSlug>#<date>` e.g. `ROUTE#delhi#lucknow#2026-12-22`
- `GSI1SK = <departStart HH:mm>#<tripId>`
- Query `GSI1PK = :route AND GSI1SK BETWEEN :start AND :end~` returns every trip on that route and day in the window.

**GSI2, my trips** (member items)
- `GSI2PK = USER#<sub>`, `GSI2SK = TRIP#<date>#<tripId>`

City slugs come from the fixed list in `shared/src/cities.ts`. That keeps route keys exact and supplies lat/lon to the fog check.

### Access patterns

| Screen or action | Operation |
|---|---|
| Search trips | Query GSI1 by route, date, time range |
| My trips | Query GSI2 by user |
| Trip page | Query `PK = TRIP#<id>`, one call returns trip, members, requests, alerts |
| Chat history | Query `PK = TRIP#<id> AND begins_with(SK, "MSG#")`, newest 50 |
| Accept request | **Transaction**: update request, put member, increment `seatsTaken` with condition `seatsTaken < seatsTotal` |
| Fan out a message | Query `PK = TRIP#<id> AND begins_with(SK, "CONN#")` |

The accept transaction is what stops two simultaneous accepts overbooking a trip. It is a correctness requirement, not an optimisation.

## REST API

Base path `/v1`. Everything except `/health` requires a valid token. Bodies validated with the zod schemas in `shared/`. Errors return `{ "error": { "code", "message" } }`.

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | Unauthenticated |
| GET · PUT | `/me` | Profile; 404 until onboarding |
| POST | `/uploads/avatar` | Presigned S3 PUT, 5-min expiry, images only, 2 MB cap |
| POST | `/trips` | Creates trip + owner member + EventBridge schedule |
| GET | `/trips/search` | GSI1 query; excludes full and cancelled |
| GET | `/trips/mine` | GSI2 query |
| GET | `/trips/{id}` | Members-only detail; requests owner-only |
| PATCH · DELETE | `/trips/{id}` | Owner only; moves or deletes the schedule |
| POST | `/trips/{id}/requests` | One pending request per user per trip |
| POST | `/trips/{id}/requests/{userId}/accept` · `/decline` | Owner only |
| DELETE | `/trips/{id}/members/me` | Leave; frees a seat |
| GET | `/trips/{id}/messages` | Paged, 50 per page |
| POST | `/trips/{id}/checkin` | Marks reached home |
| POST | `/trips/{id}/fog-check` | Owner only, the "Run check now" button |
| POST | `/assistant` | 10 calls per user per day |

## WebSocket

`wss://<api-id>.execute-api.ap-southeast-2.amazonaws.com/prod?token=<id token>`

| Direction | Message |
|---|---|
| → server | `{ action: "joinTrip", tripId }`, membership checked server-side |
| → server | `{ action: "sendMessage", tripId, text }`, saved then broadcast |
| → server | `{ action: "ping" }`, every 5 min; API Gateway drops idle connections at 10 |
| ← client | `{ type: "message" \| "alert" \| "member", ... }` |

On `PostToConnection` 410 Gone, the connection's items are deleted. The client reconnects with backoff (1, 2, 4, then 8s) and re-sends `joinTrip`.

## Fog and cold check

1. `POST /trips` creates an EventBridge schedule `trip-<tripId>`, expression `at(<departure − 3h UTC>)`, target `fogCheck`, `ActionAfterCompletion: DELETE`. Departure under 3h away runs the check immediately.
2. `fogCheck` loads the trip, looks up both cities' coordinates, calls Open-Meteo for hourly `visibility` and `temperature_2m` with `timezone=Asia/Kolkata`.
3. Evaluates from departure start to 2h after departure end, **at both ends of the route**, keeping the worst values.
4. Rules:
   - visibility < 200 m → **severe**: dense fog, consider leaving later
   - visibility 200 to 1000 m → **warning**: fog likely, allow extra time
   - temperature < 8 °C → **warning** (cold)
   - otherwise → **info**: conditions look clear
5. Writes an `ALERT#` item, pushes over WebSocket, and publishes one SNS message per member with a `userId` attribute. Each member's email subscription filters on `{ "userId": ["<sub>"] }`.
6. Scheduler retries twice; failures go to a DLQ and show in CloudWatch.

## AI assistant

- Python 3.12 Lambda, Strands Agents, Amazon Nova Lite on Bedrock.
- **Model ID: `apac.amazon.nova-lite-v1:0`.** The APAC inference profile, which spans the APAC regions including ap-southeast-2. Not yet confirmed to answer from Sydney; the Bedrock playground activity settles that and pays $20 for it.
- **No model-access request exists any more.** AWS enables most models on first use and starts the subscription automatically. What it needs: `aws-marketplace:Subscribe`, `Unsubscribe` and `ViewSubscriptions` on the role, a valid payment method, and a **Paid** account plan.
- Tools: `get_forecast(city, date)` (Open-Meteo), `find_trips(from, to, date)` (GSI1).
- Limits: ~500 output tokens, 10 calls per user per day, 20s timeout.

## Security

- One IAM role per Lambda, scoped to the actions it needs on one table, topic or bucket.
- CORS allows only the production origin and `localhost:5173`.
- API Gateway throttling: 20 rps steady, 40 burst per route.
- The Turnstile **secret key** lives in SSM Parameter Store as SecureString. The repo holds `.env.example` only.
- Chat text is rendered as plain text, never HTML.
- S3 blocks all public access; photos served via short-lived presigned GETs.

## Cost guardrails

Serverless only, nothing always-on, no EC2, RDS or NAT Gateway. Log retention 7 days. Bedrock is the only metered piece, capped by the per-user daily quota. Two AWS Budgets alarms are live: a zero-spend budget at $0.01 and a $10 budget at 80%, both measured on **unblended** cost so credits don't mask real spend.

## Deploying without an access key

The account's free plan lists 103 services, and every service this architecture needs is among them: Lambda, API Gateway, DynamoDB, Cognito, S3, EventBridge, SNS, SES, CloudWatch, CloudFormation, Systems Manager, Bedrock, IAM and CloudShell. The earlier assumption that the free plan blocked Bedrock was wrong.

**CloudShell is the deploy path.** It runs in the browser with the console user's own credentials, so `sam deploy` needs no IAM user and no long-lived access key on anyone's laptop. That removes the blocker that stopped work earlier, and it is the better practice anyway: no key to leak, no key to rotate, nothing to delete after the event.

```
push to GitHub  ->  open CloudShell  ->  git clone  ->  sam build  ->  sam deploy
```

Two things to know about CloudShell before relying on it:

- The home directory holds 1 GB and the session stops after roughly 20 minutes idle. Clone and build inside it rather than uploading `node_modules`.
- SAM CLI and the AWS CLI are preinstalled, so nothing needs installing first.

Still to confirm in the console, because the service list marks some entries "paid plan required" or "advanced features activation required" and the badges are not legible in the screenshot:

- Whether **Bedrock** carries either badge. If it does, the assistant is the only feature affected, and it is already last in the cut order.
- That **Nova Lite** answers from ap-southeast-2 through `apac.amazon.nova-lite-v1:0`.

## The region is not a choice

The account is on the AWS Free Plan, in the Projects console. Checked in the
console on 18 Dec 2026: there is no region selector in the top bar, and
`settings.aws.com/projects` lists the region as account metadata, next to the
management account id and the organisation id, rather than as a setting:

```
Region   Asia Pacific (Sydney) ap-southeast-2
```

The experience switcher offers Console, Amplify and Settings only, so there is no
classic console to reach a region picker from. **Everything deploys to
ap-southeast-2.** For an India-only product that adds roughly 150 ms of latency
from Indian users, which does not matter for a demo and would matter for a real
launch.

Also recorded from that page, since both correct earlier notes here:

- The free plan runs to **4 Jun 2027**, 169 days out, not the six months AWS's
  generic page describes.
- **$119.99 in credits** remain, with up to $100 more available from the console
  activities. Bedrock inference and SES have no free allowance at all, so they are
  paid from these credits. A demo's usage is cents.
- The page offers **Activate advanced features**, for "features that have been
  pre-configured by AWS". That is the likely gate behind the earlier IAM refusal.
