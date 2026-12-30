MSME Automation Hub — UI/UX Design Specification (DESIGN_SYSTEM.md)
This document serves as the authoritative UI/UX engineering and design specification for Claude Code. Every component, layout, interaction pattern, and visual token defined below must be strictly enforced when building or modifying the agency portfolio and vertical demo applications.
1. Core UI/UX Philosophy for Indian MSMEs
Design for Real Users, Not Silicon Valley
	•	Target End-Users: Busy Indian business owners, shop-floor estimators, junior CA articleship clerks, and clinic front-desk receptionists.
	•	Device & Environment Constraints: Primary usage occurs on mid-range Android smartphones (360px–412px viewports) under bright shop-floor or clinic lighting, and entry-level 1366×768 Windows laptops.
	•	Ergonomic Priority: Layouts must prioritize high readability, scannable visual hierarchy, and single-handed thumb reachability on mobile viewports.
"WhatsApp-Level Clarity"
	•	Zero Clutter: Eliminate multi-level nested sidebars, complex dashboard widgets, and enterprise ERP jargon.
	•	Touch Targets: Every interactive control (buttons, pills, toggles, table row actions) must maintain a minimum 44×44px hit area.
	•	Contrast & Typography: Enforce strict WCAG AA contrast ratios (>= 4.5:1 for body text). All currency values, quantities, invoice numbers, and metrics must use font-variant-numeric: tabular-nums so columns align vertically and numbers do not jitter during live updates.
	•	Unmistakable CTAs: Every screen must feature one unmistakable primary action, styled with high-contrast fills and clear action-oriented labels.
Design Each Demo on Its Own Merit
	•	Never reuse a generic admin dashboard template across vertical demos.
	•	Each demo must adopt the authentic mental model, color psychology, information density, and operational workflow of its specific industry so that when ported standalone to a paying client, it feels like a bespoke vertical SaaS product.
Shared UX Guardrails Across All Demos
	•	1-Tap Sample Data Hydration: Render a prominent "Load Sample Data" banner or pill in the top utility bar whenever state is empty or in demo mode, allowing prospects to populate realistic Indian MSME records in a single tap.
	•	Instant Optimistic Feedback: Apply immediate optimistic UI state updates accompanied by non-blocking toast notifications (e.g., "Quote copied to clipboard", "WhatsApp message ready", "Patient marked as Arrived").
	•	Zero Horizontal Scroll on Mobile: Never allow horizontal page overflow. Data tables must automatically transform into clean, structured stacked cards below the md (768px) breakpoint.
	•	Native Indian Localization:
	•	Currency: Format all rupee amounts using en-IN numbering (₹1,25,000, ₹47,200).
	•	Dates: Display dates strictly in DD/MM/YYYY format (e.g., 31/12/2026).
	•	Taxation: Default GST calculations to 18% (9% CGST + 9% SGST for intra-state, 18% IGST for inter-state).
	•	WhatsApp Triggers: Style primary WhatsApp share buttons in recognizable WhatsApp Green (#25D366 or #16A34A) paired with a crisp message/WhatsApp icon.


2. Main Website Design — MSME Automation Hub (Agency Portfolio)
Visual Identity & Palette
	•	Hero & Dark Accents: Deep Midnight Navy (#0F172A) enhanced with subtle radial slate/indigo glow and crisp white (#FFFFFF) typography.
	•	Page Canvas & Surfaces: Cool Off-White (#F8FAFC) page background with Pure White (#FFFFFF) elevated cards and hairline slate borders (#E2E8F0).
	•	Primary Action Accent: Vibrant Saffron Orange (#F97316, hover #EA580C) reserved for primary agency conversion CTAs.
	•	Automation / WhatsApp Accent: Emerald Green (#10B981) for live system status indicators, active badges, and WhatsApp triggers.
	•	Typography: Plus Jakarta Sans or Inter for crisp geometric headings and UI labels; tabular-nums enforced on all metric counters and pricing figures.
Page Layout & Section Flow
	•	Sticky Minimal Header:
	•	Left: Crisp agency brand mark and wordmark (MSME Automation Hub).
	•	Center/Right Navigation: Two clean anchor links ("Live Demos", "How It Works").
	•	Far Right: High-contrast Saffron Orange CTA button ("Book Free Audit").
	•	Conversion Hero (Above the Fold):
	•	Eyebrow Badge: Subtle pill badge reading "Built for Indian MSMEs".
	•	Headline: Bold, high-impact display typography: "Stop Losing Leads to Slow Replies."
	•	Value Proposition: Single-sentence clarity: "Test live, ready-to-deploy AI & WhatsApp automation apps built for manufacturing, CA firms, clinics, and local businesses."
	•	Dual CTAs: Primary button "Explore Live Demos" (#F97316) + Secondary button "Chat on WhatsApp" (#10B981 / dark outline).
	•	Visual Stat Strip: Clean horizontal metric bar directly beneath the CTAs displaying three proof points: "2-Min Quotations" | "Zero App Fatigue" | "10-Min White-Label Setup". |---|(The Centerpiece):**
	•	Sector Filter Pills: Horizontal scrollable pill bar (All, Manufacturing, CA & Finance, Clinics & Salons, Coming Soon).
	•	Responsive Grid: 1 column on mobile (<768px), 2 columns on tablet (md), and 3 columns on desktop (lg+).
	•	Demo Card Anatomy:
	•	Mini visual preview header tinted with that specific demo's unique industry accent color and UI wireframe preview.
	•	Sector Badge (e.g., Manufacturing & CNC).
	•	Bold Demo Title.
	•	1-line "Pain Solved" summary (e.g., "Turn raw enquiries into GST PDF quotes in 90 seconds").
	•	2–3 concise capability chips (e.g., "GST PDF", "WhatsApp Share", "HSN Auto-Fill").
	•	Full-width bottom CTA button: "Launch Live Demo →".
	•	"How Client Porting Works" 3-Step Strip:
	•	Clean horizontal step cards illustrating the deployment lifecycle:
	•	Step 1: Test the Demo — Interact with live workflows using sample or real business data.
	•	Step 2: We White-Label with Your Logo, GSTIN & WhatsApp — Custom domain, brand colors, and business rules configured.
	•	Step 3: Go Live on Web & Mobile in 48 Hours — Ready for your team with zero app-store friction.
	•	Sticky Mobile Bottom Bar / Footer CTA:
	•	Persistent mobile bottom action bar (<768px) featuring a direct "Chat on WhatsApp for Free Audit" trigger so mobile visitors never hunt for contact details.
Standalone Mode Rule
	•	When the environment variable NEXT_PUBLIC_STANDALONE_DEMO is set (e.g., quote-engine, ca-doc-bot, clinic-desk), NONE of the agency portfolio chrome (navbar, hero, demo grid, footer, or mobile agency bar) may render. The application must boot directly into the target demo's full-screen layout.


3. Demo #1 UI/UX Spec — quote-engine (Manufacturing, CNC & Fabrication)
User Persona & Mental Model
	•	Persona: Shop-floor estimator or factory owner replying rapidly to an IndiaMART or WhatsApp enquiry.
	•	Mental Model: Split-Screen Live Workbench (modeled after an instant engineering blueprint and receipt builder).
Unique Visual Identity
	•	Palette: Industrial Slate (#1E293B) header and structural accents, Precision Cobalt Blue (#2563EB) primary interactive controls, Safety Amber (#D97706) highlights and badges, Cool Workshop Gray (#F1F5F9) canvas, Pure White (#FFFFFF) A4 quotation sheet preview.
	•	Aesthetic Feel: Crisp, engineered, high-speed, zero decorative fluff.
Layout & Interaction Architecture
	•	Desktop (lg+): 50/50 split-screen workbench.
	•	Left Pane (Scrollable): Fast, keyboard-friendly structured input form.
	•	Right Pane (Sticky): Live A4 Branded Quotation Paper Preview (aspect-[1/1.414]) with subtle elevation shadow that updates in real time on every keystroke.
	•	Mobile (<lg): Clean 2-tab segmented control pinned directly below the top header: [ 1. Build Quote ] | [ 2. Live Preview ].
	•	Left Pane Input Flow:
	•	Compact Customer Strip: Client Name, Company Name, WhatsApp Number (+91), and optional GSTIN field.
	•	Line Items Builder: Clean repeatable rows containing Item Description, HSN Code, Qty, Unit (Nos, Kg, Sq.ft, Job), Rate (₹), and auto-calculated Amount (₹) in tabular-nums. Include a "+ Quick Add Preset Part" horizontal pill strip (e.g., "SS 304 Flange", "Laser Cutting Job", "MS Mounting Bracket") for 1-tap demoing.
	•	Tax & Terms Toggle: Segmented toggle switching between Intra-State (9% CGST + 9% SGST) and Inter-State (18% IGST), paired with compact inputs for Quote Validity (Days) and Delivery Timeline.
	•	Sticky Bottom Action Bar (Always Visible):
	•	Left: Live Grand Total displayed in large, bold tabular numerals (e.g., ₹47,200).
	•	Right: Two crisp action buttons: "Download PDF" (Secondary outline/slate) and "Send on WhatsApp" (Primary Emerald Green #16A34A).


4. Demo #2 UI/UX Spec — ca-doc-bot (CA Firms & Tax Consultants)
User Persona & Mental Model
	•	Persona: Chartered Accountant or articleship clerk chasing 50+ MSME clients ahead of the 11th/20th monthly GST filing deadlines—paired with the non-tech-savvy business owner uploading bills from their phone.
	•	Mental Model: Traffic-Light Compliance Command Center + Zero-Friction Client Upload Portal.
Unique Visual Identity
	•	Palette: Authoritative Deep Slate-Green (#065F46 / #047857) primary headers and brand accents, Crisp Ledger White (#FFFFFF) card surfaces, Cool Neutral Canvas (#F8FAFC).
	•	Semantic Traffic-Light Status Pills:
	•	Pending: Amber (#FEF3C7 background / #B45309 text)
	•	Overdue: Rose (#FFE4E6 background / #BE123C text)
	•	Received: Cobalt Blue (#DBEAFE background / #1D4ED8 text)
	•	Filed: Emerald (#D1FAE5 background / #047857 text)
	•	Aesthetic Feel: Calm, trustworthy, structured like a modern digital financial ledger.
Layout & Interaction Architecture
	•	Top Role Switcher Pill (Prominent in Header): [ CA Firm Dashboard ] ↔ [ Client Upload View ]. Allows prospects to experience both sides of the automation loop in a single click.
	•	View A — CA Firm Dashboard:
	•	Top Deadline Banner & 4 Clickable KPI Filter Cards: Displays countdown to next GST due date alongside four interactive summary cards: Total Clients, Pending Docs (Amber), Docs Received (Blue), and Filed (Emerald). Clicking any card filters the client compliance list immediately.
	•	Search & Filing Period Bar: Month selector dropdown (e.g., "Filing Period: Dec 2026") paired with instant search input (Search by Client Name or GSTIN).
	•	Client Compliance List: Responsive data table on desktop (md+) transforming into clean stacked cards on mobile (<md). Displays Client Name + GSTIN, Filing Type (GSTR-1, GSTR-3B, ITR), Missing Docs Count, Status Badge, and two direct inline actions:
	•	"WhatsApp Chase" button (opens pre-filled polite reminder naming the exact missing documents).
	•	1-click "Mark Filed" toggle button.
	•	View B — Client Upload Portal (Mobile-First Magic Link Simulation):
	•	Stripped-down, distraction-free centered card (max-w-md) branded with the CA Firm's name and seal.
	•	Personalized Greeting: "Hi Sharma Engineering, please upload your Dec 2026 GST bills."
	•	Large dashed upload dropzone (min-h-[160px]) labeled "Tap to Snap Photo or Choose PDF" with quick document category chips (Purchase Register, Sales Invoices, Bank Statement).
	•	Uploaded files render immediately as verified green check-rows showing filename, file size, and timestamp, updating the CA Firm Dashboard state in real time.


5. Demo #3 UI/UX Spec — clinic-desk (Clinics, Dental Practices & Salons)
User Persona & Mental Model
	•	Persona: Busy front-desk receptionist managing walk-ins, phone bookings, and no-shows while collecting consultation advances.
	•	Mental Model: Calm Daily Queue & Slot Board.
Unique Visual Identity
	•	Palette: Calming Clinical Sky (#0284C7) primary accents, Soft Sage (#059669) confirmed/paid states, Warm Off-White Canvas (#F8FAFC), Pure White (#FFFFFF) appointment cards, and Soft Coral (#F43F5E) reserved strictly for No-Show or Unpaid alerts.
	•	Aesthetic Feel: Friendly, hygienic, airy, engineered for fast one-handed operation.
Layout & Interaction Architecture
	•	Two-Mode Top Switcher: [ Receptionist Queue ] ↔ [ Patient Self-Booking ].
	•	View A — Receptionist Queue Board:
	•	Today's Summary Bar: Interactive date switcher ("Today, 31/12/2026"), Total Booked count, Waiting Now badge, and Advances Collected (₹) in tabular numerals.
	•	Chronological Slot Cards (No Cramped Calendar Grids): Vertical stream of spacious appointment cards. Each card displays:
	•	Time Slot Pill (e.g., "10:30 AM").
	•	Patient Name + Service Tag (e.g., "Root Canal Consult · ₹500").
	•	Payment Status Pill ("Advance Paid" in Emerald vs. "₹500 Due" in Amber).
	•	Single-Tap Status Stepper Button advancing status cleanly: Booked → Arrived → Completed.
	•	Quick Card Action Icons: "Send 24h Reminder" (WhatsApp trigger) and "Collect UPI" (launches the UPI Advance Modal).
	•	UPI Advance Modal: Clean modal displaying a scannable UPI QR code, exact ₹ amount, copyable UPI ID, and a 1-click "Share UPI Link on WhatsApp" button.
	•	View B — Patient Self-Booking (Mobile-First 3-Step Flow):
	•	Step 1 — Select Service: Visual tap cards displaying service name, duration (30 mins), and consultation fee (₹500).
	•	Step 2 — Pick Date & Available Time Slot: Horizontal date strip paired with a clean 3-column tap grid of available Morning, Afternoon, and Evening slots.
	•	Step 3 — Confirm & Pay Advance: Minimal Name + WhatsApp Number form leading to an instant Booking Confirmation screen with an optional "Pay ₹500 Advance via UPI" CTA.


6. UX Blueprints for Phase 4 Expansion Demos (Reference Patterns)
Claude Code must apply the following distinct mental models, color palettes, and signature interactions when implementing Phase 4 vertical demos:

Demo Slug
Target Vertical
Mental Model & Layout
Brand Palette
Signature Interaction
realty-crm
Real Estate Brokers & Builders
Pipeline Kanban & Site-Visit Card Board
Deep Indigo (#4338CA) & Warm Gold (#CA8A04)
Budget/BHK filter tags + 1-tap WhatsApp brochure & Google Maps location pin share
coaching-fees
Coaching Institutes & Academies
Batch Roster & Fee-Due Matrix
Academic Royal Blue (#1D4ED8) & Emerald (#059669)
Overdue installment red/amber row highlights + bulk WhatsApp UPI fee reminder triggers
d2c-cod-guard
Indian D2C & E-Commerce Brands
Real-Time Order Verification Feed
High-Energy Violet (#7C3AED) & Mint (#10B981)
"Unconfirmed COD" vs. "Confirmed" split view + 1-tap WhatsApp address & COD confirmation link
fleet-pod
Transporters & Fleet Operators
Driver Mobile Capture + Dispatch Feed
Logistics Dark Charcoal (#18181B) & High-Vis Orange (#EA580C)
Giant thumb-friendly camera button for LR/POD photo upload + instant "Delivered & Ready to Bill" alert
solar-boq
Rooftop Solar EPC Installers
Step-by-Step Roof/kW Calculator + Milestone Tracker
Solar Forest Green (#15803D) & Sunburst Yellow (#EAB308)
Interactive kW capacity slider -> instant PM Surya Ghar subsidy/ROI breakdown + milestone payment schedule


7. Technical UI/UX Implementation Rules for Claude Code
Tailwind & Component Standards
	•	Consistent Geometry: Use rounded-xl (12px) for cards, modals, and containers; use rounded-lg (8px) for form inputs, select menus, and action buttons; use rounded-full for status badges and filter pills.
	•	Subtle Elevation: Combine shadow-sm with a crisp 1px border (border-slate-200) rather than heavy drop shadows so interfaces remain legible on low-contrast TN laptop panels.
	•	Standardized Empty States: Every list, table, or board must implement a clean empty state featuring a centered muted icon (40×40px), a clear 1-line explanation, and a primary action button (including "Load Sample Data").
Accessibility & Keyboard Ergonomics
	•	Focus States: All interactive elements (button, a, input, select) must display high-contrast focus-visible:ring-2 focus-visible:ring-offset-2 outlines.
	•	Keyboard Shortcuts: All forms must support Enter to submit; all modals and drawers must close cleanly on Escape key press and backdrop click.
	•	Semantic HTML: Use native <button>, <nav>, <main>, and <header> elements with descriptive aria-label attributes on icon-only buttons.
White-Label Brand Config Injection (config.ts)
	•	Every demo application must read its primary accent color, secondary accent color, logo mark, company name, GSTIN, and WhatsApp support number from a centralized config.ts file.
	•	Inject brand colors via CSS custom properties (--brand-primary, --brand-accent) mapped to Tailwind utility classes so white-labeling a demo for a paying client requires editing a single configuration file in under 30 seconds without modifying any component JSX.

