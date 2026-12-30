# Order Desk: design for the first MSME Automation Hub app

Status: approved on 31/12/2026 as a demo-only portfolio; pricing, pilots and selling are out of scope for now
Date: 31/12/2026

## Why we are building this

The hub is a portfolio website of small, working demo apps. Local MSMEs try a demo, get interested and contact us to learn more. The first audience is manufacturers and wholesalers. Other demos follow one at a time, each with its own short design.

Order Desk addresses two daily problems:

1. Buyers keep asking, "Where is my order?", and someone has to call the floor to find out.
2. Goods leave with papers missing, which leads to calls, delays and disputes.

**Promise to the customer:** "Know where every order stands. Send every dispatch with its papers complete."

These problems are assumptions until real owners confirm them. The demo exists to start those conversations.

## What the market looks like

| Product | What its website says it offers |
|---|---|
| Zoho Invoice | Free GST invoices and quotes for Indian businesses |
| ShapedOps | Order stages, documents and a buyer tracking link |
| ProMaTo | Order stages, delay alerts, dues and WhatsApp updates |
| House of MSME | Made-to-order suite with a customer link, at ₹4,990 per office user per year |
| ShilpLabs | Set-up apps for manufacturers, from ₹25,000 |

Order tracking is not a new idea, and we should not claim it is. Our angle is narrower: the dispatch paperwork, set up in person for local firms, by someone with 21 years in documentation. If owners say an existing product already does this well for them, we change the app before building further.

## Goals

- An owner understands the demo within 30 seconds and can use it on a phone without an account.
- The demo works for both a manufacturer and a wholesaler.
- The code follows the Master Guide's structure, so later apps can reuse it.
- Success: a visitor can try the demo, understand it and know how to contact us.

## Not in this version

- Quotations, invoices, GST calculation, payments, stock or production planning
- Logins, a database or real file uploads
- Automatic WhatsApp sending
- AI features
- Android or iOS store apps
- Any second demo app (the next ones come after this is working)
- Prices, packages, pilots or sales offers

## What would make it a failure

- It collects or exposes a real business's data.
- It promises automation that it does not do.
- It feels like an ERP that needs training.

## Approaches considered

| Approach | For | Against |
|---|---|---|
| A. Quotation app, as in the guide | Simple and familiar | Free and very cheap products already do it |
| B. Order tracker only | Clear daily problem | Several direct competitors, little to set us apart |
| **C. Order tracker with a dispatch paper check** | Same daily problem, plus a use for our documentation expertise; suits wholesalers too | Still a competitive market; demand is unproven |

**Proposed: C.** Approved on 31/12/2026.

## What people will see

### 1. Hub home page (`/`)

- Headline: "Simple apps that take daily chasing off your desk."
- One card for Order Desk, with a "Try the live demo" button.
- An "Ask us about this" button that opens WhatsApp.
- No sector filters until there are enough apps to filter.

### 2. Order board (`/demos/order-desk`)

    ORDER DESK                 [Manufacturer | Wholesaler]
    Late 2    Due this week 3    Papers missing 2

    ORD-1042   Sample Engineering Works
    SS 304 flanges, 200 pcs
    Quality check         Due 04/01/2027
    Papers 3 of 5         [Open]

- Cards on phones, with late orders first.
- Filters: All, Late, Papers missing.
- "Load sample data" resets the demo to its starting state.
- A user can add an order: buyer, item, quantity, due date and optional PO number.

### 3. Order page

- Current stage, with a button to move forward and an option to step back.
- A paper checklist. Each item is Needed, Ready or Not required.
- "Send update on WhatsApp" opens a pre-written message with the buyer link.
- "Copy buyer link" does the same without WhatsApp.

### 4. Buyer page

- Read-only: order number, item, stage, due date and which papers are ready.
- It never shows internal notes, other orders or the reason for a missing paper.

## Rules that matter

**Stages**

- Manufacturer: Confirmed, In production, Quality check, Packed, Dispatched, Delivered
- Wholesaler: Confirmed, Picking, Packed, Dispatched, Delivered

**Starting paper checklist**

- Manufacturer: buyer PO, test certificate, inspection report, tax invoice, delivery challan
- Wholesaler: buyer PO, tax invoice, delivery challan
- Both can also use: e-way bill and transporter's LR copy, set to "Not required" by default

This is a working checklist, not legal advice. Each business confirms which papers it needs.

**Dispatch check:** moving to Dispatched while any paper is Needed shows what is missing. The user can go back, or continue after typing a reason. The reason stays on the internal order page.

**Late:** the due date has passed in Indian time, and the order is not Dispatched or Delivered.

**Dates:** shown as DD/MM/YYYY. Sample due dates are set relative to today, so the demo never looks stale.

## Demo data and privacy

- All sample businesses are made up and labelled as samples.
- Changes stay in the visitor's browser. Nothing goes to a server.
- A short notice says: "Demo only. Please don't enter real customer details."
- Marking a paper Ready does not upload a file.
- WhatsApp messages open without a phone number, so the user picks the recipient.
- A buyer link opened on another device can only show the original sample order. An order added by the visitor shows "This demo order is only available on the device that created it."
- If browser storage is unavailable or damaged, the app falls back to the sample data.

## How it is built

- The existing `hello-portfolio` repository, with Next.js, TypeScript and Tailwind.
- The guide's structure: `src/shared/` for common helpers, `src/demos/order-desk/` for this app, and `src/demos/registry.ts` for the list of demos.
- `NEXT_PUBLIC_STANDALONE_DEMO=order-desk` shows only this app at `/`, without hub branding.
- Company name, colour, stages and papers come from the demo's configuration.
- Installable from a phone's browser through a web manifest.
- Only the WhatsApp helper is built now. The guide's PDF, UPI and Supabase helpers wait until an app needs them.
- Our WhatsApp number comes from an environment setting. If it is missing, the contact button is hidden.
- `.gitignore` covers `.DS_Store`, `.claude-flow/`, `.swarm/`, environment files and build output.
- The README explains the hub. It replaces the `Link To Demo Apps` file, whose link leads to a page that does not exist.

### Changes from the Master Guide

| Guide | This design | Reason |
|---|---|---|
| Quotation app first | Order Desk first | Quoting is already free elsewhere |
| Live Supabase in every demo | Browser-only demo | No visitor data to protect or lose |
| Tables without access rules | Logins and access rules before client data | Prevents one client seeing another's records |
| Client branding edited in shared code | Branding set per client | One client's change must not affect another |

## Checks before we call it done

- Automated tests for late orders, the dispatch check, stage order and damaged saved data
- A test that the buyer page leaves out internal reasons
- Production build passes
- Both modes tried in a browser at 360px wide, with no sideways scrolling
- Buttons and forms work by keyboard and have clear labels
- Standalone mode shows no hub header, footer or links

## Going live

The demo is reviewed on the Mac first. Publishing needs separate approval, and these must be settled beforehand:

- Vercel's free plan is for non-commercial use. A portfolio that promotes our services may count as commercial, so check this with Vercel before publishing.
- The Vercel app must be linked to the GitHub repository.
- The WhatsApp number to publish must be chosen.

## Later, if a customer wants it

Real use needs its own design, covering logins, a private database, access rules, private files and privacy duties. The demo must not be used with real customer data.

## Left to the builder

Visual style, component structure, test runner and exact wording, within the rules above.
