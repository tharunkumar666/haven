# Frontend

Mobile-first React SPA. Students plan trips on their phones; desktop is the secondary case.

## Principles

1. **Pages never call `fetch` directly.** They compose components and call feature hooks. Every network call lives in a feature's `api.ts`.
2. **One source of truth for validation.** Forms use the zod schemas from `@saath-home/shared`, the same objects the Lambdas validate against.
3. **No polling.** Live data arrives over the WebSocket and updates the TanStack Query cache.
4. **Nothing secret in the bundle.** Every `VITE_*` value is public by definition.

## Structure

```
web/src/
  app/
    router.tsx          routes + guards
    providers.tsx       QueryClient, AuthProvider, Toaster
    layout/             AppShell, BottomNav, Sidebar
  features/
    auth/               signup, login, verify code, AuthProvider
    onboarding/         name, college, home city
    trips/              post a trip, my trips, trip detail
    search/             find travel buddies
    chat/               ChatPanel, message list, composer
    alerts/             WeatherBadge, AlertCard
    assistant/          question box, answer card
    profile/            edit profile, avatar upload
  components/ui/        shadcn primitives
  lib/
    api.ts              typed fetch client
    ws.ts               WebSocket client with reconnect
    queryClient.ts
    auth.ts             Amplify Auth wrapper
    format.ts           IST dates and times
```

Each feature folder holds `api.ts`, `hooks.ts`, `components/` and, where needed, local types. Nothing imports across features; shared pieces move to `components/` or `lib/`.

## Routes

| Route | Screen | Access |
|---|---|---|
| `/` | Landing | Public |
| `/signup` `/login` `/verify` | Auth | Public |
| `/onboarding` | Profile setup | Logged in, no profile |
| `/home` | My trips | Logged in |
| `/trips/new` | Post a trip | Logged in |
| `/search` | Find travel buddies | Logged in |
| `/trips/:id` | Trip detail + chat | Members; others see a summary |
| `/assistant` | Plan my trip home | Logged in |
| `/profile` | Edit profile | Logged in |

Two guards: `RequireAuth` sends logged-out users to `/login`; `RequireProfile` sends users without a profile to `/onboarding`.

## Data layer

**API client** (`lib/api.ts`)
- Attaches the Cognito ID token.
- Converts `{ error: { code, message } }` into a typed `ApiError`.
- On 401, refreshes the token once and retries; a second 401 logs out.

**WebSocket client** (`lib/ws.ts`)
- One connection per session, opened after login.
- Reconnect backoff 1s, 2s, 4s, then every 8s. Re-sends `joinTrip` on reconnect.
- Keep-alive ping every 5 minutes, because API Gateway drops idle connections at 10.
- Incoming events write straight into the query cache:
  - `message` → append to `['messages', tripId]`
  - `alert` → prepend to `['trip', tripId].alerts` and update the badge
  - `member` → invalidate `['trip', tripId]`

**Query keys**

```
['me']
['trips','mine']
['trips','search', params]
['trip', id]
['messages', tripId]
```

## Conventions

- **Optimistic updates** for chat (message appears at once with a "sending" mark) and join requests (button flips to "Requested" immediately), rolled back on error.
- **Loading** is skeleton cards, never a full-screen spinner or a blank page.
- **Errors**: toast for actions, inline banner with Retry for failed page loads.
- **Times** always rendered in IST with the weekday: `Tue 22 Dec, 05:00`.
- **Lazy-load routes**; first-load JS target under 150 KB gzipped.

## Environment

```
VITE_API_URL
VITE_WS_URL
VITE_COGNITO_USER_POOL_ID
VITE_COGNITO_CLIENT_ID
VITE_TURNSTILE_SITE_KEY
```

All of these are public; they ship in the bundle. The Turnstile **secret** key is backend-only and lives in SSM. See `.env.example`.

## Build and deploy

```sh
npm install
npm run dev --workspace web     # http://localhost:5173
npm run build --workspace web   # -> web/dist
```

Cloudflare Pages: build command `npm run build`, output directory `web/dist`, preview per branch.
