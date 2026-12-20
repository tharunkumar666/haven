# Architecture

Rewritten 20 Dec 2026 against the deployed stack. Where this document and the
code disagree, the code is right and this is a bug.

The React frontend is served by Cloudflare Pages. Everything else is serverless
on AWS in **ap-southeast-2 (Sydney)**, from one AWS SAM template. Nothing runs
all the time, so idle cost is close to nothing.

The region is not a preference. The account is on the AWS Free Plan, whose
console has no region selector.

```
Cloudflare Pages                      AWS ap-southeast-2 (Sydney)
┌─────────────────────┐  HTTPS     ┌──────────────────────────────────────────────┐
│ React + Vite build  │  + Cognito │ API Gateway HTTP API, stage /v1              │
│ built on push to    │  ID token  │   authorizer: Cognito JWT                    │
│ main, output web/   │───────────▶│   OPTIONS /{proxy+} is unauthenticated       │
│ dist                │            │     └─▶ Lambda ApiFn ─┬─▶ DynamoDB (1 table) │
└─────────────────────┘            │                       └─▶ Bedrock Nova Lite  │
                                   │ Cognito user pool                            │
                                   │   PreSignUp trigger ─▶ Lambda PreSignUpFn    │
                                   │ EventBridge Scheduler, one per trip          │
                                   │   at departure minus 3h ─▶ Lambda FogCheckFn │
                                   │     ─▶ Open-Meteo ─▶ SES                     │
                                   │ S3: SAM deploy artifacts only                │
                                   │ CloudWatch Logs · AWS Budgets                │
                                   └──────────────────────────────────────────────┘
                        Deployed with AWS SAM, from AWS CloudShell
```

## The three Lambdas

All Node 22 on arm64, TypeScript bundled with esbuild through a Makefile.

| Function | Triggered by | Does |
|---|---|---|
| `ApiFn` | HTTP API, every route | The whole REST surface. One handler with its own small router |
| `PreSignUpFn` | Cognito PreSignUp | Decides who may open an account at all |
| `FogCheckFn` | EventBridge Scheduler | Reads the weather, writes the alert, sends the email |

There is **no WebSocket API**. An earlier draft of this document described one.
The chat saves and loads over the same HTTP API, so a new message appears on
reload rather than arriving by itself.

## Data: one DynamoDB table

Single table, on-demand billing, point-in-time recovery on.

| Item | PK | SK |
|---|---|---|
| Trip | `TRIP#<id>` | `META` |
| Member of a trip | `TRIP#<id>` | `MEMBER#<userId>` |
| Join request | `TRIP#<id>` | `REQ#<userId>` |
| Chat message | `TRIP#<id>` | `MSG#<sentAt>#<id>` |
| Weather reading | `TRIP#<id>` | `ALERT#<checkedAt>` |
| Profile | `USER#<id>` | `PROFILE` |
| Block | `USER#<id>` | `BLOCK#<blockedId>` |
| Assistant quota | `USER#<id>` | `QUOTA#<date>` |
| Rate limit counter | `USER#<id>` | `RATE#<name>#<window>` |
| Report | `REPORT#<id>` | `META` |
| Parent link | `SHARE#<token>` | `META` |

A trip and everything about it share a partition, so one query returns the
trip, its members, its requests and its chat together.

**GSI1, the route index.** `GSI1PK` is `ROUTE#<from>#<to>#<date>` and `GSI1SK`
is `<departStart>#<tripId>`. This is the only way a board is ever read, and it
is the product rule written as a schema: there is no key that returns every
student, so the board cannot be asked for everyone even by a mistake in the
code.

**GSI2, the user index.** `GSI2PK` is `USER#<id>`, `GSI2SK` is
`TRIP#<date>#<tripId>`. Everything one person is on, for "my trips".

The quota and rate limit rows carry a `ttl`, so DynamoDB removes them once the
window has passed and nothing has to sweep up.

## Who is allowed in

Two checks, in two places, because one of them is only a courtesy.

1. **Sign up** is gated by `PreSignUpFn`. A public mailbox is refused and the
   domain must be academic. The rule is deliberately narrow and is known to
   turn away real colleges on a plain `.com`; see the handover.
2. **Every authenticated request** is gated again in `callerOf`. A browser
   check can be bypassed; this one cannot.

The single exemption is membership of the `admin` group in the Cognito pool,
which arrives as a claim on the signed token. No address is written in the
source, and nothing about who is exempt is sent to a browser.

## What each viewer is allowed to see

The product rule is that nobody is listed until you say where you are going,
and the layers below it are enforced on the server, not by hiding controls.

| | Route, window, reading | First name, college | Notes, meeting point, members, chat | Requests |
|---|---|---|---|---|
| Signed out | no | no | no | no |
| On the board for that route | yes | yes | no | no |
| Asked, not yet answered | yes | yes | no | no |
| Accepted member | yes | yes | yes | no |
| The poster | yes | yes | yes | yes |

Two cuts apply wherever a trip is reached, including by id: a women-only trip
is not shown to anyone who did not answer woman, and a trip is not shown to
someone its poster has blocked. Being on the trip beats both, because the
poster approved that person. The guard is `mustBeVisible` and it answers
`notFound`, not `forbidden`, because `forbidden` would confirm the trip exists.

## The reading

1. Posting a trip creates a one-time EventBridge schedule named `trip-<id>`,
   set for three hours before the departure window opens, in UTC.
2. `FogCheckFn` asks Open-Meteo for hourly visibility and temperature at
   **both ends** of the route, over the window plus two hours, and keeps the
   worst values. Fog at the destination strands you just as well.
3. It grades the result: under 200 m is severe, under 1000 m is a warning,
   5 C or below is a warning, anything else is clear.
4. The reading is written as its own row and copied onto the trip.
5. On a severe or a warning reading it emails everyone on the trip who asked
   for alerts, at the address on their profile, plus the operator address.
   Each address is sent its own message, so one rejection does not stop the
   others.
6. `ActionAfterCompletion: DELETE` removes a schedule that has fired.
   Cancelling a trip deletes its schedule, which would otherwise never fire
   and never clean itself up.

**SES is still in sandbox**, so only verified addresses actually receive.

## The assistant

`POST /assistant` answers a question about one day's board with Amazon Bedrock,
Nova Lite, through the inference profile `apac.amazon.nova-lite-v1:0`.

The control that matters is not the prompt. It is that the model is only ever
given the same cut of the board the asker can already read: `askAssistant`
applies the same filters as the board, so a women-only trip or a blocked
person is not in the context to leak. Every value interpolated into the prompt
is flattened first, because names and colleges are typed by students and a
name that reads as instructions would otherwise steer every answer on that
route. Ten questions a day per account.

## Costs

Everything sits inside the free tiers at hackathon scale. The one service
with a real per-call price is Bedrock, which is why the assistant is capped
per account rather than per request.

## Deployment

The frontend builds on Cloudflare Pages on every push to `main`. The backend
is built and deployed from AWS CloudShell, so no AWS credentials live on a
laptop. Commands are in `docs/DEPLOY.md`.
