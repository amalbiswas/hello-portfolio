# Order Desk Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A portfolio website with one working demo, Order Desk, for manufacturers and wholesalers.

**Architecture:** One Next.js app. Pure rules live in `logic.ts`; one client component renders the board, order and buyer views; state is saved in the browser. The registry drives the home page and demo routes.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind, Node's built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-31-order-desk-design.md`

## Global Constraints

- No server, database, login, upload, price or sales offer.
- No imports between demos; demos import only from `src/shared/` or their own folder.
- Works at 360px with no sideways scrolling; keyboard usable.
- Dates show as DD/MM/YYYY; "today" is the date in Asia/Kolkata.
- No commits or publishing without the user's request.

## Review Focus

- Damaged or old saved data: falls back to samples.
- Order due today: not late.
- Switching business type: keeps each type's orders separate.
- Buyer link for an unknown order: clear message, no crash.
- Buyer view: never includes the dispatch reason.

---

### Task 1: Website shell

**Files:** scaffold at the root; `src/demos/registry.ts`, `src/shared/whatsapp.ts`, `src/app/{layout,page,manifest}.tsx|ts`, `src/app/demos/[slug]/page.tsx`, `.gitignore`, `README.md`; delete `Link To Demo Apps`.

**Produces:** `demos: Demo[]`, `whatsappLink(text: string, phone?: string): string`

- [ ] Scaffold, then add the registry, home page, demo route and standalone mode.
- [ ] `npm run build` passes.

### Task 2: Order rules

**Files:** `src/demos/order-desk/{config,logic,sampleData}.ts`; test `src/demos/order-desk/logic.test.ts`

**Produces:** `isLate(order, today)`, `missingPapers(order)`, `moveTo(order, stage, reason?)`, `buyerView(order)`, `parseSaved(raw)`, `formatDate(iso)`, `todayInIndia(now?)`

- [ ] Write failing tests for each Review Focus line, the dispatch check, stage order and date format.
- [ ] Implement until `npm test` passes.

### Task 3: Order Desk screens

**Files:** `src/demos/order-desk/App.tsx`

- [ ] Board, filters, add order, order page, paper checklist, dispatch warning, WhatsApp update, copy link, buyer page, reset.
- [ ] `npm run build`, `npm run lint` and `npm test` pass.
- [ ] Try both business types, the dispatch check and the buyer link in a browser at 360px and desktop width.
- [ ] Run once with `NEXT_PUBLIC_STANDALONE_DEMO=order-desk` and confirm no hub header, footer or links.
