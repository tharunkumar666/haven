# UI and UX

Rewritten 20 Dec 2026. This describes what is built in `web/`, not an
intention. When the code and this file disagree, the code is right and this
file is the bug. The previous version of this file described **Piste**, a
design that was replaced before the backend existed.

## The one rule the design is built around

**Nothing about who else is travelling appears until you say where you are
going.** The home page fetches no trips and names nobody; a Playwright test
asserts it makes no API call at all.

This is not a UI preference. A browsable directory of students' travel plans,
with their college and the hour they leave a hostel, is a safety problem. The
schema enforces the same cut: the board is read through `ROUTE#from#to#date`
and there is no key that returns everyone.

In practice the gate is tighter than the rule promises. `/search` is behind
`RequireAuth`, so a signed out visitor never reaches even the empty form; they
are sent to `/signin?next=/search` and brought back after signing in. That
`next` value is narrowed by `localPath` so it can only ever be a path inside
Haven.

## What each person is allowed to see

| | Route, window, reading | First name, college | Notes, meeting point, members, chat | Requests |
|---|---|---|---|---|
| Signed out | no | no | no | no |
| On the board for that route | yes | yes | no | no |
| Asked, not yet answered | yes | yes | no | no |
| Accepted member | yes | yes | yes | no |
| The poster | yes | yes | yes | yes |

Carried in the type system as `TripView`: `members` and `requests` are
optional and only populated for the roles above, so a screen cannot render
what the server would not have sent. The server applies the same rules
regardless, because a hidden control is not a permission.

## Screens

| Route | What it is for | Auth |
|---|---|---|
| `/` | One question: where are you going. Then what the product does. | open |
| `/how` | The steps, the three readings, what Haven does not do. | open |
| `/signin`, `/signup` | The college email, then a code and who you are. | open |
| `/shared/:token` | The read-only view a parent gets. | open, no account |
| `/search` | The board for one route and day. | required |
| `/trips/:id` | One trip, layered by role. | required |
| `/trips/new` | Post a trip. | required |
| `/trips` | Posted by you, travelling on, waiting on a reply. | required |
| `/chats` | One row per trip you are on. | required |
| `/profile` | Name, college, home city, gender, email alerts. | required |

## Visual language

The theme is **Furrow**, dealt by Hallmark and recorded in the stamp at the
top of `web/src/styles/app.css`. Tokens live in `tokens.css` and nothing
outside that file declares a colour or a font.

| | |
|---|---|
| Paper | `oklch(96% 0.011 85)`, a warm manila |
| Ink | `oklch(18% 0.006 60)` |
| Accent | `oklch(70% 0.19 40)`, a warm orange, on controls and the plot outline |
| Contour | `oklch(62% 0.07 58)`, the survey drawing only |
| Display | Red Hat Display 600, sentence case |
| Body | Red Hat Text |
| Outlier | Red Hat Mono, for figures, never for labels |
| Radius | 10px card, 14px entry, 6px pill |
| Surface | Notebook cards on a faint grid, over manila paper |

The material is a survey drawing: contour lines, a plot boundary, a route
dashed across it. The logo is that plot with its gate left open, and the
favicon is the same mark with the contours dropped, because a 1.4 stroke
disappears at 16 pixels.

### The reading

Three states, and the worst one is still information, not an alarm.

| Level in the API | Word on screen | Tone |
|---|---|---|
| `info` | Clear | green |
| `warning` | Heads up | amber |
| `severe` | Poor | red, muted rather than signal red |
| none yet | Not yet | hollow, muted |

The backend word and the screen word differ on purpose: the Lambda returns
`severe`, the board says **Poor**. Colour is never the only carrier, and the
sentence beside the word stays ink, because tinting a whole line red is the
form-validation idiom and that is what made an earlier draft read as an error.

A trip with no reading is the normal case, not a failure. The check runs about
three hours before departure.

## Navigation

Signed out: the wordmark, How it works, Sign in, and one filled button.

Signed in: Your trips, Chats, How it works and your first name, with Post a
trip as the filled button. On a narrow screen the header links give way to a
bottom bar. No hamburger, and nothing hidden behind a menu.

## Forms

One shape everywhere, in `web/src/components/Field.tsx`: the label sits inside
the control's top edge, then the hint or error, wired with `aria-describedby`.
Cities are a native `<select>` over the fixed 66-city list, because route keys
have to match exactly and a native select is already accessible on every phone.

Validation runs the zod schemas in `shared/src/schemas.ts`, which the Lambda
handlers import too, so the two cannot disagree about what a valid trip is.

## Motion

Furrow is mostly still. Every animation has a `prefers-reduced-motion`
fallback and the content is visible with scripting off.

## Copy

Plain sentences, sentence case, no tracked capitals, no eyebrows, no em
dashes. Buttons say what happens: *Ask to join*, *Post this trip*, *Accept*.
Empty states say what to do next and link to it. Errors say what happened and
offer the retry.

Copy never claims a check Haven cannot make. The women-only control says
plainly that Haven verifies a college email and not gender, so the poster's
approval is what decides. The trip screen says the reading email exists and
links to the profile switch, and says there is no email for a new request yet,
because that one is not built.

## What has been checked, and what has not

Sixteen Playwright checks run against the deployed site on desktop and a
phone: the home page makes no API call, the board is behind sign in, the icon
is served, there are no console errors on any public page, nothing overflows
sideways at 375, 768, 1440 or 1920, and the hero headline sits inside the
first screen.

Not checked: there has been **no full accessibility audit**. Focus states,
reduced motion, the overflow widths and the non-colour reading states are
done by construction, but nobody has run axe or a screen reader over it, and
no contrast ratio has been measured against the manila paper. That is the
largest known gap in this document.
