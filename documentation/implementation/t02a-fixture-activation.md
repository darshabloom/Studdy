# T02a fictional fixture activation checklist

Status: prepared scenario specification; hosted activation prohibited until safety evidence is complete.

Use the existing local synthetic integration fixture builder in
`packages/database/src/integration/lesson-requests.integration.test.ts` for
request lifecycle, payment states and concurrency. Never run that suite against
the shared hosted database: it creates records and changes rule settings.

## Hosted fixture plan

Use only explicitly verified fictional tutor/family/student identities.
Resolve dates in Pacific/Auckland, choose distinct future bookable slots,
and retain the current minimum-gap snapshots. Use new correlation references
prefixed T02A-FIXTURE. Record exact created references privately for archival.
Do not copy or reschedule historical bookings, alter runtime rules, forge
provider events, create payment intents or run an expiry sweep.

| Scenario         | Preparation                                                           | Expected observation                                         |
| ---------------- | --------------------------------------------------------------------- | ------------------------------------------------------------ |
| Confirmed lesson | New fictional booking through supported sandbox lifecycle             | Tutor calendar and home show same lesson                     |
| Live hold        | Family request and tutor acceptance through domain service            | Hold visible; slot excluded from family availability         |
| Expired hold     | Separate fictional request with naturally elapsed acceptance deadline | Slot becomes eligible; original reservation history retained |
| Exception        | Bounded fictional availability block on distinct slot                 | Slot no longer offered                                       |
| Second tutor     | Separate verified fictional role and service                          | No first-tutor records visible                               |
| Payment states   | Local integration suite until sandbox verified                        | Processing/succeeded protected, terminal states reconcile    |

## Activation prerequisites

- Exact development deployment READY; preview SSO and anonymous challenge verified.
- Authenticated temporary runtime diagnostic confirms expected database target,
  connectivity, site origin and Stripe disabled or test-only keys.
- Confirm transactional email disabled and Auth email recipients controlled.
- Independently confirm fixture identity ownership and inspect conflicts.
- Keep scheduler disabled. Preserve Option A and all provider signature,
  archival, security, branch cleanup and public-launch gates.
- Remove the temporary diagnostic before release; no production merge.
- Verify fixture read-back and record expected calendar dates before owner testing.

No hosted writes have been performed. This checklist is not an executable
seed script and does not assert that hosted fixtures exist.
