# Tech stack

Rewritten 20 Dec 2026 from the actual `package.json` files and the deployed
template. Where this disagrees with those, they are right.

TypeScript end to end. There is no Python anywhere in the project, and no
Strands Agents: an earlier draft of this document planned both, and neither
was built. The assistant is a direct Bedrock call from the same TypeScript
Lambda that serves everything else.

Everything is either free on Cloudflare or inside an AWS free allowance,
except Bedrock, which is metered.

## Frontend

Deliberately small. No UI kit, no CSS framework, no form library, no icon
package: the design is a hand-written stylesheet built on tokens, and the
forms are native controls validated by the same schemas the API uses.

| Package | Version | Why |
|---|---|---|
| react, react-dom | 18 | |
| vite | 8 | Static output, which is what Cloudflare Pages wants |
| typescript | 5 | Types shared with the Lambdas |
| react-router-dom | 7 | Client routes |
| @tanstack/react-query | 5 | Server cache, retries, loading and error states |
| amazon-cognito-identity-js | 10 | Sign up, confirm, sign in, token refresh |
| zod | 4 | The same schemas the API validates with |

Dropped from the plan and never added: Tailwind, shadcn/ui, Radix, AWS
Amplify, react-hook-form, lucide-react, date-fns. Dates are formatted by
`Intl`, in `web/src/lib/format.ts`.

## Backend

| Package | Why |
|---|---|
| Node 22 on Lambda, arm64 | Fast cold starts, cheaper, and matches local |
| esbuild via a Makefile | One small bundle per function |
| @aws-sdk/lib-dynamodb, client-dynamodb | All data |
| @aws-sdk/client-scheduler | Creates and removes a trip's fog check |
| @aws-sdk/client-sesv2 | The reading, by email |
| @aws-sdk/client-bedrock-runtime | The assistant |
| zod | Request validation, schemas shared from `shared/` |

No `ulid`: ids are random hex. No `aws-jwt-verify`: API Gateway's own Cognito
authorizer verifies the token before a Lambda is reached, so nothing in our
code parses a JWT.

## Three Lambdas, not five

| Function | Trigger |
|---|---|
| `ApiFn` | Every HTTP route, through one small router |
| `PreSignUpFn` | Cognito's PreSignUp trigger |
| `FogCheckFn` | An EventBridge schedule, one per trip |

## AWS services

| Service | Used for | Allowance |
|---|---|---|
| Lambda | All backend logic | 1M requests and 400k GB-s a month, always free |
| API Gateway HTTP API | The REST surface, with a Cognito JWT authorizer | 1M calls a month for 12 months |
| DynamoDB, on demand | All data, one table, two indexes | 25 GB always free |
| Cognito | Accounts | Free well past hackathon scale |
| EventBridge Scheduler | One schedule per trip | 14M invocations a month free |
| SES | The fog email | Billed per message, cents at demo volume. **Still in sandbox**, so only verified addresses receive |
| Bedrock, Nova Lite | The assistant | Metered, the only real cost, which is why it is capped at ten questions a day per account |
| S3 | SAM deploy artifacts only | 5 GB free. **No user uploads**: there are no profile photos |
| CloudWatch | Logs | 5 GB free |
| AWS Budgets | A cost alarm | 2 budgets free |

Not used, despite appearing in the original plan: **SNS** (SES sends directly),
**API Gateway WebSocket** (there is no realtime channel), **SSM Parameter
Store** (nothing needs a secret at runtime, because Turnstile was never wired
up).

Region is **ap-southeast-2 (Sydney)** and is not a choice: the account is on
the AWS Free Plan, whose console has no region selector.

## Cloudflare

| Service | Used for |
|---|---|
| Pages | Builds `web/` on every push to `main` and serves it, with DNS and TLS |

Turnstile has a widget registered but is **not connected to the app**.

## Tooling

| Tool | Used for |
|---|---|
| AWS SAM | Builds and deploys the backend, run from AWS CloudShell |
| Vitest | 24 unit tests on the fog grading, the address rule and the redirect guard |
| Playwright | 17 browser checks on the deployed site, desktop and phone |
| @axe-core/playwright | WCAG 2.1 AA scan of the public pages |

`npm test` runs the unit tests, `npm run e2e` the browser ones. `npm audit`
reports zero vulnerabilities, in production dependencies and across the whole
tree including build tools.

## Repository layout

```
web/        React and Vite frontend
shared/     zod schemas, types and the 66-city list, used by both sides
backend/    SAM template and the three Lambda handlers
e2e/        Playwright specs
docs/       These documents
```
