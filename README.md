# Saath Home

**Nobody should travel home alone at 5 AM in fog.**

Saath Home helps college students get home safely for winter break. Post your trip and find classmates going the same way by train, bus or cab. Travel together, and know what the morning looks like before you leave.

Built for [WinterHacks](https://www.wemakedevs.org/aws/winter) (WeMakeDevs × AWS Builder Center), 17 to 20 December 2026.

---

## The problem

Winter break sends students home in the same few days, often on 5 AM trains and cabs. Fog across North India delays journeys and makes travelling alone at night unsafe, and a solo cab costs full fare. Classmates are going the same way. There is just no way to find them.

## What it does

| Feature | |
|---|---|
| Post a trip | from, to, date, departure window, mode, seats |
| Find travel buddies | others on your route and date whose times overlap |
| Join and group up | request → owner accepts → trip group |
| Live group chat | realtime, no polling |
| **Fog and cold alerts** | automatic check ~3h before departure, in-app and by email |
| Trip assistant | suggests when to leave and who to travel with |

## Why it isn't a carpool app

Commute carpool apps match a car owner with a passenger for a daily city commute. Saath Home matches travellers on a once-a-season intercity journey, inside a single college's verified community. That includes two students booked on the same train who simply want company and someone to split the auto to the station with. No payments, no drivers.

---

## Architecture

```
Cloudflare Pages (React + Vite)
        │  HTTPS / WSS
        ▼
AWS ap-southeast-2 (Sydney), all serverless
  API Gateway HTTP API ──▶ Lambda api ──┐
  API Gateway WebSocket ─▶ Lambda ws ───┼──▶ DynamoDB (single table)
  EventBridge Scheduler ─▶ Lambda fogCheck ──▶ Open-Meteo ──▶ SNS
  Cognito · S3 · Bedrock (Strands Agents) · CloudWatch
```

Infrastructure is defined in `backend/template.yaml` and deployed with the AWS SAM CLI.

## Repo layout

```
web/        React + Vite frontend, organised by feature
backend/    SAM template and Lambda handlers
shared/     zod schemas, types, city list, used by both
docs/       rules compliance, architecture notes
```

## Local development

Requires Node 22, Python 3.12+, AWS CLI v2 and SAM CLI.

```sh
npm install
npm run dev --workspace web
```

Copy `.env.example` to `.env.local` and fill it in. **Never commit `.env`.**

---

## AI tools used

Required disclosure under the hackathon rules ("You can use AI coding tools. List the ones you used in your writeup."):

- **Claude (Anthropic)**, via Claude Code. Architecture and planning, rules research, AWS and Cloudflare setup, and code written during the event.
- **GitHub Spec-Kit** (`specify` CLI). Spec-driven development workflow: specification, planning, task breakdown and implementation loop.

## Licence

TBD before submission.
