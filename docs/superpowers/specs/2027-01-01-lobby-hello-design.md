# LobbyHello: design

Approved and built on 1 January 2027, with approach A.

## Why
In many housing complexes, hall bookings, notices and new residents are handled in a WhatsApp group and a register. Two families are promised the same evening, payments are hard to trace, and the guard has no quick way to reach a flat. LobbyHello keeps one calendar, one list of flats and one list of things to approve.

For housing associations and complexes with a small management committee.

## Approaches
- **A. Bookings shared between phones (recommended).** Management shares a link or QR code. A resident opens it on their own phone, sees the calendar and notices, and books. The request reaches management within a few seconds, and the slot is held for everyone. Security, family and the rest are shown with a "View as" switch on one device. It needs a small addition to the existing free database.
- **B. Everything in one browser.** Quicker to build and stores nothing online. "View as" shows all four roles, but a second phone can't book, so the clash between two families can't really be shown.
- **C. Real logins for everyone.** What a real complex needs, but a visitor would have to sign up before seeing anything, and the demo would hold real people's details. Not for a demo.

## Four roles, one "View as" switch
| Role | Can do |
|---|---|
| Management (superadmin) | Everything: towers, flats, approvals, notices, events, facilities, prices, service providers |
| Resident (owner) | Book, pay, see the calendar and notices, add family, choose whether neighbours can contact them |
| Family member | Book, and see the calendar and notices |
| Security | Find a flat, then call or WhatsApp its people. No payments or approvals |

## What it does
- **Book:** table tennis, badminton court, terrace, community hall and lounge. Each has its own slots and price, and some are free.
- **Approvals:** payments to check, new residents and new family members, in one list.
- **Calendar:** bookings and events together. Notices sit above it.
- **Flats:** towers or blocks drawn with a window for each flat, showing approved, waiting and empty, with totals.
- **Gate:** type a flat number and contact its people.
- **Help nearby:** electrician, plumber, doctor and others, added by management. Neighbours who agreed to be contacted are listed too.

## Rules
- A slot can be held or booked once only. With approach A, the database decides, so two people pressing at the same moment can't both get it.
- Paid facility: the resident pays by UPI and says so. The slot is held until management approves. If the payment isn't found, the slot becomes free and the resident sees why.
- Free facility: booked at once.
- A resident can cancel before the slot starts. Management decides any refund outside the app.
- An event blocks its facility. It can't be placed over a booking.
- A new resident can't book until management approves the name and flat.
- One owner for each flat. Family members are added by the owner, or ask to join from their own phone. Management approves each one.
- The app can't check the bank. Management confirms each payment.

## Privacy and limits
- The calendar says "Hall booked", never who booked it. Management sees the name.
- Neighbours are hidden until they choose to be listed. Security can always reach a flat.
- All people, providers and numbers are made up. Call and WhatsApp buttons show what would happen and contact nobody.
- 112 is real, so it is shown as text and not as a button, to prevent accidental calls.
- With approach A, the shared page holds the calendar, notices and booking requests, with no phone numbers. It also holds the name and flat each person types, which only management's screen shows. It closes after about 24 hours.
- On residents' own phones there are two screens, Book and Calendar. Family, neighbours and service providers are shown on management's device only.
- Requests arrive while management's page is open.
- "View as" is for the demo. A real setup needs sign-in, so each person sees only their own role.

## Look
Soft indigo on white. The towers are its one useful drawing. Same top bar and bottom menu as the other apps.

## Left out for now
AI, maintenance bills, complaints, visitor passes, parking, voting, accounts, refunds and automatic payment checks.

## On the website
- Its own app page, icon, pictures and demo. The count becomes 13.
- Jobs: "Take bookings" and "Answer customers".
- Main page heading: "Find an app for your business or community, and try it now."
- Line below: "13 working demos for Indian small businesses and housing societies. No sign-up."
- Contact form: one more choice, "I help run a housing society".
- The site's name and address stay the same. Housing associations are not described as MSMEs.

## Checks before it is called done
- Tests for slots, holds, rejection, events, approvals, flat totals and what each role may see.
- Two separate browsers booking the same slot at the same moment: only one gets it.
- A full booking between two browsers: request, pay, approve, calendar.
- A check that the shared page sends no names or phone numbers of other residents.
- Screens from a 320 px phone to a TV.
