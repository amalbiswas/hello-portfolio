# FilingNudge reads bills: design

Approach A approved and built on 31 December 2026 in `src/demos/ca-doc-bot`. Not published yet. Still to do: real phone photos and real handwriting.

## Why
FilingNudge knows whether a client's papers have arrived, but not what is in them. The CA's staff still open each purchase bill and type it out, and find an unreadable GSTIN days later, when the client has moved on. This reads the bill while the client still has it in hand.

This improves an existing app. It is not a new demo.

## What the test showed
68 made-up pictures went through the AI model the site already uses: 67 bills and one delivery challan. They were clean, tilted, creased, dim, faded, sideways, blurred, stained, small, and with Hindi or Bengali labels. The last 24 were new bills with random figures, made after the checks were chosen.

- Clean printed bills were read correctly. With light damage most still were, apart from a few GSTINs. Heavy blur and handwriting-style lettering caused most mistakes.
- The AI doesn't reliably say when it can't see something. On a badly blurred bill it made up a number, a date and amounts. So its answer is never trusted alone.
- With all the checks below together, no bill with a mistake went through without a warning.
- One warning pointed at the wrong place: a bill number was read as X2/903 instead of XZ/903, and only the GSTIN was flagged. So staff compare every field with the photo, not only the marked ones.
- 25 seller GSTINs were misread and none passed the GSTIN check. A fixed rule for look-alikes (O and 0, I and 1, Z and 2) corrected 9 and got none wrong.
- Text on a bill that gave orders to the AI was ignored, and the challan was recognised as not a bill.
- One reading usually takes 2 to 5 seconds, and uses about 9 of Cloudflare's 10,000 free daily units. Two readings per bill allow about 500 bills a day, shared with the other AI apps.

**Not tested:** real handwriting (the test used handwriting-style fonts), real phone photos, and real bills with logos, stamps and crowded layouts.

## Approaches
- **A. Read when the client uploads (chosen).** The client gets "Please retake, the GSTIN isn't clear" straight away. Staff approve later. It fixes the problem at the cheapest moment.
- **B. Read at the CA's desk.** Simpler for the client, but staff still have to chase for a better photo.
- **C. Approve automatically when all checks pass.** Fastest, but the test shows a wrong bill number can look fine. Not suitable for tax records.

## What it does
1. **Client:** under Purchase Bills, takes a photo or picks a sample bill. The app shows "Received", or says what to retake. They can send it anyway.
2. **CA firm:** each client gets a "Bills to check" count. Opening it shows the photo beside the fields, with doubtful ones marked and the reason in plain words.
3. Staff correct anything, then approve. Nothing is approved on its own.
4. **Ask the client:** a WhatsApp message is ready, naming the bill and what is unclear. Staff send it themselves.
5. **Month's list:** approved bills download as a file that opens in Excel.

Fields: seller, seller's GSTIN, buyer's GSTIN, bill number, date, taxable value, CGST, SGST, IGST and total.

## What AI does, and does not do
- It copies what is printed and lists what it finds unclear.
- Each photo is read twice, the second time slightly tilted and smaller. Fields that differ are marked.
- It never decides whether a bill is valid, whether credit can be claimed, or what to approve.
- If the AI is unavailable or the daily limit is reached, the photo is still saved and staff type the fields in.

## Fixed checks
- Seller's GSTIN has the right pattern and check character. Look-alikes are corrected only when the result passes, and the change is shown.
- Buyer's GSTIN is the client's own. A bill made out to another GSTIN is a common reason to lose the credit.
- Taxable value plus GST equals the total, within Rs 1 for rounding. CGST equals SGST.
- The same seller's GSTIN and bill number hasn't been added before.
- The date is real and not in the future. A bill from another month gets a reminder, not an error, because it may still be claimable.
- A challan, quotation or receipt is named as not a bill.

A bill of supply has no GST and is accepted. Extra charges such as TCS or freight may not add up, so staff can approve with a note.

## Look
The same green FilingNudge design. The new screen is a checking desk: photo on the left, fields on the right, one bill at a time. On a phone the photo stays at the top. Marked fields use words as well as colour.

## Privacy
- Real bills hold private details, so the demo offers sample bills first and asks people not to upload real ones.
- The photo goes to Cloudflare's AI to be read. Our server doesn't store or log it. The line "files never leave your device" must change to say this.
- Photos and fields stay in the visitor's browser, as in the rest of this demo. At most 20 bills are kept, because browser storage is small.

## Left out for now
PDF bills (still accepted as files, not read), item lines, HSN codes, matching with GSTR-2B, the GST portal, Tally, filing, and sharing photos between two phones.

## Also in this build
- The "Tailor it" line on the home page, already on the branch.
- Fixes from trying ProofHonk and DuesDiplomat on a real phone.

## Checks before it is called done
Done: the 68 pictures through the finished client page. 29 bills had a reading mistake and all 29 got a warning. On two of them, a wrong bill number was not the field marked.

- Tests for every fixed check, including a wrong GSTIN, look-alikes, rounding, a duplicate, another month and a bill of supply.
- The 68 pictures again through the finished app, with no mistake passing without a warning.
- At least five photos taken with a real phone of made-up bills, some truly handwritten. **This needs you.** If handwriting reads badly, the app will say it is for printed bills.
- AI off, daily limit reached, a huge photo, a file that isn't a photo, damaged saved data, full storage, and screens from a 320 px phone to a TV.
