# ProofHonk: design

Approved on 31 December 2026. Planned as "Fleet POD", and renamed because a UK company called FleetPod does the same job. The folder and web address keep `fleet-pod`.

**Why:** transporters bill late because signed delivery slips come back days later. The demo shows the slip reaching the office from the driver's phone within seconds.

**Office:** adds a trip and its freight, sends the driver a link, and sees freight split into Ready to bill, Needs a call and Waiting for proof. It can send the bill message on WhatsApp and print the proof.

**Driver:** opens the link without an app or login, photographs the signed slip, says how the goods arrived, enters the receiver's name and takes an optional signature.

**Rules**
- Only a complete, undamaged delivery is ready to bill. Anything else waits until the office marks it settled.
- The first proof for a trip counts.
- An unsent proof stays on the driver's phone until it gets through.
- The driver never sees the freight.

**Approaches**
- A (chosen): the photo and signature go through the free database, behind a random link, for 24 hours. At most 300 trips a day.
- B: share only the status and signature. Stores less, but the office can't see the slip.
- C: both sides on one device. Simplest, but doesn't show the benefit.

**Left out:** AI, live tracking, driver logins, GST invoices, automatic WhatsApp messages.
