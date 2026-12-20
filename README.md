# Haven

**Say where you are going.**

Haven helps Indian college students find another student travelling the same
route on the same day over the winter break, and reads the fog and the cold on
that route before they leave.

Built for [WinterHacks](https://www.wemakedevs.org/aws/winter) (WeMakeDevs and
AWS Builder Center), 17 to 20 December 2026.

**Live:** [haven-d3h.pages.dev](https://haven-d3h.pages.dev) — the site on
Cloudflare Pages, the API on AWS in Sydney.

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

Checked end to end against the live AWS stack:

- Sign up and sign in through Cognito, and a profile saved to DynamoDB
- College-only accounts. A Lambda on Cognito's sign-up trigger refuses a public
  mailbox, and the same rule runs again on every authenticated request, so it
  holds even if the browser is bypassed
- Posting a trip, which also schedules its fog check
- The gated search and the board, showing a first name and a college only
- The fog and cold reading, drawn as a measurement on a visibility scale rather
  than a warning badge
- The fog email. Three hours before a trip's window opens, an EventBridge
  schedule fires a Lambda that reads Open-Meteo at both ends of the route and
  emails everyone on the trip who asked for alerts, through SES
- The trip assistant on Amazon Bedrock. A question box on the board, answered
  by Nova Lite from that day's board and nothing else. It is given the same cut
  of the board the asker can already see, so a women-only trip or someone who
  blocked them is not in the model's context to leak

- Ask to join with a note; the poster accepts or declines. No payments, ever.
  A decline is final, and asking twice is refused
- A chat per trip, closed to everyone who is not on it
- Women-only trips, set by the poster. Haven verifies a college email, not
  gender, so it is their choice and their approval, not a check Haven can make
- The meeting point, shown to members only
- A read-only link to send a parent: route, time, first names and the reading.
  No chat, no meeting point, and not even the trip id
- Report and block, both ways
- 112 and the women's helpline 1091 on every trip

## What is not built yet

Written down rather than implied. Nothing in the UI claims these work.

- **SES is still in sandbox**, so the fog email is delivered only to verified
  addresses. Leaving sandbox is a request to AWS, not a code change
- Email on a join request. The trip screen's alert checkboxes do nothing yet
- Live chat. Messages save and load, but the other person sees them on reload;
  there is no WebSocket
- Turnstile. A widget exists in Cloudflare and is not wired to the app
- Automated tests

---

## How it works

From a student opening the site to the fog reading landing in their inbox.

```mermaid
flowchart TD
    Start([A student needs to get home]) --> Gate{Has an account?}

    Gate -- No --> Signup[Sign up]
    Signup --> Check{"PreSignUp Lambda:<br/>is it a college address?"}
    Check -- "A public mailbox" --> Refused[Refused. Students only]
    Check -- "ac.in, edu, edu.in" --> Confirm[Confirm the emailed code]
    Confirm --> Route
    Gate -- Yes --> Route["Say where you are going:<br/>the route and the day"]

    Route --> Query[("DynamoDB route index.<br/>No key returns everyone")]
    Query --> Board["The board: first name,<br/>college, hour, reading"]

    Board --> Join[Ask to join, with a note]
    Board --> Post[Or post your own trip]
    Board --> Assistant["Ask a question about<br/>this board, in plain words"]

    Join --> Decide{The poster decides}
    Decide -- Declines --> Final([Final. No asking twice])
    Decide -- Accepts --> Member["Meeting point, members,<br/>and the trip chat open"]

    Assistant --> Nova["Bedrock Nova Lite, given only<br/>the board you can already see"]

    Post --> Schedule[/"EventBridge schedule,<br/>3 hours before departure"/]
    Schedule --> Fog["FogCheck Lambda reads Open-Meteo<br/>at both ends of the route"]
    Fog --> Grade{Worst visibility and temperature}
    Grade -- "Under 200 m" --> Poor[Poor]
    Grade -- "Under 1 km, or 5°C and below" --> Heads[Heads up]
    Grade -- Otherwise --> Clear[Clear]

    Poor --> Email["SES emails everyone on the trip<br/>who asked for alerts"]
    Heads --> Email
    Clear --> Shown[Shown on the trip, no email]
    Email --> Shown
    Shown --> Member
```

Nothing on the left of that diagram can see anything on the right of it. The
gate is not a screen that hides a list; the index the board is read from is
keyed on route and day, so there is no query that returns every student.

## Architecture

```mermaid
flowchart LR
    subgraph CF["Cloudflare"]
        Pages["Pages<br/>React and Vite<br/>builds on push to main"]
    end

    subgraph AWS["AWS ap-southeast-2, Sydney"]
        direction TB
        APIGW["API Gateway HTTP API<br/>Cognito JWT authorizer"]
        Api["Lambda: ApiFn"]
        Pre["Lambda: PreSignUpFn"]
        FogFn["Lambda: FogCheckFn"]
        Cognito[("Cognito<br/>user pool")]
        DDB[("DynamoDB<br/>one table<br/>GSI1 route, GSI2 user")]
        Sched["EventBridge Scheduler<br/>one per trip"]
        Bedrock["Bedrock<br/>Nova Lite"]
        SES["SES"]
    end

    Meteo["Open-Meteo"]
    Inbox["The students on the trip"]

    Browser([Browser]) --> Pages
    Browser -- "ID token" --> APIGW
    APIGW --> Api
    Api --> DDB
    Api --> Bedrock
    Api -- "creates and deletes" --> Sched
    Browser -- "sign up and sign in" --> Cognito
    Cognito --> Pre
    Sched --> FogFn
    FogFn --> Meteo
    FogFn --> DDB
    FogFn --> SES
    SES --> Inbox
```

Three Lambdas, Node 22 on arm64, deployed with AWS SAM from CloudShell. The
region is not a choice: the account is on the AWS Free Plan, whose console
has no region selector. See `docs/ARCHITECTURE.md` for the data model and
`docs/DEPLOY.md` for the live resources and how to redeploy.

## Repo layout

```
web/        React + Vite frontend, organised by feature
shared/     zod schemas, types and the city list, used by the frontend and the Lambdas
backend/    SAM template and the three Lambda handlers
docs/       architecture, deploy, rules compliance, UI and UX, design comps
```

`docs/ARCHITECTURE.md` is the place to start: the three Lambdas, the single
table and its two indexes, and what each viewer is allowed to see.

## Local development

Requires Node 22.

```sh
npm install
npm run dev --workspace web
```

With no `VITE_API_URL` set the app runs on a local store and needs no AWS at
all. To point it at the deployed API, copy `.env.example` to `web/.env.local`
and fill in the three `VITE_` values from `docs/DEPLOY.md`. Every `VITE_` value
is public: it ships inside the browser bundle. **Never commit `.env.local`.**

The backend is built and deployed from AWS CloudShell, so no AWS credentials
are needed on your machine:

```sh
sam build --template backend/template.yaml
sam deploy --stack-name haven --region ap-southeast-2 --capabilities CAPABILITY_IAM CAPABILITY_AUTO_EXPAND --resolve-s3
```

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
| AWS SDK for JavaScript v3, AWS SAM, amazon-cognito-identity-js | Apache 2.0 |
| GitHub Spec-Kit | MIT |

The survey map behind the hero is generated geometry drawn from seeded noise.
It is not a real survey and is not derived from any map data.

Run with no `VITE_API_URL`, the app serves a local store whose trips, names and
colleges are invented examples. On the deployed site the board shows real posts
by real accounts, and never more than a first name and a college.
