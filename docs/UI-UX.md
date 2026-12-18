# UI and UX

This describes what is built in `web/`, not an intention. When the code and
this file disagree, the code is right and this file is the bug.

## The one rule the design is built around

**Nothing about who else is travelling appears until you say where you are
going.** The home page fetches no trips and shows no person. Discovery lives on
`/search`, and only with a complete route and date in the URL.

This is not a UI preference. A browsable directory of students' travel plans,
with their college and the hour they leave a hostel, is a safety problem. The
API enforces the same cut: the search index is keyed on `ROUTE#from#to#date`
and there is no query that returns everyone.

## What each person is allowed to see

| | Route, window, condition | Owner's full name, notes | Members | Chat | Requests |
|---|---|---|---|---|---|
| Signed out | yes | no | no | no | no |
| Signed in, not on the trip | yes | first name only | count only | no | no |
| Requested, not yet answered | yes | first name only | count only | no | no |
| Accepted member | yes | yes | yes | yes | no |
| Owner | yes | yes | yes | yes | yes |

Carried in the type system as `TripView` in `web/src/lib/api.ts`: `members` and
`requests` are optional and are only populated for the roles above, so a screen
cannot render what the server would not have sent.

## Screens

| Route | What it is for | Auth |
|---|---|---|
| `/` | One question: where are you going. Then what the product does. | open |
| `/search` | The board for one route and day. The gate. | open |
| `/trips/:id` | One trip. Join, decide, members, chat, layered by role. | open |
| `/trips/new` | Post a trip. | required |
| `/trips` | Posted by you, travelling on, waiting on a reply. | required |
| `/chats` | One row per trip you are on. | required |
| `/profile` | Name, college, home city, email alerts. | required |
| `/how` | The four steps, the three readings, what we do not do. | open |
| `/signin`, `/signup` | College email, then a code and who you are. | open |

`/` carries the hero, one features section and a link to `/how`. The steps, the
condition levels and the safety claims are on `/how`, not stacked on the home
page.

## Visual language

The theme is **Piste**, dealt by Hallmark and recorded in the stamp at the top
of `web/src/styles/app.css`. Tokens live in `tokens.css` and nothing outside
that file declares a colour or a font.

| | |
|---|---|
| Paper | `oklch(98.5% 0.005 260)`, a cold near-white |
| Ink | `oklch(16% 0.012 260)` |
| Accent | Cobalt `oklch(52% 0.25 265)`, every control, nothing else |
| Display | Barlow Condensed, 700, sentence case |
| Body | Barlow |
| Radius | 0 everywhere |
| Rules | 1px hairline between rows, 2px above a section |
| Shadows | none |

No cards. Sections are separated by rules and space, which is why a page of
twelve trips still reads as one list rather than twelve boxes.

### The condition line

Three states, and the worst one is still information. Colour sits on an 8px pip
and the level word only; the sentence stays ink, because tinting a whole line
red is the form-validation idiom and that is what made an earlier draft read as
an error.

| Level | Word | Pip |
|---|---|---|
| `info` | Clear | green circle |
| `warning` | Heads up | amber square |
| `severe` | Poor | red diamond |
| none yet | (none) | hollow circle, muted |

The pip differs in **shape** as well as hue, so the line survives colour
blindness and a monochrome print. A trip with no reading is the normal case,
not a failure: the check runs about three hours before departure.

## Navigation

Signed out: wordmark, How it works, Sign in, and one filled button.

Signed in: the header carries Your trips, Chats, How it works and your first
name; the filled button is Post a trip. Below 48rem the header links drop and a
four-item bottom bar takes over (Search, Trips, Chats, You). No hamburger, and
nothing hidden behind a menu.

## Forms

One shape everywhere, in `web/src/components/Field.tsx`: label above, control,
then hint or error, wired with `aria-describedby`. Cities are a native
`<select>` over the fixed 66-city list, because route keys have to match exactly
and a native select is already accessible on every phone.

Validation runs the zod schemas in `shared/src/schemas.ts`, which the Lambda
handlers import too, so the two cannot disagree about what a valid trip is.

## Motion

Piste is still by default. One exception, on the record in the stylesheet
stamp: the board settles once on load, like a departure board taking an update.
`transform` and `opacity` only, and `prefers-reduced-motion` leaves the rows
visible without it.

## Copy

Plain sentences, sentence case, no tracked capitals, no eyebrows, no em dashes.
Buttons say what happens: *Ask to join*, *Post this trip*, *Accept*. Empty
states say what to do next and link to it. Errors say what happened and offer
the retry.
