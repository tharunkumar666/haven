# Shared content for the v4 comps

Three design versions of the same product. **Every fact, number and claim below is
identical in all three.** Only the design differs: theme, page shape, hero posture,
and how the condition reading is expressed. If a version invents a figure, a
testimonial or a logo, it is wrong.

## The product

**Haven.** Indian college students going home for the winter break find another
student travelling the same route on the same day, ask to join their trip, and get
a fog and cold reading on the route before they leave.

Renamed from Caravan. Use **Haven** everywhere. Each version draws its own mark in
its own material; do not reuse the old two-dot mark.

## The job

Say where you are going. That is the one action, and it is also the product's
central rule.

## The rule that shapes every screen

**Nobody is shown until the visitor names a destination.** The home page fetches
nothing and shows no person. A board of students' travel plans, with their college
and the hour they leave a hostel, is not something to hand to a visitor. The home
page must not show a trip, a name or a face.

## The three screens

| File | What it is |
|---|---|
| `index.html` | The home page. Asks the one question, then says what the product does. |
| `board.html` | Search results for Delhi to Lucknow, Sun 20 Dec. The gate has been passed. |
| `trip.html` | One trip: the route, the condition reading, who is on it, the chat. |

## Real facts, use these exactly

- 66 cities, weighted to the North Indian fog belt
- Conditions are checked about **three hours** before departure
- Three readings: **Clear**, **Heads up**, **Poor**
- Poor means visibility under 200 m
- Heads up example: patchy fog, about 850 m visibility, clearing by mid morning
- Students only, verified by college email
- The person who posted the trip approves every request
- No payments pass through Haven
- Emergency numbers: 112, and the women's helpline 1091

## The people on the board (sample data, label it as sample)

| Time window | Who | College | Mode | Room | Condition |
|---|---|---|---|---|---|
| 05:20 to 06:30 | Priya | IIIT Delhi | Train 12004 | 2 seats | Poor, visibility under 200 m before sunrise |
| 06:40 to 07:30 | Arjun | IIIT Delhi | Train 12230 | 4 seats | Heads up, patchy fog, about 850 m |
| 21:00 to 22:15 | Rohit | NSUT Delhi | Bus | 2 seats | Heads up, near 4 C at departure |

On the public board only the **first name and college** appear. Full names, notes,
the meeting point and the chat appear only on a trip you are on.

Priya's trip is **women only**. Say plainly, wherever that is shown: we verify a
college email, not gender, so it is the poster's choice and their approval, not a
check the platform can make.

## Features each version must show

Built and working:

1. The route and day search, which is the gate
2. The board, first names and colleges only
3. The condition reading, three states, calm even at its worst
4. Women-only trips, with the caveat above
5. Ask to join with a note, and the poster accepting or declining
6. The trip chat, open only to people on the trip
7. The meeting point, members only
8. A read-only link to send a parent: route, time, first names, no chat
9. Report and block
10. The route line: two cities, the mode, the distance

Shown, not yet built, so draw them as part of the product and not as promises:

11. **Email alerts** on a join request and on a poor reading
12. **The trip assistant**, one question box, answered from the trips on your route

## Writing

Plain sentences, sentence case. No em dashes. No tracked capitals, no eyebrows, no
middle dots, no emoji as icons. Buttons say what happens: *Ask to join*, *Post this
trip*, *Accept*. Never invent a metric, a quote or a logo. About 80 words on any
one screen.

## The signature

The fog reading is the only idea in this product nobody else has. Right now it is a
small line of grey text. In each version it should be the thing a visitor remembers,
made in that theme's own material.
