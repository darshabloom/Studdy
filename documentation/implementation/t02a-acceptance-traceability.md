# T02a.6.3c.5 — Replacement integrated calendar acceptance traceability

Status: **REPLACEMENT TRACEABILITY MATRIX (provisional, 4 December 2026)**. This is **not** a recovered verbatim original 24-point checklist and does **not** replace the historical 2/24 formal result by assumption.

## Provenance and counting

The earlier 1–2 December acceptance exchange was partially recovered: the two explicitly passed items were (1) Tutor desktop calendar opens and (2) Monday–Sunday dates align. Other topics were desktop layout/overlap, mobile seven-day geometry, week navigation, availability/exceptions/holds/family privacy, Parent bookings/navigation, authorised records, empty states, rapid navigation, loading/error and sign-in redirect. The exact remaining 22 original question texts were not recovered from GitHub/SC-149; the entries below are **engineering-derived replacement criteria**, not quotations. SC-149 and current-direction.md are the authoritative requirements. User approval is needed only if this matrix materially changes product acceptance scope.

**Evidence ledger (no arithmetic merging):** original formal desktop 2/24; subsequent owner-readiness batches B1 4/4, B2 6/6, B3 5/5 (15 checks executed, some overlap); performance diagnostic P 4/4 (server processing 8345 ms -> 303.7 ms, three Sydney requests). Batch evidence can support a replacement criterion without converting the historic formal pass count. Manual evidence is owner-reported; automated evidence requires exact test/run attribution. Passing an empty-state projection does not establish positive populated-state consistency.

## 24 replacement criteria (one formal criterion per row)

| ID | Replacement criterion / source topic | Current evidence and classification | Remaining acceptance |
| --- | --- | --- | --- |
| R01 | Tutor can open authenticated desktop calendar | Original formal pass #1, B1; owner observed | Covered for tested account; retain as original pass |
| R02 | Desktop Monday–Sunday dates align | Original formal pass #2, B1; owner observed | Covered for tested week; retain as original pass |
| R03 | Desktop confirmed lessons display distinctly from availability | B1 historical three lessons Thu–Sat | Covered for historical fixture only |
| R04 | Desktop overlapping availability cards remain readable | B2 observed overlapping one-hour opening clutter | Visual refinement and owner retest pending |
| R05 | Mobile displays all seven days simultaneously | Earlier T01 acceptance recorded; T02a fresh observation absent | Fresh responsive confirmation |
| R06 | Mobile day headings/dates align | No T02a manual evidence | Manual test |
| R07 | Mobile lesson and availability geometry remains usable | No T02a manual evidence | Manual test |
| R08 | Previous/current/next week navigation and boundary dates | B1 previous/current week passed | Next-week/year boundary still unverified |
| R09 | Existing weekly availability projected consistently | B2 Saturday opening and B3 Home/Calendar | Covered for 5 Dec fixture; test modification separately in T02b |
| R10 | Add/remove exceptions correctly restrict slots | B2 two exceptions and unavailable interval | Covered for tested read-only fixture; editing belongs T02c |
| R11 | Active request hold and protected gap exclude openings | B2 replacement standalone hold passed | Standalone projection covered; linked request lifecycle pending |
| R12 | Expired hold stops obscuring calendar openings | B2 old expiry disappearance / recovered availability | Standalone read covered; transactional DB release pending separate proof |
| R13 | Family-facing available slots respect confirmed bookings/holds/gaps | SC-149 requirement; no owner family-slot check | Local DB integration and authenticated family UI check |
| R14 | Family-facing projection hides tutor-private exception notes and sensitive details | SC-149/privacy requirement | Negative scope/privacy test |
| R15 | Parent can navigate booking/request screens consistently | Intermittent Parent navigation defect retained | Reproduce, fix, retest |
| R16 | Parent request/reservation/booking status and tutor calendar agree | No linked hosted fixture | Isolated synthetic lifecycle and safe later hosted observation |
| R17 | Upcoming confirmed lesson appears in Tutor Home and Calendar consistently | B3 empty Home, historical calendar only | Positive fictional upcoming confirmed lesson pending |
| R18 | Other tutor cannot see primary tutor lessons, holds or availability | B3 3 owner-reported cross-tutor checks | UI read passed for fixtures; server-side isolation tests must be attributed |
| R19 | Own empty Tutor Home/Calendar state remains truthful | B3 primary/secondary empty upcoming Home | Covered in tested empty states |
| R20 | Rapid week navigation remains correct, with acceptable loading | P diagnostic and B1 navigation; limited scope | Repeat after rapid transitions and errors |
| R21 | Loading, error and retry states work | No direct acceptance evidence | Targeted UI test |
| R22 | Authentication redirects and protected preview access work | Historical Google and incognito SSO checks | Current exact-deployment auth/anonymous and route verification |
| R23 | Concurrent/conflicting requests cannot double-book; snapshots and Option A deadlines respected | Previously integrated SC-149 automated suites; exact individual suite results must be linked | Trace each isolated integration case and retest if gaps |
| R24 | Payment lifecycle, expiry/retry, scheduler and provider safety preserve confirmed bookings and history | Synthetic integration code exists; scheduler deliberately deferred; provider signature/archival gates open | Scoped payment-state simulations, genuine provider checks at later eligible phase; do not claim complete |

## Priority slices

1. **T02a.6.3c.5a — evidence reconciliation (read-only):** inspect current integration specs and CI records, attribute exact tests to R11–R24, identify anything that only has source-level rather than executed test proof. Reconfirm current deployment head, access protection and alias before issuing interactive route.
2. **T02a.6.3c.5b — safe synthetic lifecycle:** use isolated local DB/integration-test fixtures, not hosted shared Supabase, for request -> acceptance -> family selection -> pending payment -> confirmed/terminal; verify Option A snapshot, full 60-minute window, two-hour cutoff, payment protection, gap, timezone/DST, idempotent expiry and races. Test service/API authorisation and family projection. Never fabricate signed provider events.
3. **T02a.6.3c.5c — positive hosted UI:** only after refreshed SSO/anonymous, effective database, fictional ownership/recipient, Auth-email, transactional-email, Stripe disabled/test, and conflicts proven. Prefer existing supported sandbox lifecycle; no direct fabrication of a confirmed payment. If blocked, keep hosted write deferred and report local synthetic evidence separately.
4. **T02a.6.3c.5d — owner compact acceptance:** desktop and mobile seven-day layout, populated Home/Calendar, Parent navigation, family availability privacy, rapid week changes and errors. Address approved name-first label and overlapping-card refinements in separately bounded visual work.

## Unchanged gates

Preserve existing records and exact synthetic fixture IDs, 8h acceptance hold maximum, two-hour cutoff, snapshot rule version/deadline, live request hold, full 60-minute payment window, 30-minute pre-lesson margin, inclusive 90-minute payment lead, minimum gap and concurrency protections. Scheduler deferred/disabled; genuine provider signature and archival unfinished; auth email and public exposure unresolved; diagnostic removal, branch cleanup, local pre-commit, role/security, production isolation and launch gates open. No main release, real students, live payment, database reset or speculative pooling/query rewrite. Do not use the shared hosted database as an integration-test target.
