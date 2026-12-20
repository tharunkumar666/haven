# Which college addresses Haven accepts

This is the list the sign-up gate works from. It is the one thing standing
between Haven and anybody with an email address, so it is kept as a document
people can read and argue with, not buried in a regular expression.

Nothing here has been verified by me. Every row in the exceptions table below
must be checked against the college's own website before it is added, because
adding a domain is the same as handing accounts to everyone who holds one.

## How a decision is made

A domain is accepted if **either** of these is true, in this order:

1. It matches an academic pattern, below. No list needed, no deploy.
2. It appears in the exceptions table, below.

Everything else is refused, including every public mailbox.

### 1. Accepted by pattern

Implemented in `backend/src/preSignUp.ts`, with the same rule mirrored in the
browser as a courtesy.

| Ending | Who uses it | Example |
|---|---|---|
| `.ac.in` | Most Indian universities and colleges | `iiitd.ac.in` |
| `.edu.in` | Indian institutions on the newer suffix | `srmist.edu.in` |
| `.edu` | Institutions registered under the global academic suffix | `pes.edu` |
| `.ernet.in` | Older research and education network addresses | legacy institutes |

This covers every IIT, NIT, IIIT and most state universities without anybody
maintaining anything.

### Always refused, whatever else matches

A public mailbox is never a college address, even if someone's college tells
them to use one.

```
gmail.com      yahoo.com     yahoo.co.in   outlook.com   hotmail.com
live.com       proton.me     protonmail.com   icloud.com   rediffmail.com
```

### 2. The exceptions

**This is the part that needs you.** Plenty of real colleges, mostly private
ones, sit on a plain `.com`, `.org` or `.in`. The pattern turns all of them
away, and today there is no way for them in.

| Domain | College | Verified against | Checked by | Date |
|---|---|---|---|---|
| `ncet.com` | Nagarjuna College of Engineering and Technology | **not yet checked** | | |

The example above is the one raised in conversation. It is in the table as a
placeholder, not as an approval: nobody has confirmed that this is the
college's real mail domain, and it must not be shipped until someone has.

## Adding a college

Before a row is added, two things have to be true:

1. The domain is named as the student mail domain on a page of the college's
   own website, not on a directory site, and not in an email somebody sent.
2. The domain is not shared with anything else. A domain a college shares with
   a public mail provider, or one that sells addresses to the public, is not
   an identity.

Then record, in the row: where you confirmed it, who checked, and when. A row
with an empty "Verified against" is a row nobody should trust.

## How this is meant to be enforced, once it is built

**It is not built yet.** Today only the pattern runs, and this table is a
document.

The plan, in the order it should be done:

1. Keep the pattern as automatic acceptance. It is most of the traffic and it
   costs nothing to run.
2. Hold the exceptions server side, as items in the existing DynamoDB table
   (`DOMAIN#<domain>`), so adding a college is a command rather than a deploy,
   the same way the `admin` group already works.
3. An address that matches neither creates the account in a **pending** state:
   signed in, but unable to post, see a board, or message anyone, with a
   screen saying their college is being looked at. That turns a hard rejection
   into a short wait, and it means one student from a new college unlocks it
   for everyone who comes after.
4. Record the verdict **on the account** when it is made, as a group or a flag.
   Do not look the domain up on every request: the per-request check in
   `callerOf` should read a claim, not query a table.

## Why it is not simply opened up

The obvious shortcut is to allow anything that is not a public mailbox. It is
the wrong trade for this product. A domain costs a few hundred rupees, so that
rule admits anybody willing to spend them, and what it is protecting is a list
of which students are leaving a hostel at five in the morning and from where.
A narrow rule that turns away some real colleges is a problem to fix. A wide
one that lets in strangers is not a problem you find out about in time.

## The test that holds this honest

`backend/src/preSignUp.test.ts` asserts the current behaviour, including a
case that records the gap on purpose:

```
test('KNOWN GAP: a real college on a non academic domain is turned away')
```

That test is meant to fail the day the exceptions are implemented. Changing it
is the moment to check that nothing else loosened at the same time.
