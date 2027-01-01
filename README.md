# MSME Automation Hub

Working demo apps for small manufacturers, wholesalers and local businesses, by Amal Biswas.

| Demo | Who it is for | What it does |
|---|---|---|
| DispatchShout | Manufacturers and wholesalers | Shows where each order stands and checks its papers before dispatch |
| QuotePounce | Workshops | Turns an enquiry into a GST quotation |
| FilingNudge | CA firms | Shows which clients still owe papers, reminds them, and reads photos of purchase bills for staff to check |
| ClinicFullHouse | Clinics and salons | Runs the day's queue, booking and advance payments |
| MemberEncore | Local gyms | Tracks fees and reminders, trainer profiles, slots and bookings |
| RepairNudge | Car garages | Records damage at check-in and gets repairs approved on the customer's phone |
| ProofHonk | Transporters | Collects the signed delivery slip from the driver's phone and shows which freight can be billed |
| VisitRooster | Home service workers | Plans visits for 16 trades, and lists repeat services, yearly plans and payments before they are forgotten |
| MyTuitionBatches | Coaching centres and tutors | Marks attendance, tests and fees, and shows which students may be about to leave |
| PropertyBingo | Small property brokers | Reads a customer's message with AI, ranks matching properties and shares a shortlist |
| DuesDiplomat | Small manufacturers and service firms | Lists late payments by urgency, reads a buyer's reply with AI and prepares the next message and a claim file |
| BistroBeep | Cafes and small restaurants | Takes orders by table code or waiter, queues them for the kitchen and makes the bill |
| LobbyHello | Housing associations and complexes | Books halls and courts without clashes, and keeps notices, flats and approvals in one place |

The demos use made-up data that stays in your browser. RepairNudge also saves each shared estimate (car, plate, damage and prices) in a Supabase database for 14 days, so the customer can open it on another phone. Its tables are in `src/demos/garage-desk/schema.sql`. ProofHonk saves each shared trip in the same database, with the driver's photo, the receiver's name and the signature, and deletes them within about 24 hours. The office's own browser keeps its copy. Its rules are in `src/demos/fleet-pod/schema.sql`. PropertyBingo saves each shared shortlist there too (the customer's name, the places and the answers, never the owner's details) and deletes it within about 24 hours. Its rules are in `src/demos/property-bingo/schema.sql`. BistroBeep saves the sample menu, orders and bills there only after you make table codes, asks for no name or phone number, and deletes them within about 24 hours. Its rules are in `src/demos/bistro-beep/schema.sql`. LobbyHello saves the sample calendar, notices and booking requests there only after you make the residents' link, with the name and flat each person types, and deletes them within about 24 hours. Its rules are in `src/demos/lobby-hello/schema.sql`. When you paste a message in QuotePounce, PropertyBingo or DuesDiplomat, the text goes to Cloudflare's AI to be read. So does a photo of a purchase bill in FilingNudge, which isn't stored on the server. The database counts how many messages and photos each visitor sends in a day (`src/demos/quote-engine/schema.sql`), under a scrambled code instead of their internet address. Please don't enter real customer details.

## Run it on your computer

1. Run `npm install`.
2. Run `npm run dev`.
3. Open http://localhost:3000.

Run `npm test` to check the rules behind each demo. Optional settings are listed in `.env.example`. The contact number is in `src/shared/whatsapp.ts`.

## Update the product pictures

The pictures in `public/shots` come from the demos themselves. After you change how a demo looks, keep `npm run dev` running and run `npm run screenshots` in a second terminal. It needs Google Chrome.

The nine homes in `public/homes` are not real places. They were made with AI (FLUX.2 klein 4B on Cloudflare), and PropertyBingo labels each one "Sample picture, made with AI".

## Add a demo

Create a folder in `src/demos/`, then add one entry to `src/demos/registry.ts`. A demo can use code from its own folder and `src/shared/` only. Its look goes in its own `theme.css`. Then give it an icon in `src/app/AppIcon.tsx`, add it to all three lists in `scripts/screenshots.mjs` (customer page, steps, main page picture) and take its pictures.
