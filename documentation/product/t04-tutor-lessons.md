# T04.1 — Tutor Lessons requirements and secure read-only architecture

Status: engineering baseline/proposal, 16 December 2026 NZDT. Tracking [SC-349](https://app.shortcut.com/studdy/story/349). Medium scope; separate read-only foundation from consequential mutations. Target development only. No new product approval inferred.

## Authority and evidence

- AGENTS.md, current-direction.md, development-workflow.md and recovery-checkpoint.md govern. SC-60 approves Tutor navigation including Lessons; apps/web/src/app/tutor/layout.tsx currently marks Lessons and Students comingSoon. SC-149 and the approved T02 deadline rules govern booking lifecycle; do not alter them.
- SC-315 and documentation/product/t03-tutor-students.md define provisional booking-backed tutor visibility and minimal secure projections. T03.1a-d integrated; live access remains disabled. SC-343 Parent save correction is independent and open.
- packages/database/src/repositories/tutor-schedule.ts reads confirmed non-archived bookings with preferred student name, subject, scheduled times, timezone and lesson format; caller supplies authenticated active tutor profile. Its upcoming limit and weekly window are not sufficient for a full lesson list. Reuse its established display vocabulary and scheduling semantics, not a browser-supplied tutor identifier.
- packages/database/src/repositories/tutor-students.ts provides a model for session-verified actor, current unscoped tutor role, active identity/profile, visibility and booking ownership in the same query. Inspect actual schema and status constraints before coding; no new grants assumed.
- apps/web/src/app/parent/students/[reference]/page.tsx explicitly defers summaries, homework, progress and resources. These are future integration points rather than approved learning-record specifications. Existing bookings remain the source for scheduled lessons. Historical Tutoryn/DarshaTutor designs and requirements not fully recovered in this audit; verify before extending scope. No exact Lessons Figma design approved in retrieved evidence.

## Proposed first increment: read-only lesson list and details

L01: Display only the signed-in eligible tutor's qualifying non-archived bookings, with preferred student name, subject, reference, scheduled start/end, snapshotted IANA timezone, format and actual booking status. Confirmed and completed are initial candidate states; define cancellation history separately before expanding. Distinguish upcoming/elapsed from status; an elapsed confirmed booking is not evidence of attendance or completion.

L02: Server-side resolve authenticated Studdy actor and current eligible tutor; enforce ownership and active student/booking predicates in every list/detail query. Never accept a caller-selected tutor ID. Unknown and unrelated references return indistinguishable absence. Fail closed for missing, revoked, expired, disabled or suspended identity/role/profile. Use server-only minimal DTOs; exclude guardian contacts, family identifiers, school, DOB, private notes, payment details and other tutors' records. No new contact, join link, messaging or provider actions.

L03: Deterministic bounded pagination and sorting with stable reference tie-breaker. Explicit timezone and date boundaries; retain scheduled snapshot and no implicit completion. Avoid N+1 reads. Keep existing Home, Calendar, Requests and Students projections unchanged unless a separately verified reuse is justified.

L04: Synthetic local presentation first; populated, empty, loading, error and detail states, keyboard navigation and responsive desktop/mobile layouts consistent with approved light workspace styling. Lessons and Students live routes/navigation remain disabled. No hosted data writes, live payments, provider calls or schema changes authorised by this baseline.

L05: Test own versus other tutor and unknown references; unauthenticated, parent, student, revoked/inactive/suspended tutor; archived records; status/date boundaries and timezone; pagination and data minimisation. Run isolated local database/RLS integration, production-build desktop/mobile Playwright, semantic locators, screenshot inspection, mandatory CI and exact-head hosted fixture HTTP 404. Preserve all historical regression evidence. Subjective workspace review deferred until consolidated owner review.

## Later slices and decision gates

- T04.2: scoped read-only repository and presentation, split further as needed; live access requires product and security review.
- T04.3: attendance, completion, cancellation/no-show and disputes. Decide who may record/correct, timing windows, evidence, disputes, audit and effect on booking status. No automatic completion based on clock time.
- T04.4: lesson summaries and learning records. Decide required fields, draft/publish workflow, parent versus independent student visibility, guardian consent, safeguarding/private notes, correction and retention. Homework/resources/progress may be separate slices. Do not create sensitive records or enable communications without explicit controls.
- T04.5: consolidated automated acceptance and visual review preparation. Payment/earnings eligibility, refund and payout rules remain separate explicit product decisions; never change financial state as a side effect of provisional lesson completion.

## Open questions and safeguards

The initial read-only scope is an engineering proposal under existing navigation approval. Before live activation or write features, reconcile cancellation history, completion semantics, delivery modes/join access, record audiences and safeguarding, historical requirements and approved designs. Preserve T03 enquiry/relationship/contact decisions, SC-343 regression, all T02 hosted lifecycle, identity/recipient, genuine signed provider execution/archival, deferred scheduler, role access, consolidated visual acceptance, diagnostics removal, branch cleanup, local preflight, separate production and launch gates. No main release.

Next: retrieve schema/status constraints and relevant historical requirements, then implement bounded read-only ownership tests on a fresh branch after current development reconciliation. No unperformed tests are recorded as passed.

## Recovered approved lifecycle and schema evidence — 16 December 2026

`docs/decisions/multi-tutor-state-machine.md` (approved 7 August 2026, amended 9 October) resolves incompatible historical booking vocabularies. The four approved statuses are pending_payment, confirmed, cancelled and completed. One-off bookings are created at confirmation; pending_payment is reserved for future flows. Cancellation/completion use guarded command transitions, not an implicit elapsed-time status or a new trigger. Preserve SC-149 deadlines and tutor-request privacy.

`packages/database/src/schema/bookings/bookings.ts` confirms unique booking reference, selected request, reservation and non-null payment uniqueness; positive duration, end after start, online/in_person formats, status-specific timestamps, schedule and monetary snapshots, tutor/start and student/start indexes. Its documented planning pack section 9.3 distinguishes Booking (what was agreed) from Lesson (what happened). Attendance, notes and outcomes belong to a separate future Lesson record; payment state remains authoritative in payments. Do not duplicate these states or create a new lesson table in T04.2. Initial confirmed/completed read-only filter remains a conservative proposal, not approval to hide cancelled history permanently. Reuse the existing eligible tutor actor predicates in tutor-students.ts and retain archived/inactive exclusion. Further historical learning-record and visual requirements remain outstanding before mutations/live activation.
