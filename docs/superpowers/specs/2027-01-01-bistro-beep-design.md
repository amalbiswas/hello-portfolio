# BistroBeep: design

Approved and built on 1 January 2027, with approach A.

## Why
In a small cafe, orders are shouted or written on slips. Items are missed, the kitchen doesn't know what came first, and the bill is added up by hand. BistroBeep keeps one order for each table, from the first item to the payment.

For cafes, small restaurants and dhabas with one owner and a few staff.

## Approaches
- **A. Orders shared between phones (recommended).** The customer scans the table's code and orders on their own phone. The order reaches the staff and kitchen screens within a few seconds. It needs a small addition to the existing free database, as ProofHonk and PropertyBingo did.
- **B. Everything in one browser.** Quicker to build and stores nothing online, but scanning a table code from another phone would not work. That is the main point of the app.

## Four screens
- **Customer:** the menu and the bill for their own table, and nothing else. They add items and a note, send the order, and see whether it is accepted, cooking or ready.
- **Staff (main screen):** a map of the tables, coloured by what each needs: free, new order, cooking, eating, wants the bill. A waiter can also take the order here.
- **Kitchen:** accepted orders, oldest first, in large letters, with one button for "ready".
- **Menu and sales (owner):** items, prices, groups, "sold out today", the number of tables with a QR code for each, and the day's total.

## Rules
- A scanned order reaches the kitchen only after staff accept it. This stops prank orders. A waiter's own order goes straight through.
- The customer can change or cancel until staff accept. After that, staff can change or cancel an item until the kitchen marks it ready.
- Items can be added at any time before the bill. They join the same table's bill and appear in the kitchen as a new ticket.
- A price change affects new orders only.
- GST is a setting: 5%, split into CGST and SGST, or not charged. The owner's CA decides which applies.
- Service charge is off. Staff may add it only after confirming that the customer agreed, and it can be removed.
- The total is rounded to the nearest rupee, and the rounding is shown.
- Staff mark the bill as paid by cash or UPI. The app can't check the bank. Then the table becomes free and its old link shows only the paid bill.

## Privacy and limits
- No customer name or phone number is asked for.
- Each visitor to the demo gets their own cafe. The menu and orders are kept online for about 24 hours, then the links close.
- The database limits the number of tables, items and orders, so a link can't be used to fill it.
- The UPI ID is fake.
- The cafe's own screens (tables, kitchen, menu, sales) share one device. Only the customers' phones are separate. A kitchen screen on its own device would need staff sign-in.
- Orders arrive while the cafe's page is open.

## Look
Chilli red on white. The table map is its one useful drawing. Same top bar and bottom menu as the other apps.

## Left out for now
AI, home delivery, stock, recipes, table booking, printers, discounts, split bills, staff logins and automatic payment checks.

## Checks before it is called done
- Tests for totals, GST, rounding, adding and cancelling items, and clearing a table.
- A full order between two separate browsers: scan, order, accept, cook, bill, pay.
- A check that one table can't see or change another table's order, and that one cafe can't see another.
- Screens from a 320 px phone to a TV.

## On the website
- Its own app page, icon, pictures and demo.
- Jobs: "Get paid" and "Answer customers". The count becomes 12.
- The wording about housing societies waits for LobbyHello.
