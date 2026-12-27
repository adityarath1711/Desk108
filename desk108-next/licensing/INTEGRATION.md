# Desk 108 offline licensing — implementation prototype

The original product remains offline for workbook operations. The account purchase and occasional entitlement refresh need a connection to MailMind AI's **own** website; no external AI API is used. The 7-day maximum offline grant is an engineering proposal, not a finalized commercial policy. The tested JS files implement ECDSA P-256 signed tokens with an installation ID. No live payments, production key, API route, or entitlement UI is included.

## Proposed first-party flow

1. The customer signs into MailMind AI and buys the dedicated Desk 108 subscription (separate provider product/SKU and price mapping). A checkout success redirect alone cannot grant access.
2. Backend checks payment provider's authenticated, current subscription/invoice/payment records and expected product, account, amounts, currency and paid-through time. Webhooks require provider signature verification, idempotency and reconciliation. Existing MailMind free/email plans and `manual_test_` records are NOT Desk 108 subscriptions. Do not use browser-supplied `paymentVerified`, `paidUntil` or plan names.
3. Desktop installs a random installation ID stored locally. Customer authorizes it using a short-lived, single-use pairing code on the authenticated site. Device limits and revocation must be server-side, rate limited and transactionally enforced. Display device names only with consent. No hardware fingerprint or private files are uploaded.
4. New endpoint `POST /api/desk108/entitlement` checks authenticated pairing, payment state, product, device quota and entitlement record. Pass only trusted server-side record to `issueOfflineLicense`. A dedicated private key stays in server key storage; never commit it to GitHub or deploy it inside the app.
5. App saves the signed token locally (OS-managed protected local storage), validates the embedded public key, issuer, product, installation ID, paid-through cap, signature and clock rollback before enabling paid actions. `verify.mjs` is an independently tested verifier prototype; a reviewed native implementation and key rotation/key ID protocol are required before production. Clock state must be protected and monotonic as practical. Offline client enforcement cannot guarantee resistance to someone who controls their device.
6. Refresh while online. If renewal is cancelled, allow already-paid access until paid-through. If refunded/revoked, stop issuing future tokens. An existing offline grant can remain valid for at most its signed expiry; instant offline revocation is impossible. Never delete or encrypt customer documents on expiry. Offer clear read/export access and a renewal message; do not block recovery or existing files.

## Production blockers
- Confirm subscription names, prices, countries/currency/tax treatment, payment provider's approved live Desk 108 product, device limits, grace period and cancellation policy; the 65%-less target remains a commercial objective, not an implemented price.
- Integrate in the existing Next.js/Firestore project without changing MailMind's existing billing. New collection(s), verified webhook, session and device authorization, audit records, endpoint and contract tests are needed. Existing `lib/billing/server.ts` covers MailMind plans; do not re-use its generic paid plan as Desk 108 entitlement.
- Generate production key through secure operational process, key rotation, network timeout, server abuse controls and privacy review. Tests generate keys in memory only.
- Wire desktop UI and OS secure state; validate Windows and cross-platform behavior. Store requires reviewers be able to exercise the advertised app and any gated feature; provide legitimate review access.
- This prototype does not yet charge customers, activate existing subscriptions, hide worksheets, or enforce a paid license in the MSIX candidate.

Run `node --test desk108-next/licensing/entitlement.test.mjs`. Four scenarios cover valid token, paid-through cap, rejection of unauthorized subscription records, tampering/expired/wrong-device/wrong-key/clock rollback.
