# Haven

**Say where you are going.**

Haven helps Indian college students find another student travelling the same
route on the same day over the winter break, and reads the fog and the cold on
that route before they leave.

Built for [WinterHacks](https://www.wemakedevs.org/aws/winter) (WeMakeDevs and
AWS Builder Center), 17 to 20 December 2026.

---

## The problem

Winter break sends students home in the same few days, often on 5 am trains and
cabs. Fog across North India delays those journeys and makes travelling alone at
night worse. Classmates are going the same way. There is no way to find them.

## The rule the whole product is built around

**Nobody is listed until you say where you are going.** The home page fetches
nothing and names nobody. A board of students, their college and the hour they
leave a hostel is not something to hand a visitor. Discovery only happens on a
route and a day, and the search index is keyed that way so it cannot be asked
for everyone.

A trip then reveals itself in layers:

| | Route, window, reading | First name, college | Full name, notes, meeting point, members, chat | Requests |
|---|---|---|---|---|
| Signed out | no | no | no | no |
| On the board for that route | yes | yes | no | no |
| Asked, not yet answered | yes | yes | no | no |
| Accepted member | yes | yes | yes | no |
| The poster | yes | yes | yes | yes |

## What is built

Running today in `web/`, against a local store that stands in for the API:

- The gated search, the board, and the trip page
- Ask to join with a note; the poster accepts or declines. No payments, ever
- A chat per trip, open only to the people on it
- The fog and cold reading, drawn as a measurement on a visibility scale rather
  than a warning badge
- Women-only trips, set by the poster. Haven verifies a college email, not
  gender, so it is their choice and their approval, not a check Haven can make
- The meeting point, shown to members only
- A read-only link to send a parent: route, time and first names, no chat
- Report and block, both ways
- 112 and the women's helpline 1091 on every trip

## What is not built yet

Written down rather than implied. Nothing in the UI claims these work.

- The AWS backend. `backend/` does not exist yet; `web/src/lib/api.ts` is the
  one seam, and it switches to the real API when `VITE_API_URL` is set
- Email alerts on a join request and on a poor reading
- The trip assistant on Amazon Bedrock

---

## Architecture

```
Frontend (React + Vite)
        │  HTTPS / WSS
        ▼
AWS ap-southeast-2 (Sydney), all serverless
  API Gateway HTTP API ──▶ Lambda api ──┐
  API Gateway WebSocket ─▶ Lambda ws ───┼──▶ DynamoDB (single table)
  EventBridge Scheduler ─▶ Lambda fogCheck ──▶ Open-Meteo ──▶ SES
  Cognito · S3 · Bedrock · CloudWatch
```

The region is not a choice: the account is on the AWS Free Plan, whose console
has no region selector. See `docs/ARCHITECTURE.md`.

## Repo layout

```
web/        React + Vite frontend, organised by feature
shared/     zod schemas, types and the city list, used by the frontend and the Lambdas
docs/       architecture, rules compliance, UI and UX, design comps
backend/    SAM template and Lambda handlers (not written yet)
```

## Local development

Requires Node 22.

```sh
npm install
npm run dev --workspace web
```

Copy `.env.example` to `.env.local` and fill it in. **Never commit `.env`.**

---

## AI tools used

Required disclosure under the hackathon rules ("You can use AI coding tools.
List the ones you used in your writeup."):

- **Claude (Anthropic)**, via Claude Code. Architecture and planning, rules
  research, AWS and Cloudflare setup, the design direction, and code written
  during the event.
- **GitHub Spec-Kit** (`specify` CLI). Spec-driven development workflow.
- **Hallmark**, a Claude skill, for the design system and its linter. The three
  design directions in `docs/mockups/v4/` were produced with it.

## Credits and licences

Haven's own code is MIT, in `LICENSE`.

| What | Licence |
|---|---|
| [Open-Meteo](https://open-meteo.com/) weather data | CC BY 4.0, attribution required |
| Red Hat Display, Red Hat Text, Red Hat Mono | SIL Open Font License 1.1 |
| React, Vite, TanStack Query, React Router, zod | MIT |
| GitHub Spec-Kit | MIT |

The survey map behind the hero is generated geometry drawn from seeded noise.
It is not a real survey and is not derived from any map data.

Sample trips, names and colleges in the app are examples, labelled as such on
every screen that shows them.
