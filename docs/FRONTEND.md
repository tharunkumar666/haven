# Frontend

Rewritten 20 Dec 2026 against `web/src`. The previous version of this file
described a plan: feature folders with their own API clients, shadcn
primitives, an Amplify wrapper, a WebSocket client, an avatar upload and an
`/assistant` route. None of it was built. What follows is the code that
exists.

For the design itself, the theme and what each viewer is allowed to see, read
`UI-UX.md`. This file is about how the code is arranged.

## Principles

1. **One seam to the backend.** Every network call is a function in
   `lib/api.ts`. No component calls `fetch`. Swapping the live API for the
   local store is one environment variable, because that is the only place
   that knows the difference.
2. **One source of truth for validation.** Forms use the zod schemas from
   `@saath-home/shared`, the same objects the Lambdas parse with, so the two
   sides cannot disagree about what a valid trip is.
3. **The server decides, the UI reflects.** A hidden control is not a
   permission. Every rule the screens follow is enforced again in the API.
4. **Nothing secret in the bundle.** Every `VITE_` value ships to the browser.

## Structure

```
web/src/
  main.tsx              mounts the app
  app/App.tsx           routes, the header, the footer, the guards
  routes/               one file per screen, named for the screen
  features/
    search/RouteForm    the route and date form
    search/AskBox       the Bedrock question box, on the board
    chat/TripChat       the trip conversation and its composer
    chat/useTripChat    its data hook
  components/           Field, CitySelect, Avatar, States, Skeleton,
                        Brand, SurveyMap, VisibilityScale
  lib/
    api.ts              every call to the backend, and the local store switch
    session.tsx         Cognito, the profile, RequireAuth
    reading.ts          turns an alert into the words on screen
    format.ts           dates, times, city names, first names
    localPath.ts        narrows ?next= to a path inside Haven
    mockStore.ts        the local store used when there is no API
  styles/               tokens.css, base.css, app.css
```

There are only two feature folders, because only two screens have enough
behaviour to need one. A screen with no feature folder is a single file in
`routes/`, which is easier to read than a folder holding one component.

## Routes

The real list, from `app/App.tsx`. `UI-UX.md` carries the same table with
what each screen is for.

| Route | Guard |
|---|---|
| `/`, `/how`, `/signin`, `/signup` | open |
| `/shared/:token` | open, and needs no account |
| `/search`, `/trips`, `/trips/new`, `/trips/:id`, `/chats`, `/profile` | `RequireAuth` |

`RequireAuth` sends a signed out visitor to `/signin?next=<where they were>`
and brings them back afterwards. That `next` goes through `localPath`, so a
crafted link cannot bounce someone to another site after they have typed
their password on the real one.

There is no separate onboarding route. A signed in account with no profile
row sets `needsProfile`, and the profile screen handles both cases.

## Data layer

**`lib/api.ts`** is the whole client.

- `VITE_API_URL` already contains the `/v1` stage, so paths here have none.
- The Cognito **ID** token is fetched per request through `setTokenSource`,
  rather than handed over once, so a refresh inside Cognito is picked up
  without anything re-rendering.
- `{ error: { code, message } }` becomes a typed `ApiError`. A 401 clears the
  session, a 204 returns nothing, and a dropped connection is reported as a
  dropped connection rather than as an empty list.
- With no `VITE_API_URL` the same functions read `mockStore.ts`, so the app
  runs with no AWS at all. Sign in is the exception: it needs a real pool.

**TanStack Query** holds server state. Nothing polls. The chat updates when
the page is reloaded, because there is no WebSocket; this is a known gap, not
a design.

## States

Every list has four, and `components/States.tsx` and `Skeleton.tsx` exist so
no screen invents its own:

| State | What is shown |
|---|---|
| Loading | A skeleton in the shape of the rows, so the page does not jump |
| Failed | "That did not load" and a retry, never an empty list |
| Empty | What to do next, and a link to do it |
| Has rows | The rows |

Telling the third apart from the second matters: an earlier version showed
"You have not posted a trip" with a button inviting a duplicate, when the
real problem was a dropped connection.

## Forms

One shape, in `components/Field.tsx`: the label inside the control's top
edge, then the hint or error, wired with `aria-describedby`. Cities are a
native `<select>` over the fixed 66-city list, because route keys have to
match exactly and a native select is already accessible on every phone.

## Tests

| | |
|---|---|
| `lib/localPath.test.ts` | The redirect guard, including the backslash and tab bypasses |
| `e2e/visitor.spec.ts` | What a signed out visitor gets, and what they must not |
| `e2e/layout.spec.ts` | The frame around a page at 375, 768 and 1280 |
| `e2e/a11y.spec.ts` | axe at WCAG 2.1 AA on the public pages |

The signed in screens are not covered by any of these, because they need an
account. That is the largest gap in the frontend's testing.
