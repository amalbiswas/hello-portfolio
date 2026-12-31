# Late payments app: design

Approach A approved and built on 31 December 2026 as **DuesDiplomat** (`src/demos/dues-diplomat`). Not published yet: the Hindi and Bengali messages still have to be read by the owner of this site.

## Why
Small suppliers wait long past the due date, but chasing feels risky because they may lose the buyer. Promises get buried in WhatsApp, and when a formal claim is needed the papers are scattered. This app says who to follow up with today, helps word the message, and keeps the record.

For small manufacturers and service firms that sell to other businesses on credit. One owner or accounts person uses it.

## Approaches
- **A. The owner's desk (chosen).** The owner pastes the buyer's reply. AI reads it and suggests an answer, and the owner sends it from their own WhatsApp. The buyer does nothing new. No new database is needed.
- **B. A page for the buyer.** The buyer opens a link and picks a payment date. The record is cleaner, but a buyer who is avoiding payment is unlikely to open it.
- **C. Automatic messages or calls.** Saves the most effort, but one wrong message can damage the relationship. It also needs a paid WhatsApp service.

## What it does
1. **Today:** a short list of buyers to contact, most urgent first, each with a reason such as "Promised Friday, not received".
2. **Bills:** buyer, bill number, amount, delivery date, agreed days, whether the terms are in writing, and part payments.
3. **Read a reply:** paste the buyer's message. AI picks out one of these: promised a date, says it is paid, reports a problem, asks for more time, or unclear. The owner checks it before saving.
4. **Next message:** gentle, clear or firm, in English, Hindi or Bengali. The owner can edit it, then opens WhatsApp to send it.
5. **Buyer history:** promises made, kept and broken, and the usual delay.
6. **Claim file:** one printable page per bill with dates, delivery proof, promises, part payments and estimated interest.

## What AI does, and does not do
- It reads the reply and suggests a short answer to a problem, a delay or an "already paid". Once the buyer names a date, the app's own message is used.
- It never decides dates owed, amounts, interest, urgency or legal wording. Fixed rules do.
- The app adds the bill number and amount on their own line. If the AI's wording contains figures, a threat or a false receipt, the app uses a ready-made message.
- If the AI is unavailable or the daily limit is reached, ready-made messages and manual entry still work.

## Follow-up rules
- Order: broken promise, then most days overdue, then largest amount.
- A promise pauses reminders until the day after the promised date.
- A message sent in the last three days also pauses the bill, unless there is something only the owner can settle.
- A reported problem pauses payment reminders until the owner marks it solved.
- "Paid" stays unconfirmed until the owner sees the money and records it.
- Firm wording is offered only after a broken promise or 15 days overdue. The owner can always choose a gentler one.

## Legal dates
Checked on 31 December 2026. The Act's wording (sections 2(b), 15 and 16) was read as quoted in a Supreme Court judgment of 22 January 2025. RBI circulars confirm the Bank Rate changes of October and December 2026. The earlier dates come from a published list.

- Payment is due on the date agreed in writing, and no later than 45 days after the buyer accepts the goods or service. Without written terms it is 15 days.
- Acceptance is normally the delivery date. If the buyer objects in writing within 15 days, it moves to the day the objection is settled.
- The Act doesn't say how to count part of a month. The app counts the days, and takes part payments off the bill before the interest, so the estimate stays on the low side.
- Bank Rates are typed into `config.ts` from February 2023, so older deliveries can't be added. Add a line whenever RBI changes the rate.
- An early problem noted from WhatsApp is treated as a written objection.
- Late payment carries interest at three times the RBI Bank Rate, compounded monthly. The Bank Rate has been 6.25% since 4 December 2026, making 18.75% a year. Earlier delays need the earlier rates.
- This covers micro and small firms registered on Udyam before the supply. Traders and medium firms are generally not covered.
- The firm's details can be changed below the list. The sample firm is already filled in as covered. If the firm is not covered, it uses only the agreed date and shows no legal interest.
- The 2026 changes to how disputes are settled are not yet in force, so the app does not mention them.
- Every interest figure says "estimate, check with your CA or lawyer".

## Look
An accounts desk, not a debt collector: calm, exact, and different from the other apps. The Today list is the main screen. Each bill shows a single line from delivery to due date to today, with promises marked on it. No red alarm screens.

## Privacy
- Bills and history stay in the owner's browser. The demo starts with made-up buyers.
- A pasted reply goes to Cloudflare's AI to be read. The app does not store or log it on the server. The page says so and asks for made-up details.
- Reading uses the daily limit shared with QuotePounce and PropertyBingo.

## Left out for now
Automatic sending, bank or Tally links, credit scores, filing a claim, voice notes, staff logins, and links to the other demos. AI bill reading for the CA app is a separate design.

## Checks before it is called done
- Tests for due dates (15, 30, 45 and 90 agreed days, and an objection), interest across a rate change, part payments, ordering and pauses. One interest check: Rs 10 lakh, three full months at 18.75%, is about Rs 47,600.
- Done with 36 sample replies through the real AI: English, Hindi, Bengali and mixed; vague dates such as "next week"; a part payment; a complaint; an angry reply; and a trick message.
- Suggested messages checked for invented figures, threats and wrong language. The user reads the Hindi and Bengali before publishing.
- The AI switched off, damaged or empty saved data, and screens from a 320 px phone to a TV.
- Still to do, if possible: show it to three owners, asking what they did the last time a payment was late.
