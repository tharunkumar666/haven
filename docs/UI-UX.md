# UI/UX design

A new user should go from landing page to seeing a match in four screens. Every screen has one main action.

## Principles

1. **One main action per screen**, shown as the single filled button.
2. **Safety is visible.** Fog and cold status appears on every trip card, not buried in a detail page.
3. **Trust comes from the college.** Every person shows their college beside their name.
4. **Calm, wintry, warm.** Cool blues for the interface, warm amber for people and actions.
5. **Works on a bad connection.** Skeletons, optimistic chat, clear retry states.

## Visual language

| Token | Value | Use |
|---|---|---|
| Primary | Deep winter blue `#1E3A8A` | Headers, links, primary buttons |
| Accent | Warm amber `#F59E0B` | Actions on people ("Request to join") |
| Surface | Snow `#F8FAFC` / dark `#0B1220` | Page background |
| Severe | `#DC2626` | Dense fog |
| Warning | `#D97706` | Fog likely, cold |
| Clear | `#16A34A` | Conditions clear |
| Heading | Plus Jakarta Sans 600 | Titles |
| Body | Inter 400/500, min 16px mobile | Everything else |
| Radius | 12px cards, 8px inputs | Soft, friendly |
| Spacing | 4px grid; 16px page padding mobile, 24px desktop | Rhythm |
| Icons | lucide: `Snowflake` `CloudFog` `Train` `Car` `Bus` `Plane` `Users` `MessageCircle` | Mode and status |

Dark mode follows the system setting via Tailwind CSS variables.

## Navigation

Mobile: a bottom bar with Home, Search, **Post** (raised centre), Assistant and Profile.
Desktop: the same items in a left sidebar.

## Screens

**Landing**
- Headline: *Nobody should travel home alone at 5 AM in fog.*
- Subline: find classmates going your way by train, bus or cab, and get warned before the weather turns.
- Button: "Find my travel buddy".
- Three feature rows, **fog alerts first**, then Match, then Chat.
- A sample trip card showing a fog warning, the value lands before sign-up.

**Sign up / verify**
- Email, password (show toggle, rules listed), Turnstile widget.
- Then a 6-box code input, "Resend code" after 30s.
- Plain-language errors: "That code has expired. We sent a new one."

**Onboarding**, one screen: name, college (searchable, free text allowed), home city (from the city list). Email-alert opt-in ticked by default.

**Home**
- Greeting with days until the next trip.
- Trip cards: route, date, time window, mode icon, member avatars, seats left, weather badge.
- Empty state: snowy illustration, "No trips yet", button "Post your trip home".

**Post a trip**, bottom sheet on mobile. From (defaults to college city), To (defaults to home city), Date, two time pickers, Mode as four icon toggles, Seats stepper 1 to 6, optional 200-char note. After posting, go straight to search results with your trip pinned on top.

**Find travel buddies**
- Filters: from, to, date, time window, mode.
- Cards sorted by overlap, labelled "Leaves 20 min after you".
- Each: owner name + college, mode, seats left, weather badge, "Request to join".
- No results: "No one on this route yet. Your trip is posted, and we'll show you anyone who joins."

**Trip page**
- Header: route, date, window, mode, status pill (Open / Full / Departed / Cancelled).
- **Weather card**: alert icon and colour, visibility in metres, temperature, when checked, and the owner's "Run check now" button.
- Members with "reached home" ticks. Requests (owner only) with Accept / Decline.
- Fare split: total input, per-person share.
- Chat below on mobile, right panel on desktop. Alerts also appear in chat as system messages.

**Assistant**, text box with three example chips, answer card, suggested trips as trip cards, and "7 of 10 questions left today".

## Components

| Component | States |
|---|---|
| `TripCard` | default, own trip, full, cancelled, skeleton |
| `WeatherBadge` | clear, cold, fog, dense fog, not checked |
| `AlertCard` | info, warning, severe |
| `MemberList` | owner view (with remove), member view |
| `RequestItem` | pending, accepted, declined |
| `ChatPanel` | connecting, live, reconnecting, offline |
| `CityCombobox` | empty, typing, selected |
| `ModeToggle` | cab, train, bus, flight |
| `FareSplit` | empty, calculated |
| `EmptyState` | one per list |

## Feedback and accessibility

- **Loading**: skeleton cards, never a blank page.
- **Errors**: toast for actions; inline banner + Retry for page loads.
- **Optimistic**: chat messages show immediately with a sending mark; join requests flip to "Requested" at once.
- **Connection**: chat header shows Live / Reconnecting / Offline.
- **Accessibility**: WCAG AA contrast, visible focus rings, labels on all inputs, 44px tap targets, keyboard-usable Radix dialogs.
- **Colour is never the only signal** for fog level, every badge pairs an icon and a word with its colour.
- **Times** always in IST with the day: "Tue 22 Dec, 05:00".
