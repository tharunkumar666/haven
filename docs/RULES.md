# WinterHacks — rules compliance file

**Keep this file in the repo (as `docs/RULES.md`) and re-read it on Sunday before submitting.**

Sources, both fetched 17 Dec 2026, both stamped "Last updated December 16, 2026":
- Event overview: https://www.wemakedevs.org/aws/winter
- Event rules: https://www.wemakedevs.org/aws/winter/rules
- Tour rulebook: https://www.wemakedevs.org/aws/rules (sections 01–08 are word-for-word identical to the event rules page)

Not yet read: the Code of Conduct (`/coc`), the judges page, the credits request form.

---

## The clock

| | |
|---|---|
| Opened | Thu 17 Dec 2026, **08:00 IST** |
| Closes | Sun 20 Dec 2026, **midnight IST** |
| Build window | 4 days |

> "Start building when the hackathon opens and stop at the deadline."

**Treat the deadline as 23:59 IST on Sun 20 Dec.** The pages say "midnight on Sunday, December 20" without saying whether that means 23:59 on the 20th or 00:00 on the 21st. Assume the earlier reading and submit Sunday evening. See Open questions.

---

## Do these now

- [ ] **Check in to Winter Hacks.** Tour registration is not the same thing: "You register once for the whole tour, then check in to each hackathon when it opens." Being registered for the tour does not enter you into this event.
- [ ] Confirm every teammate has their **own** WeMakeDevs account and **own** verified AWS Builder Center profile.
- [ ] Find the submission form URL on the event page and save it here: `________`

---

## Hard disqualifiers

Each of these ends the run for the **whole team**, not just one member.

1. **Code written before 08:00 IST on 17 Dec.** "Old projects do not count… If you began the project before the hackathon opened, it does not qualify, even if you rewrote it."
2. **A repo whose commit history does not match the event dates.** This is listed explicitly as a disqualifier. The first commit must be dated 17 Dec or later. Do not backdate, squash away the real dates, or force-push history that hides them.
3. **Passing an old project off as new.** This is why SaathVerse is not being reused — its history runs Mar–Apr 2026.
4. **Copying someone else's work**, or using third-party work without credit and a licence that permits it.
5. **Faking student status.** The overview adds that this "can get you permanently banned from WeMakeDevs events."
6. **Harassment, cheating, or abuse** of mentors, volunteers or other builders. "No appeal."

---

## What is allowed

- Open-source libraries, frameworks, public APIs, **boilerplate and starter templates**. "What gets judged is what you added during the event."
- **AI coding tools**, with one condition — see below.
- Learning, planning, reading docs and account setup before the clock started. (All of our pre-17 Dec work was planning and AWS/Cloudflare setup, which is explicitly fine: "Learn and practise as much as you want. Project work starts when the clock does.")

---

## AI tool disclosure — REQUIRED

> "You can use AI coding tools. List the ones you used in your writeup."

This is the only AI rule on any page. There are no restrictions on use, but the list is mandatory. Keep it current as you go:

**Tools used on this project:**
- **Claude (Anthropic)** — via Claude Code: architecture and planning, rules research, AWS and Cloudflare setup, and code written during the event.
- _(add any others: Copilot, Cursor, Amazon Q, etc.)_

Separately: "Anything you did not write needs a credit and a licence that allows you to use it." Keep a short credits list for third-party code and assets.

---

## Submission — three things, one form

A submission is exactly three items:

### 1. Public repository
- Must be **public** before you submit.
- History must match the event dates.

### 2. Demo video
- [ ] **Under three minutes.** Not three minutes and four seconds.
- [ ] Uploaded to **YouTube**.
- [ ] Set to **public or unlisted**.
- [ ] **Opened in a signed-out browser to confirm it plays.** The rules name this check specifically.
- [ ] **Shows AWS working.** "Your project has to use AWS, and your demo video has to show it. Naming AWS in the writeup alone is not enough."

### 3. Writeup
Must cover: the problem, the build, and where AWS fits. Plus the AI tools list.

### Submitting
- One submission per team, on the event's own form, before the deadline.
- **"Deadlines are strict."** The form closes and nothing can be entered afterwards.

---

## How it is judged

**Judges see only what you submit. There is no live demo and no call.**

This has a direct consequence: **a feature that is not in the video does not count**, even if it works and even if the writeup describes it. Budget the three minutes accordingly.

Five criteria, listed in this order. **No weights are published.**

1. **Idea and impact** — who it is for, and what it helps them do.
2. **Built on AWS** — "Using an AWS open-source project or AWS services is mandatory to win a prize."
3. **Design and usability** — would someone outside the team know what to do with it?
4. **Execution** — "Does it work?" One working feature beats five that almost work.
5. **The demo video.**

"We judge what you built, not what you spent." Local and deployed projects are scored the same way, and free-tier work "counts in full."

---

## Team rules

- 1 to 4 people. Teammates may be at different universities.
- **Each member qualifies on their own**: university student in India, 18+, verified.
- Each member registers with their own account — a captain cannot register the others.
- One submission per team; **one team per person per hackathon**.

---

## Prizes and the Amazon interview

- 8 winning teams, paid in AWS credits: 1st **$3,000**; 2nd–8th **$1,000** each.
- Everyone who submits gets a certificate.
- **Fast-track Amazon interview**: for pre-final year (2028) and final year (2027) students only. At most 10 per hackathon — "a ceiling, not a promise." Winning a prize does not qualify you, and winning nothing does not rule you out. It "does not constitute an offer of employment," and may be withdrawn at any time.
- You keep the rights to what you build; entering lets WeMakeDevs and AWS show it and name the team.

---

## Open questions to confirm with organisers

Ask on Discord **early**, not on Sunday night. The rulebook closes with: "Ask us before the clock starts, not after."

1. **Exact deadline instant** — is "midnight Sunday 20 Dec" 23:59 on the 20th, or 00:00 on the 21st?
2. **Verification timing** — section 01 says you may verify "before or after you submit"; section 06 says verified "before the hackathon you enter" for fast-track eligibility. Which applies?
3. **Submission form URL** — not found on the overview page.
4. **Tracks** — the rulebook refers to "every track" but no tracks are listed for this event.
5. **Local-only AWS use** — the rulebook says "your project has to use AWS"; the overview lists local open-source AWS tools needing no account. Does local-only satisfy it? (Not a risk for us: we deploy to AWS.)

---

## Sunday pre-submit checklist

- [ ] Repo is public, history starts 17 Dec or later
- [ ] Video under 3:00, on YouTube, public/unlisted, **plays signed out**
- [ ] Video visibly shows AWS running (console or equivalent), not just mentioned
- [ ] Writeup covers problem, build, where AWS fits
- [ ] **AI tools listed in the writeup**
- [ ] Third-party code and assets credited with licences
- [ ] Every feature you want credit for appears in the video
- [ ] Submitted on the form, once, before the deadline
