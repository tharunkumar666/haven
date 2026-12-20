# Deploying Haven

## What is live, as of 20 Dec 2026

| | |
|---|---|
| Frontend | https://haven-d3h.pages.dev, Cloudflare Pages, auto-deploys on push to main |
| API | https://2xwd62zrud.execute-api.ap-southeast-2.amazonaws.com/v1 |
| Cognito pool | `ap-southeast-2_HEmkA90sw` |
| Cognito client | `6dfa04ci4nqstq7f8rb1m3q3mg` |
| Table | `haven-Table-JNLK1NTKTA3N` |
| Repo | https://github.com/tharunkumar666/haven |

The three `VITE_*` values live in the Pages project's environment variables,
not in this repo. They are not secrets, they ship inside the browser bundle,
but there is no reason for them to sit in git.

**Verified end to end against the live API on 20 Dec 2026.** Signing in,
saving a profile, posting a trip and the board reading it back through GSI1.
Asking to join, the poster accepting and declining, the trip chat, the parent
link, report and block, and cancelling a trip, each checked by calling the
deployed Lambda with a real account's claims.

The fog check was run against a Delhi to Lucknow trip for 22 December, where
Open-Meteo really did forecast 100 m visibility at 08:00. It returned
`{"level":"severe","visibilityM":100,"tempC":11.5}` and sent the mail. A member
with alerts switched off got nothing, and an address SES has not verified was
rejected on its own without stopping the rest.

The assistant was called against the real board and answered from it, and
Nova Lite was confirmed to respond in Sydney on `apac.amazon.nova-lite-v1:0`.

Not yet done against the live API: signing up from scratch with a code sent to
a real mailbox.

Everything runs in **ap-southeast-2 (Sydney)**. That is not a choice: the AWS
Free Plan console has no region selector, and `settings.aws.com/projects` lists
the region as account metadata. See `ARCHITECTURE.md`.

The whole deploy happens in **CloudShell**, in the browser, with the console's
own credentials. No IAM user, no access key on your laptop, nothing to leak and
nothing to rotate afterwards.

## 0. Before you start, two things that cost nothing and unblock the rest

**Confirm the SES address.** SES starts in the sandbox, which only sends to
addresses it has verified. The fog alert has nowhere to go until this is done.

```
Console → Amazon SES → Identities → Create identity → Email address
```

Use the alert address (the one passed as `AlertEmail` at deploy), then click the link in the inbox.

**Confirm Nova answers in Sydney.** `ap-southeast-2` has no in-region Nova, so
the template uses the APAC inference profile `apac.amazon.nova-lite-v1:0`. This
is unverified. The console activity *"Use a foundation model in the Amazon
Bedrock playground"* settles it **and pays $20**, so do that rather than a test
call:

```
Console → Amazon Bedrock → Playgrounds → Chat → pick Nova Lite → send anything
```

If Nova is not offered there, the assistant is the only thing affected. Deploy
without it and cut that one route.

## 1. Open CloudShell and get the code

CloudShell is the terminal icon in the console's top bar, or the link in the
bottom left.

```sh
git clone https://github.com/<your-user>/haven.git
cd haven
```

CloudShell already has the SAM CLI, Node and git. Nothing to install.

## 2. Build and deploy

```sh
sam build --template backend/template.yaml
```

```sh
sam deploy --guided --stack-name haven --capabilities CAPABILITY_IAM
```

The guided prompts, with the answers that matter:

| Prompt | Answer |
|---|---|
| Stack Name | `haven` |
| AWS Region | `ap-southeast-2` |
| Parameter AlertEmail | the address you verified in step 0 |
| Parameter BedrockModelId | leave the default |
| Confirm changes before deploy | `y` the first time, `n` after |
| Allow SAM CLI IAM role creation | **`y`**, it needs this |
| Disable rollback | `n` |
| Save arguments to samconfig.toml | `y`, so later deploys are just `sam deploy` |

First deploy is about four minutes, mostly Cognito and the API.

## 3. Wire the frontend to it

The stack prints three outputs. Copy them into `web/.env.local`:

```sh
VITE_API_URL=https://<api-id>.execute-api.ap-southeast-2.amazonaws.com/v1
VITE_COGNITO_USER_POOL_ID=ap-southeast-2_xxxxxxxxx
VITE_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
```

`VITE_API_URL` is the switch. With it set, `web/src/lib/api.ts` stops using the
local store and calls the real API; with it unset the app still runs on its own.
That is the only line of the frontend that knows the difference.

## 4. Check it is alive

```sh
curl https://<api-id>.execute-api.ap-southeast-2.amazonaws.com/v1/health
```

Expect `{"ok":true}`. That route is the only unauthenticated one apart from the
parent link, so a 200 here means the API, the Lambda and the integration are all
up, without needing a token.

## 5. Watch it work

```sh
sam logs --stack-name haven --name ApiFn --tail
```

To fire a reading by hand rather than waiting three hours for the schedule:

```sh
aws lambda invoke --function-name $(aws cloudformation describe-stack-resource --stack-name haven --logical-resource-id FogCheckFn --query 'StackResourceDetail.PhysicalResourceId' --output text) --payload '{"tripId":"<a real trip id>"}' --cli-binary-format raw-in-base64-out /dev/stdout
```

## What this costs

Lambda, DynamoDB on demand, API Gateway and Cognito at demo volume are inside
the always-free limits or a few cents.

**Bedrock and SES are the two that meter.** Both bill per call and come out of
the Free Plan credits. A demo's worth of Nova Lite questions and alert emails is
cents, which is a fact to know rather than a problem to solve. The assistant is
capped at ten questions a day per account for exactly this reason.

The guard is the budget alarm, which **stays inert** until the subscription
email it sends is accepted. Step 0 covers that.

## Tearing it down

```sh
sam delete --stack-name haven
```

The DynamoDB table has point-in-time recovery on, so deleting the stack is not
instantly irreversible, but it does take the data with it.
