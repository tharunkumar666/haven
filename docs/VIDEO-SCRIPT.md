# Haven, 3-minute demo video script

**Say where you are going.**

WinterHacks 2026 submission. Runtime 3:00. Spoken word count: **432**, which is
about 2 minutes 53 seconds at 150 words a minute, leaving roughly seven seconds
of pause spread across the cuts. Per-section counts are in each heading, so no
section can quietly overrun.

Narration lines are the exact words to say. Read them as written. Do not
improvise over the demo; the timings have very little slack.

---

## 0:00-0:18, why this exists (45 words)

**ON SCREEN**

Open on the Haven home page at haven-d3h.pages.dev, signed out, scrolled to the
top. Do not click anything for the first eight seconds. Let the page sit. Then
scroll slowly once, so the viewer sees a page with no list of people on it.

**NARRATION:** Winter break in India sends everyone home in the same few days.
Many of those journeys start at five in the morning, in fog, alone. The strange
part: classmates are on the same route on the same day. There is no way to find
them.

---

## 0:18-0:42, the one rule (59 words)

**ON SCREEN**

Start still signed out. Open the browser devtools Network tab on the home page and
reload, so the viewer sees that no trip request goes out. Three seconds is
enough. Close devtools. Then cut to the search page in the window already signed
in as account B, and rest on the heading `Say where you are going`, with the
`Leaving from` and `Going to` selects empty. Note: `/search` is behind
`RequireAuth`, so it cannot be shown signed out. Do not try.

**NARRATION:** One rule shapes all of Haven. Nobody is listed until you say where
you are going. A board of students, their college, and the hour they leave a
hostel is not something you hand a visitor. Discovery happens on one route and
one day, and the database index is keyed that way, so it cannot be asked for
everyone.

---

## 0:42-1:21, what it does (97 words)

**ON SCREEN**

Signed in as account B, the asker. Pick `Leaving from` Delhi, `Going to`
Lucknow, date 22 December. The board appears: the columns are Leaves, Who, Mode,
Room, Reading. Hover the Who column so the viewer registers a first name and a
college and nothing else.

Open the trip. Scroll to `Ask to travel together`, type a one-line note in the
box, click `Send request`.

Cut to account A, the poster, on the same trip, at `Requests to join`. Click
`Accept`.

Cut back to account B and reload the trip. The meeting point, the notes, the
member list and the chat are now there. Post one chat line.

Then, as account A, click `Send a parent the link` and open that link in a third
window. Point the cursor at the address bar so the viewer sees there is no trip
id in it.

**NARRATION:** So I say it. Delhi to Lucknow, the twenty second. The board comes
back: a first name, a college, the hour they leave, and the reading. That is all
it ever shows. I ask to join with a short note. The poster accepts. Now the page
opens up: the meeting point, the notes, the members, and a chat closed to
everyone not on this trip. The poster can mark a trip women only, and can send a
parent a read-only link: route, time, first names, the reading. No chat, no
meeting point, not even the trip id.

---

## 1:21-1:49, the fog reading (70 words)

**ON SCREEN**

Back on the Delhi to Lucknow trip for 22 December, the one whose check you ran
by hand before recording (see the checklist). Scroll to `The reading`. Hold on
the state word and the visibility scale, with the caption about the band under
200 m visible in frame. The board grades it `Poor`; `severe` is the level the
Lambda returns internally, so say the sentence as written and do not point at
the word expecting it to read "severe".

Then cut to the AWS console, EventBridge Scheduler, schedule list in
ap-southeast-2, showing one `trip-` schedule. Then the `FogCheckFn` function
page in the Lambda console.

**NARRATION:** The reading is not fetched when you look. When a trip is posted it
schedules its own check. Three hours before the departure window, EventBridge
fires a Lambda. It reads Open-Meteo visibility and temperature at both ends of
the route, keeps the worse, and emails everyone on the trip who asked for
alerts. When I tested it, Delhi on the twenty second came back at one hundred
metres, graded severe.

---

## 1:49-2:16, the assistant, and the bug that mattered (67 words)

**ON SCREEN**

Back on the board. Scroll to `Ask about this board`, type into `Your question`
something like "Is anyone leaving before 8am?", and send it. Let the answer
render. While the narration covers the fix, cut to `askAssistant` in
`backend/src/api.ts` (near the end of the file, with the comment about the model
being handed the same board the asker could already read). Have that file open
at that function before recording.

**NARRATION:** A question box on the board, on Bedrock. The first version handed
the model every trip on the route. But the board hides women-only trips from
anyone who did not answer woman, and hides anyone who blocked you. Asking in
prose would have returned what the table refused. It now gets exactly the cut you
can already read, and names are flattened before they reach the prompt.

---

## 2:16-2:36, the stack, on screen (50 words)

**ON SCREEN**

This is the judged AWS shot. CloudFormation console, region ap-southeast-2,
stack `haven`, **Resources** tab. One frame shows `PreSignUpFn`, `ApiFn`,
`FogCheckFn`, the DynamoDB table, the HTTP API and the Scheduler role. There is
no SES resource in the template, only the permission to send, so do not point at
the list expecting SES. Scroll the list once, slowly. If there is room, cut for
two seconds to the DynamoDB table overview showing the two secondary indexes.

**NARRATION:** This is the stack in Sydney. One CloudFormation stack: three Node
22 Lambdas on arm64, one DynamoDB table with two indexes, the HTTP API with a
Cognito authorizer, and the Scheduler. Deployed with SAM. Accounts are college
email only, enforced on the sign-up trigger and checked again on every request.

---

## 2:36-2:47, the honest limits (28 words)

**ON SCREEN**

Plain title card, dark background, two lines of text: "SES still in sandbox" and
"Chat updates on reload". No console, no inbox.

**NARRATION:** Two honest limits. SES is still in the sandbox, so the alert mail
only reaches verified addresses. And the chat updates on reload. There is no
socket yet.

---

## 2:47-3:00, close (16 words)

**ON SCREEN**

Back to the Haven home page, signed out, held still. Title card last:
**Say where you are going.** with the live URL under it.

**NARRATION:** Haven shows you no one until you tell it one thing. Say where you
are going.

---

## Shot list, before you record

**Tabs to have open, in this order**

1. haven-d3h.pages.dev, signed out, in a window with no bookmarks bar and no
   other tabs.
2. The same site signed in as account A, the poster, already on the Delhi to
   Lucknow trip for 22 December, scrolled to `Requests to join`.
3. The same site signed in as account B, the asker, in a separate browser
   profile or an incognito window. Not a second tab of the same profile, or the
   sessions fight.
4. AWS console, ap-southeast-2, CloudFormation, stack `haven`, Resources tab,
   already loaded.
5. AWS console, EventBridge Scheduler schedule list, and the `FogCheckFn` Lambda
   page, each on its own tab so there is no navigation on camera.

**Already done before the camera rolls**

- Both accounts signed in and token-fresh. Reload each once, so no sign-in form
  appears on screen.
- The reading on the demo trip already populated. The schedule for a 22 December
  trip does not fire until 22 December, so it will not run on its own today.
  Post the trip as account A, then run the manual invoke from `docs/DEPLOY.md`
  line 132 with that trip id. `FogCheckFn` writes `latestAlert` back onto the
  trip, so the reading then renders. Reload the trip page and confirm it does not
  say `not yet taken` before you record. The forecast is re-read at invoke time,
  so the number on screen may not be one hundred metres. If it differs, change
  that one sentence of narration to match the screen.
- A trip account B has never touched. A decline is final and asking twice is
  refused, so a stale request cannot be cleared from the UI. If B has already
  asked on the demo trip, post a fresh trip as A and invoke the fog check on
  that one instead.
- One parent link already generated once, to confirm it works, then generate it
  again on camera.
- Screen resolution set so the CloudFormation Resources list fits without
  horizontal scrolling.

**Do not show**

- Any real email address. Keep out of frame: the Cognito Users list, SES Verified
  identities, the received alert email, DynamoDB Explore items, and CloudWatch
  log events for `FogCheckFn` or the alert path. Each of those prints a student
  address.
- The browser profile avatar or account menu, which shows the signed-in address
  on hover.
- The sign-in form mid-typing.
- Your AWS account id if you would rather not publish it. It appears in ARNs in
  the Resources tab and in the console top-right menu. Blur it in the edit or
  crop the frame.

**Say nothing about** gender verification, payments, or live chat delivery. None
of those exist. Haven verifies a college email, not gender; no payments pass
through it; chat updates on reload.
