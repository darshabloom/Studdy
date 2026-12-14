# T03.1 — Tutor Students: requirements reconciliation and architecture

Status: engineering proposal, 14 December 2026. Tracking: [SC-315](https://app.shortcut.com/studdy/story/315). Target: `development` only. Medium scope; implement in bounded sub-slices. This document makes no new owner-level product approval.

## Authority and implementation baseline

- AGENTS.md automated-first rules (14 December), current-direction.md, development-workflow.md, recovery-checkpoint.md and SC-60 govern. Tutor navigation already shows **Students** as coming soon at `apps/web/src/app/tutor/layout.tsx`. Do not activate it until the route is functional and tested.
- Current tutor Home and Calendar use `listUpcomingConfirmedBookingsForTutor` and `listConfirmedBookingsForTutorWeek` from `packages/database/src/repositories/tutor-schedule.ts`. Both scope bookings by tutor profile and join student preferred name and subject. A list/detail endpoint needs its own authorised projection rather than broadening these calendar calls.
- `bookings.bookings` has `studentProfileId`, `tutorProfileId`, status and scheduled timestamps; `students.student_profiles` contains family membership and potentially private student attributes. The existing `packages/database/src/repositories/students.ts` implements family/independent-student reads: never use its guardian membership as a tutor authorisation mechanism.
- SC-117 records earlier parent server-action role-check issues. Treat direct-route and server-call authorisation as explicit acceptance criteria.
- SC-111 canonical school directory belongs to Parent/Student input and is excluded from initial tutor Students views. Existing student school fields are private; don't project them by default.

## Proposed first-release visibility and definitions

A **booked student** is a distinct active, non-archived student profile associated with the signed-in tutor's own active tutor profile through at least one confirmed or completed, non-archived booking. This is a **proposal pending product review**: a historical confirmed booking continues to establish the tutor-student relationship unless archived or cancelled by a defined rule. An enquiry-only candidate remains in Requests, not Students. No additional long-lived relationship table is justified yet.

List: student's preferred name, subjects demonstrably taught by this tutor, count of this tutor's qualifying bookings and next scheduled confirmed lesson (if any). Detail: the same minimal identity plus this tutor's own booking history with date, time, subject and status. Retain the booking's IANA time zone and agreed schedule snapshot. Exclude names/identifiers of guardians, contact channels, school, date of birth, other tutors, student notes, family account, payment amounts and internal user identifiers. Do not imply attendance or completion just because a booking is confirmed.

## Data and access architecture

1. Server page resolves identity and active tutor workspace; obtains tutor profile from session-bound user ID. Deny unauthenticated, wrong-role, inactive or unapproved tutor state using existing workspace patterns.
2. Dedicated `tutor-students` repository accepts the session-verified Studdy user ID, resolves the eligible tutor profile in the same query, performs a join through `bookings` to `student_profiles` and `subjects`, scopes _all_ queries to that tutor and filters approved statuses plus archival/inactive states. Do not accept a caller-provided tutor ID in a browser query or action.
3. List query de-duplicates student IDs, sorts deterministically (preferred name, stable reference), applies bounded pagination and returns an allowlisted DTO. Avoid N+1 queries; filter and aggregate server-side. Detail uses a student reference **and** the authorised tutor-booking existence predicate in the same query. Unknown and other-tutor references must produce indistinguishable not-found results.
4. Enforce server-side ownership for every detail/history fetch and any future mutation independently of UI navigation. Validate RLS and server-only repository boundaries; use synthetic local isolated Postgres tests, not shared database writes.
5. Render accessible list/empty/loading/error/detail states, keyboard navigation, small-screen layouts and explicit no-upcoming-lesson cases. Reuse approved light shell typography/colours and safe existing components; avoid inventing unapproved full-screen designs.
6. Keep this read-only. Editing student identity/notes, tutor-parent messaging, safeguarding records, lesson delivery, earnings and attendance are separately governed scopes.

## Verification matrix

- Matching tutor sees each eligible student once across multiple bookings, matching only own lesson histories, with correct next confirmed and historical completed labels.
- Another tutor, student, parent, unauthenticated user and an unapproved or inactive tutor cannot read the same private projection; direct guessed references return the same not-found response as unknown references.
- Cancelled-only and enquiry-only profiles are excluded under proposed rule; archived student/booking and inactive profile are excluded; empty tutor gets a helpful empty state.
- Booking timezone/date sorting and rollover remain correct; pagination cannot duplicate or expose cross-tutor records.
- Type/lint/format/unit/RLS/database integration/Playwright desktop/mobile and screenshot evidence on the exact head. Include accessibility, loading and error routes. Preserve current Tutor Home, Calendar, Requests and Parent Students regressions.
- Secure fixture-only preview and no real data or provider mutations. Review visual decisions in the consolidated Tutor workspace review. Before any development merge confirm exact-head mandatory CI, deployment match, security gates and applicable accepted automated evidence.

## Product questions requiring an explicit decision before extending scope

1. Should Tutors see **enquiry-only prospective students** on Students, or only accepted/booked students? Proposed: Requests retains enquiries.
2. When does a historic tutor-student relationship disappear from the active list (cancellation, archival, inactivity, explicit end), and should former students have an archived section? Proposed: preserve historical confirmed/completed relationships while underlying records remain active.
3. Which guardian contact actions are permitted, and what consent/safeguarding controls govern them? Deferred entirely in T03.1.

## Delivery

T03.1a: requirements/code/security reconciliation (this document), ownership query and tests. T03.1b: small read-only Students list, safe navigation and empty/loading/error states. T03.1c: authorised student detail/lesson history plus negative regression. T03.1d: responsive and integrated automated acceptance, visual review preparation and development-only integration. Break further if schema or safeguarding findings arise. Keep outstanding T02 hosted lifecycle, genuine payment signature/archival, scheduler, role/identity, visual, branch-cleanup, production isolation and launch gates intact. PR #89 presentation integration is a separate workstream and is not implicitly carried into this branch until reconciled with development.

## T03.1a implementation boundary

PR #91 adds the server-only tutor student projections and isolated regression tests. The repository verifies active identity, current unscoped tutor role, enabled workspace, approved/active/unlisted tutor profile, non-suspended visibility and qualifying non-archived bookings for active students. It returns bounded, allowlisted summaries and booking history; browser callers must never choose the actor ID. Student navigation remains disabled pending T03.1b. The relationship definition remains provisional pending product review. No schema changes, new grants or hosted database mutations are included.

Regression coverage includes role revocation, future/expired/archived assignments, suspended visibility, inactive/archived students, unrelated actors, booking states, next lesson, bounded pagination and direct anonymous/authenticated booking-table denial. Fresh exact-head CI is required before integration; these assertions are not recorded as passed until verified.
