# PropertyBingo: design

Approved and built on 31 December 2026.

## Why
A small broker gets needs as loose WhatsApp messages, keeps properties in memory or a notebook, and sends the same photos to everyone. Good matches are missed, old listings waste site visits, and commission is chased late. PropertyBingo turns a message into a ranked shortlist, with the reason for each match.

For brokers with one to five people, handling both rent and sale.

## Approaches
- **A. A shared shortlist (recommended).** The customer opens the shortlist on their own phone and answers "I like it" or "Not for me" with a reason. The answers reach the broker. It needs a small addition to the existing free database, as ProofHonk did.
- **B. Everything in one browser.** Quicker to build and stores nothing online, but the customer's answers must be typed in by the broker.
- **C. AI does the ranking.** It can change its answer from one day to the next and can't be checked, so a broker can't defend it to a customer. AI is used only to read the message.

## What it does
- **Customers:** paste a message. AI reads rent or sale, type, size, area, budget and must-haves. The broker checks these before saving, and can also fill them in by hand.
- **Properties:** details, one photo, owner, and the date the owner last confirmed it.
- **Match:** each need gets a tick or a cross, like a bingo card, and the most ticks come first.
- **Compare:** up to three properties side by side.
- **Shortlist:** a WhatsApp message with a link to the customer's page.
- **Site visits:** date, time and what the customer said afterwards.

## Added advantages
- **Reverse match:** add a property and see which saved customers it suits.
- **Better next match:** after a "no", the app suggests a change, such as a lower budget. The broker accepts or ignores it.
- **Still available?** Properties not confirmed for 14 days are flagged, with a message ready for the owner.
- **Commission tracker:** what each side owes, by when, with a reminder and UPI collection.
- **Protected contact:** the customer's page shows the area, never the owner's name, number or exact address.

## Rules
- Needs are rent or sale, type, size, area, budget and each must-have. One tick each.
- Rent or sale must match, or the property isn't shown.
- Up to 10% over budget is shown as a cross with the amount over. Beyond that it isn't shown.
- Equal ticks: the property confirmed most recently comes first.
- Areas match by name. "Near" is not measured on a map.

## Privacy and limits
- The pasted message goes to Cloudflare's AI to be read. This app does not store or log it on the server. The page says so and asks for made-up details.
- Reading messages has a daily limit per visitor. The form still works without AI.
- With approach A, the shared page holds only the shortlist and the answers. The link closes after 24 hours.
- Everything else stays in the broker's browser.

## Left out for now
Maps, portal listings, legal papers, loan calculators, staff logins and automatic messages.

## Checks before it is called done
- Tests for matching, ranking, reverse match, stale listings and commission.
- At least ten sample messages through the real AI, including mixed Hindi and English, lakh and crore amounts, and missing details.
- With approach A, the shortlist tried between two separate browsers, and a check that no owner details are sent.
- Screens from a 320 px phone to a TV.
