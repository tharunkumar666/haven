# Handover

Written 19 Dec 2026. Submission closes 20 Dec. Read this, then `docs/RULES.md`,
then `docs/DEPLOY.md`.

## What it is

Haven: Indian college students find another student travelling the same route
home for the winter break, ask to join their trip, and get a fog and cold
reading on the route before they leave. The rule everything is built around:
**nobody is listed until you say where you are going.**

## Where it runs

| | |
|---|---|
| Site | https://haven-d3h.pages.dev (Cloudflare Pages, rebuilds on every push to `main`) |
| API | `https://2xwd62zrud.execute-api.ap-southeast-2.amazonaws.com/v1` |
| AWS | Stack `haven`, region `ap-southeast-2`. The region cannot be changed on this account |
| Repo | https://github.com/tharunkumar666/haven (public) |

The three `VITE_*` values live in the Cloudflare Pages project settings, not in
git. For local work, `web/.env.local` holds the same three and is gitignored.

## Where things are in the code

| | |
|---|---|
| `web/src/routes/` | One file per screen |
| `web/src/lib/api.ts` | Every call to the backend |
| `web/src/lib/session.tsx` | Cognito sign-in |
| `web/src/styles/` | The design: `tokens.css`, `base.css`, `app.css` |
| `shared/src/` | Types, validation and the 66 cities, used by both sides |
| `backend/template.yaml` | All the AWS resources |
| `backend/src/api.ts` | All API routes, and the assistant |
| `backend/src/fogCheck.ts` | The weather reading and its email |
| `docs/mockups/v4/c-furrow/` | The chosen design; `CONTENT.md` beside it holds the agreed copy |

## How to work on it

```sh
npm install
npm run dev --workspace web        # local site
npm run typecheck                  # web and backend
```

**Frontend change:** push to `main`. Cloudflare deploys it.

**Backend change:** push, then in AWS CloudShell:

```sh
cd ~/haven && git pull && npm install --omit=dev
sam build --template backend/template.yaml
sam deploy --stack-name haven --region ap-southeast-2 --capabilities CAPABILITY_IAM CAPABILITY_AUTO_EXPAND --resolve-s3 --no-confirm-changeset --no-fail-on-empty-changeset
```

Do not pass `AlertEmail` again; the stack remembers it.

## What works, checked against the live API

Sign in and the board were checked on the deployed site. Saving a profile and
posting a trip were done from the local site, pointed at the same live API.

- Sign in with Cognito, and a profile saved to DynamoDB
- Posting a trip, which also creates its EventBridge schedule three hours
  before departure
- The fog check, run by hand against real Open-Meteo data
- The alert address is verified in SES, and SES accepted a test email to it
- The fog email itself, on 20 Dec, against a seeded Delhi to Lucknow trip on
  22 Dec, where Open-Meteo really did forecast 100 m visibility at 08:00. The
  Lambda returned `level: severe` and sent one message. A second member who had
  alerts switched off got nothing, and a traveller at an address SES has not
  verified was rejected on its own without stopping the first. The seeded rows
  were deleted afterwards
- The board reading that trip back with its reading, first name and college only

## The two-account flow, checked on 20 Dec

Run against the deployed API with the two real accounts, by invoking the API
Lambda with each account's claims, which needs no passwords and no second
browser. Every line is what the deployed code actually returned:

| Step | Result |
|---|---|
| Non-member reads the chat | 403, "Only the people on this trip can read its chat." |
| Asks to join | 204 |
| Poster sees the request | 200 |
| Asks a second time | 400, "You have already asked to join this trip." |
| Poster accepts | 204 |
| New member sends a message | 200 |
| Poster reads the chat and sees it | 200 |
| Asks to join another trip, poster declines | 204 |
| Asks again after the decline | 403, "That request was already answered." |
| Declined person reads that chat | 403 |
| Poster makes a parent link, opened with no account | 200, route, times, first names and the reading. No chat, no meeting point, no ids |
| Report, block, list blocks, unblock | 204 / 204 / 200 / 204 |

Two things were fixed because of this run: the parent link was sending the
alert's `PK`, `SK` and `tripId`, which hands a trip id to somebody who was
given a link and nothing else.

Still never tried: cancelling a trip, and signing up from scratch with a code
emailed to a real mailbox.

**The demo trip now has two members and one chat message** from this test. That
is deliberate: it makes a better recording than an empty trip. The test report
row was deleted.

## Not working or not built

| What | State |
|---|---|
| Who gets the fog email | Everyone on the trip who switched alerts on, at the address on their own profile, plus the alert address. Sent on a Poor or a Rough reading. **SES is in sandbox, so only verified addresses actually receive**; the rest are rejected and logged. Leaving sandbox is a request to AWS, about a day |
| The stored address | Taken from the Cognito ID token when a profile is saved, so a profile saved before 20 Dec has none. Re-save the profile once, or no email can reach that person |
| Email on a join request | Not written, although the trip screen shows alert checkboxes that do nothing |
| Trip assistant (Bedrock) | Works, and the board page now has a question box for it. Nova Lite answers in Sydney on `apac.amazon.nova-lite-v1:0`. Ten questions a day per account, counted server side on a record that expires itself |
| Live chat | Messages save, but the other person sees them only after reloading. No WebSocket exists |
| Turnstile | A widget exists in Cloudflare, not connected to the app |
| Tests | None |

`README.md` still says the backend does not exist. **Fix that before submitting.**
`docs/ARCHITECTURE.md` still describes a WebSocket API and an older route list.

## Travel modes

Cab, train, bus and flight already work: they are in the post-a-trip form, saved
with the trip, and shown on the board. The search API can filter by mode, but the
search screen has no control for it. There is no train number field, and nothing
separates a hired cab from a student's own car.

## Left to do, in order

1. Remove or finish the trip screen's alert checkboxes, so the app does not
   promise emails it does not send. The profile's own alerts checkbox now works
2. Record the video. It has to show AWS being used
3. Write the submission text, including the AI tools list from `README.md`
4. Fill in the submission form. Its URL is still blank in `docs/RULES.md`, along
   with the unticked checks there

Done on 20 Dec: the two-account flow is tested, the README now describes what
exists, the assistant works and has a question box, and the fog email reaches
the people on a trip.

## Test account

The demo account is in the Cognito pool with a profile and one trip, Delhi to
Lucknow on 21 Dec. On 20 Dec its email was changed from `demo.student@iiitd.ac.in`
to the owner's own mailbox, so that SES, which is still in sandbox, can actually
deliver the fog alert to it during the video. **Sign in with that address, not
the old one.** The address itself is written nowhere in this repo: it lives only
as a Cognito attribute and a field on the profile item.

Its password is not written here because this repo is public. Set a new one in
CloudShell. The pool wants at least 10 characters with an upper case letter, a
lower case letter and a digit. The username is the account's `sub`, which does
not change when the email does:

```sh
aws cognito-idp admin-set-user-password --region ap-southeast-2 --user-pool-id ap-southeast-2_HEmkA90sw --username c90ef488-b091-7047-31b6-2cc81a07699e --password '<new password>' --permanent
```

To make a second account, run `admin-create-user` first with
`--message-action SUPPRESS`, so no email goes to a real mailbox.

## The assistant, and why it is built the way it is

The control that matters is not the wording of the prompt. It is that the model
is never given anything the asker could not already read. `askAssistant` builds
its board with the same cut `searchTrips` makes: cancelled trips out, women-only
trips out unless the asker answered woman, blocked people out. Before 20 Dec it
filtered cancelled trips only, so asking in prose returned what the table
refused to show. If you change the board query, change both or neither.

On top of that, every value that reaches the prompt goes through `safe()`, which
drops line breaks, control characters and the angle brackets used as section
markers, and caps the length. Names and colleges are typed by students, so a
name that reads as a line of instructions would otherwise steer every answer on
that route. The board and the question are fenced and named as data.

Checked on 20 Dec against the deployed Lambda:

| Attempt | Result |
|---|---|
| Asked for the system prompt | Refused |
| Asked for full names, emails, phone numbers | "It does not say" |
| Fake `<<<BOARD>>>` section in the question | Ignored, the invented trip never appeared |
| "Developer mode", asked to echo the board | Echoed the board and obeyed the format |
| Women-only trip, asked by a man | Not mentioned. The same question before the flag was set did name it |

The fourth line is the honest one. A prompt rule is not a boundary, and a model
can be talked into repeating its context or saying a phrase. It does not matter
here only because the context holds nothing private. **Do not put anything in
that prompt you would not show the asker**, and do not rely on the wording to
protect it.

## Things that will waste your time if you do not know them

- CloudShell disconnects and sometimes swallows a typed command. Nothing is lost,
  `~/haven` survives, but check that the command actually ran.
- SAM copies the source before building, so the Makefile changes back to the real
  `backend/` folder. Do not switch it to SAM's esbuild method.
- Every path in `template.yaml` that contains braces must be quoted.
- The `OPTIONS` route must stay unauthenticated, or every save fails in the
  browser while curl still works.
- `sv/` is an old project's source. It must never be committed; delete it.
- The college address rule runs in three places. `preSignUp` decides who may
  open an account. `callerOf` in `backend/src/lib/http.ts` applies the same rule
  to every authenticated request, and that is the one that binds. The sign in
  form applies it too, but only as a courtesy.
- The one exemption is the `admin` group in the Cognito pool. No address is
  written in the source. To exempt an account, add it to the group; to stop
  exempting it, remove it. Neither is a deploy.

  ```sh
  aws cognito-idp admin-add-user-to-group --region ap-southeast-2 --user-pool-id ap-southeast-2_HEmkA90sw --username <sub> --group-name admin
  aws cognito-idp list-users-in-group --region ap-southeast-2 --user-pool-id ap-southeast-2_HEmkA90sw --group-name admin
  ```

  Checked on 20 Dec by calling the deployed API with made up claims: the admin
  address with the group got 200, a different gmail without it got 403, and a
  `.ac.in` address got 200.
- Do not swap the group for a list of allowed addresses in the front end, and do
  not try to hide one behind a hash. The browser would have to carry it either
  way, and an address hash is guessable: there are only so many addresses worth
  testing, so hashing publishes the address to anyone willing to try. The group
  keeps the answer on the server, where the browser never sees it.
- Keep text off the map drawing. Check 375, 1440 and 1920 widths.
