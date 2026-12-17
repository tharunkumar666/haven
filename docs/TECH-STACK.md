# Tech stack

TypeScript end to end, except the AI assistant which is Python for Strands Agents. Every hosted service is free on Cloudflare or covered by AWS free allowances plus the new-account credits.

## Frontend

| Tool | Version | Why |
|---|---|---|
| React | 18 | Team knows it |
| Vite | 5 | Fast dev server; static output suits Cloudflare Pages |
| TypeScript | 5 | Shared types with the backend |
| Tailwind CSS | 3 | Quick, consistent styling under time pressure |
| shadcn/ui (Radix) | latest | Accessible primitives: dialog, sheet, select, toast, tabs |
| React Router | 6 | Client-side routes |
| TanStack Query | 5 | Server cache, retries, loading and error states |
| react-hook-form + zod | 7 / 3 | Forms validated by the **same schemas as the API** |
| aws-amplify (Auth only) | 6 | Cognito sign-up, confirm, login, token refresh |
| lucide-react | latest | Icons |
| date-fns | 3 | IST formatting |
| Turnstile widget | script tag | Bot check on sign-up |

## Backend

| Tool | Why |
|---|---|
| **Node.js 22 on Lambda (arm64), runtime `nodejs22.x`** | Fast cold starts, arm64 is cheaper, and 22 matches local so dev and cloud agree |
| TypeScript bundled by esbuild via SAM | One small bundle per function |
| AWS SDK v3 (`lib-dynamodb`, `client-scheduler`, `client-sns`, `client-s3`, `client-apigatewaymanagementapi`) | Modular clients keep bundles small |
| zod | Request validation, schemas shared from `shared/` |
| aws-jwt-verify | Verifies Cognito tokens on WebSocket connect |
| ulid | Sortable IDs for trips and messages |
| Python 3.12 + Strands Agents + boto3 | The assistant Lambda |

## AWS services

| Service | Used for | Free allowance |
|---|---|---|
| Lambda | All backend logic (5 functions) | 1M requests + 400k GB-s/month, always free |
| API Gateway (HTTP + WebSocket) | REST and realtime | Low per-million; covered by credits |
| DynamoDB on-demand | All data | 25 GB storage always free |
| Cognito | Sign-up and login | Free well past hackathon scale |
| EventBridge Scheduler | Fog-check timing | 14M invocations/month free |
| SNS | Email alerts | 1,000 email notifications/month free |
| S3 | Profile photos | 5 GB free tier |
| **Bedrock (Nova Lite)** | AI assistant | **Metered, the only real cost.** Needs `apac.amazon.nova-lite-v1:0` and a **Paid** account plan |
| CloudWatch | Logs and alarms | 5 GB logs, 10 alarms free |
| SSM Parameter Store | Turnstile secret | Standard parameters free |
| AWS Budgets | Cost alarms | 2 budgets free |

## Cloudflare

| Service | Used for | Status |
|---|---|---|
| Pages | Hosting the built frontend, preview per branch | Not yet created, needs the repo |
| Turnstile | Bot check on sign-up | **Done**, widget `saath-home`, Managed mode, hostname `localhost` |
| DNS + SSL | `*.pages.dev`, or a custom domain | Free |

> When the Pages project is created, **add its `*.pages.dev` hostname to the Turnstile widget**. Turnstile rejects challenges from hostnames not on its list, so skipping this breaks signup on the deployed site.

## Third-party APIs

| API | Used for | Notes |
|---|---|---|
| [Open-Meteo](https://open-meteo.com/en/docs) | Hourly visibility and temperature | Free, no key, non-commercial |

## Developer tools

| Tool | Status |
|---|---|
| AWS CLI v2 | Installed (2.44.1) |
| AWS SAM CLI | Installed (1.175.0), also on the hackathon's open-source tool list |
| Node | Installed (v22.12.0) |
| Python | Installed (3.13.1) |
| npm workspaces | One repo: `shared`, `web`, `backend` |
| Vitest | Unit tests for matching, fog rules, validators |
| GitHub Actions | Lint, typecheck, test on push |

## Repo layout

```
saath-home/
  web/        React app, routes, features, shadcn components, api/ws clients
  backend/
    template.yaml   SAM: every AWS resource
    src/api/  src/ws/  src/fogCheck/  src/preSignUp/  src/lib/
    assistant/       Python Strands agent
  shared/     zod schemas, types, city list, imported by both sides
  docs/       RULES.md, ARCHITECTURE.md, TECH-STACK.md, FRONTEND.md, UI-UX.md
```

## Account status

The AWS account is on the **Free plan**, which blocks IAM and almost certainly Bedrock. Until it is upgraded to Paid: no access key, no `sam deploy`, no Bedrock. Local development is unaffected.
