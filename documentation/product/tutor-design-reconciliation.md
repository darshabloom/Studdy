# Tutor workspace design reconciliation — D01–D06

Decision DR-01, 18 December 2026 NZDT: owner directed a pause of T04 feature expansion and recovery of original designs after identifying visual drift in the Lesson list screenshots. Scope: medium programme split into bounded visual slices. Preserve every existing function and gate. T04.2c and subsequent feature expansion paused until design reconciliation and owner review. No application code or Figma edits authorised by this documentation change.

## Authority and provenance

- [SC-60](https://app.shortcut.com/studdy/story/60): explicitly approved 23 November light Home v3 layout from home_v3.png with ONLY restrained accents from motif_v6.png; no overlapping content or gradients. The exact named PNG bytes remain unrecovered.
- Historical project/Library files recovered: STUDDY_DESIGN_HANDOVER(1).md (23 November), 20_TUTOR_HOME_DESIGN_LOG.md, 10_SHARED_COMPONENT_FOUNDATIONS.md, 00_GLOBAL_DESIGN_DECISIONS.md. Handover identifies actual user-reviewed page 07 v0.6 desktop light as approved reference; preserve SC-60's specific blend. Earlier v0.5 layout approved. v0.7 responsive review unverified. Do not assume later frame existence equals approval.
- Master [Studdy Figma](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC) recovered and actual metadata retrieved: 16 pages including pages 09–15 with responsive refinements, booking journeys and unified workspace. Read-only audit; no Figma mutation. Starter-plan request limit blocked screenshot exports; image-to-image comparison remains incomplete.
- [PR #64](https://github.com/darshabloom/Studdy/pull/64) verified merged main c55fee0e7d54c0bab1dbe5c7c1f141b24c4157b8; 18 scoped files include approved brand asset, Home, shell and shared navigation. SC-60 comment 87 records historical production verification, not current production proof. Current development audited at 53224d6bd0e2b34b9186eb827700bf3bbb42221c.

## Verified Figma node register

Links resolve to actual metadata-derived frame IDs, not rendered screenshot evidence. Preserve master unchanged.

| Page | Page node | Frame                                                                            | Reference/status                                              |
| ---- | --------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 03   | 16:183    | [16:1138](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-1138)   | Shared navigation review board; reviewed direction            |
| 03   | 16:183    | [16:1535](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-1535)   | Desktop light header                                          |
| 03   | 16:183    | [16:1709](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-1709)   | Mobile light navigation                                       |
| 05   | 16:8324   | [16:8325](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-8325)   | Desktop Home v0.5; approved layout direction                  |
| 06   | 16:8682   | [16:8724](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-8724)   | Brand motifs review board; sunbursts rejected                 |
| 07   | 16:8806   | [16:8807](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-8807)   | Home v0.6 desktop light; approved historical visual reference |
| 08   | 16:9197   | [16:10122](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-10122) | Dark desktop; approval unverified                             |
| 08   | 16:9197   | [16:10344](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-10344) | Light tablet; approval unverified                             |
| 08   | 16:9197   | [16:10557](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-10557) | Dark tablet; approval unverified                              |
| 08   | 16:9197   | [16:10772](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-10772) | Light mobile; approval unverified                             |
| 08   | 16:9197   | [16:10909](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-10909) | Dark mobile; approval unverified                              |
| 12   | 16:13193  | [16:13408](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-13408) | Booking requests inbox; approval unverified                   |
| 12   | 16:13193  | [16:13497](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-13497) | Contextual request drawer; approval unverified                |
| 14   | 16:14565  | [16:14566](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-14566) | Calendar light v1.3; approval unverified                      |
| 15   | 16:15545  | [16:16337](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-16337) | Unified Home landing v1.4; approval unverified                |
| 15   | 16:15545  | [16:15546](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-15546) | Calendar v1.4; approval unverified                            |
| 15   | 16:15545  | [16:15805](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-15805) | Students v1.4; approval unverified                            |
| 15   | 16:15545  | [16:15850](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-15850) | Student profile drawer; approval unverified                   |
| 15   | 16:15545  | [16:15992](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-15992) | Lessons v1.4; approval unverified                             |
| 15   | 16:15545  | [16:16037](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-16037) | Prepare lesson drawer; approval unverified                    |
| 15   | 16:15545  | [16:16064](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-16064) | Summary review drawer; approval unverified                    |
| 15   | 16:15545  | [16:16105](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-16105) | Resources v1.4; approval unverified                           |
| 15   | 16:15545  | [16:16217](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-16217) | Earnings v1.4; approval unverified                            |
| 15   | 16:15545  | [16:16392](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-16392) | Calendar dark example; approval unverified                    |
| 15   | 16:15545  | [16:16503](https://www.figma.com/design/jRzxtA6hrcxGapMIsRrzqC?node-id=16-16503) | Students dark example; approval unverified                    |

Additional verified page nodes: 04 v3 16:2069 (earlier rejected floating decoration); 09 v0.8 16:11046; 10 v0.9 16:11914; 11 booking journey v1.0 16:12129; 13 workspace v1.2 16:13684. Later approvals and exact visual comparison outstanding.

## Recovered historical design decisions

- Original user-supplied official PNG wordmarks, never fabricated logo. Light colour/dark white. Approved current code asset apps/web/src/assets/brand/studdy-logo-approved.webp requires provenance comparison.
- Nunito/Inter, navy #0B2D5C, yellow #F6B61C, orange #F36F2B, pale blue #DDEBFF; light-first, design Light/Dark/System (G-008/G-010), no implicit dark release.
- Sticky horizontal desktop navigation, six Tutor destinations; mobile Home, Calendar, Students, Lessons, More (G-029/G-030); only authorised role destinations, secondary tools through More. Content-driven adaptive tablet; shared header logo, role switcher, notifications, profile and relevant search; permissions remain authoritative.
- G-031 medium-rounded buttons and pill filters; yellow primary, navy secondary, accessible focus/hover/pressed/loading/disabled. G-032 subtle borders and shadows, soft priority tints; flatter dense data surfaces. G-019 modal simple tasks, contextual drawer, full page complex flows.
- Student-first Next lesson hero, subordinate subject, uncluttered greeting, balanced two-column lesson/action and upcoming/earnings rows, seven-day overview. No decorative section-heading icons; concise action rows. Sample counts/earnings and student names are fictional; do not invent operational metrics or activate unsupported actions.
- Organic corners, flowing waves, bubbles, coloured dots; reject sunbursts and floating waves across content. SC-60 restricts Home application to selected subtle motifs. Preserve later approved mobile calendar seven-day geometry and name-first labels.

## Source-based deviation audit

| Area        | Original reference               | Current source at audited commit                                                                                                                            | Reconciliation                                                                                         |
| ----------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Home        | SC-60 and pages 05/07            | apps/web/src/app/tutor/page.tsx compact Lessons group, combined next/upcoming, real requests/availability; no prominent visible greeting in reviewed source | Recover hero and hierarchy while retaining real data and empty states                                  |
| Shell       | Page 03, G-029/G-030, page 15    | apps/web/src/app/tutor/layout.tsx uses WorkspaceChrome, six destinations, extra Tutor tools row; Students/Lessons/Earnings/Resources inert                  | Assess actual chrome and mobile layout; preserve tool access and role gates                            |
| Calendar    | Page 15 16:15546                 | Existing integrated seven-day booking/availability functionality; full current visual audit outstanding                                                     | Match visual hierarchy, preserve time geometry, hold/status distinctions and approved mobile behaviour |
| Requests    | Page 12 16:13408/16:13497        | Existing functional routes and lifecycle; full current source/visual audit outstanding                                                                      | Contextual journey where safe, no lifecycle change                                                     |
| Students    | Page 15 16:15805/16:15850        | students-presentation.tsx generic two-column cards using parent kit, isolated t03 fixture/detail                                                            | Restore workspace context and intentional dense layout; retain minimal projection                      |
| Lessons     | Page 15 16:15992                 | lessons-presentation.tsx generic cards with repeated scheduling fields; isolated t04 fixture                                                                | Restore intentional layout; preserve confirmed/completed semantics, no learning-record writes          |
| Dark/mobile | Pages 08–10 and global decisions | Exact theme and responsive visual fidelity unverified                                                                                                       | Recover approval status, light first; no invented approval                                             |

PR #98 exact corrected head b08f1b867b81180a38723f0ba21daa5efd1c39c7: CI 49957771377 four jobs green, 457 DB passes/one historical skip, 239 browser passes including six new checks, artifact 17072757381 retained desktop/mobile lesson screenshots; prior turn recorded inspection and tall mobile cards. Hosted fixture HTTP 404 on exact preview dpl_3NJn7m6MHssWGgY1a54onzychG2g. Squash merged development 53224d6bd0e2b34b9186eb827700bf3bbb42221c. Merged deployment verification outstanding. Functional acceptance does not establish design fidelity.

## Plan and gates

- D01 recover exact design references and approvals. Metadata and historical decisions recovered; exact PNGs, later approvals and rendered exports outstanding.
- D02 genuine side-by-side visual audit of same screen/device/state against approved frame, PR #64 and current exact-head screenshot. Mark differences, data/permission constraints and approval status. Blocked on Figma export limit; obtain original exports or restored access. No reconstructed mockup represented as original. Preserve actual current screenshots and provenance.
- D03 reconcile shared shell, tokens, official logo, navigation, typography, buttons, cards and contextual surfaces; scope changes to Tutor wherever necessary to prevent Parent/Student regressions. Verify responsive keyboard/contrast and access. Small scoped PRs after reference reconciliation.
- D04.1 Home, D04.2 Calendar/Requests, D04.3 Students/Lessons: implement visual-only changes against reviewed references, preserve all data contracts and security. Distinguish planned drawer actions from authorised functional scope. No live Students/Lessons activation. Real booking/payment/learning actions require separate authority.
- D05 consolidated interactive desktop/mobile owner review of visual fidelity, with exact-head screenshots in full workspace shell (not just isolated cards). Keep synthetic fixtures local-only and hosted closure; any alternative preview must be explicitly approved and independently security-reviewed. Record approvals and superseded designs.
- D06 resume T04.2c only after reconciliation review and owner direction; carry forward established visual criteria.

For every subsequent UI slice identify exact approved reference and status before implementation, retain source/node/version and screenshot provenance, inspect actual desktop/mobile output in full shell and compare against reference, record deviations and decisions. Automated functional/geometry acceptance remains mandatory and does not substitute for visual fidelity. Consolidated subjective owner review remains required; no repetitive manual checks for equivalent engineering tests. Preserve all T02/T03, identity, safeguarding, provider/payment, scheduler, diagnostics removal, source branch cleanup, local preflight, production isolation and launch gates, including SC-343 historical regression evidence and outstanding Students timestamp audit. No main release, hosted writes, database changes, or changes to provider configurations.

## D01 read-only rendered-reference retrieval — 18 December 2026

- Figma MCP `get_screenshot` successfully rendered the actual approved page 07 Home v0.6 node `16:8807` at 1443 × 926, with a short-lived PNG URL; `download_assets` independently returned an export of the same node (323,033 bytes). This establishes a working **single-frame retrieval path** and an actual render response, without altering Figma. The URL and contents could not be saved into repository evidence because the execution environment could not resolve `www.figma.com` for download. Do not treat a temporary returned URL as a retained screenshot or a completed side-by-side audit.
- Subsequent requests for other exact nodes returned Figma Starter-plan MCP tool-call-limit errors. Retrying repeatedly does not establish dependable multi-frame retrieval. The practical no-upgrade fallback is **manual Figma browser export of the exact recorded frames**, preserving node ID, exported PNG, dimensions, export date, design version and approval status in a versioned reference folder; compare these against retained exact-head browser screenshots. Do not replace original assets with recreations or imply later designs were approved.
- D02 remains pending retained reference and implementation screenshot bytes. No pixel comparisons or visual modifications have been performed in this slice. Keep T04 feature expansion paused.

## D02.1 retained visual evidence — 18 December 2026

- Owner supplied ten original Figma canvas screenshots corresponding to nodes 16:1535, 16:1709, 16:8325, 16:8724, 16:8807, 16:10772, 16:15546, 16:15805, 16:15850 and 16:15992. They retain editor chrome and are not native frame exports or evidence of new approval. SC-60 remains authoritative; the exact named historical PNGs remain unrecovered.
- Durable evidence: [Studdy DR-01 Library folder](https://chatgpt.com/library/d/6b246912bf6881918f4b849e84ae653b), `studdy-dr01-visual-evidence.zip`, Library ID `libfile_54479bc24d4881919962d13477f4af42`. Upload succeeded. Archive includes ten references, CI screenshots, six qualitative comparisons and provenance manifest. This is private Library storage, not repository binary storage.
- Implementation images derive from PR #99 corrected head `75db74807c4bc2e8b762fff0b4676918a325cbba`, CI 50148132827, artifact 17159892227. Six pairs: desktop/mobile Home, desktop Calendar, Students, student detail and Lessons. Different data, dimensions and missing full workspace shell preclude pixel-equivalence claims.
- Findings: recover student-first Home hero and restrained motifs; preserve calendar time geometry and status semantics; review compact student/lesson rows and contextual detail surfaces without enabling unsupported actions. Existing Tutor tools must retain access. Existing TopNavBar uses the approved logo and authorised workspace-switch server action. WorkspaceChrome rechecks identity, roles, onboarding and applicable MFA. No auth bypass is permitted.
- PR #99 merged development `17123a8054255b16e6e366493370e916e392b5bd`, exact deployment `dpl_GJGrvuWrHpeEZZi8kNJ3zYzXfUtH` READY in Sydney, four mandatory CI jobs green. Historical PR #64 rendered baseline and current full-shell desktop/mobile captures remain outstanding. Use isolated authenticated Playwright identities and preserve all hosted fixture closure and other security gates. D03 visual changes remain gated; T04 expansion remains paused.

## D02.1 full-shell baseline comparison — 30 December 2026

Implementation captures: PR #100 head `54d338243341cc43c1ce8c8be7b08b40b3fb4a18`, local production build, synthetic seeded Tutor B, week of 28 December 2026. References: owner-supplied Figma canvas screenshots, compared by eye. Different data, dates and viewport widths; this is not a pixel comparison.

| Capture                                  | Size        | SHA-256 (first 16) |
| ---------------------------------------- | ----------- | ------------------ |
| dr01-shell-home-desktop-chromium.png     | 1280 × 1081 | `906df83113a377a8` |
| dr01-shell-home-mobile-chromium.png      | 1082 × 4308 | `08fef735e73ec180` |
| dr01-shell-calendar-desktop-chromium.png | 1280 × 1040 | `7c8c7502f20a1a6e` |
| dr01-shell-calendar-mobile-chromium.png  | 1082 × 3132 | `5bda3c7e809fe5a7` |

| Area               | Reference                                                 | Observed                                                                                 | Slice |
| ------------------ | --------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----- |
| Desktop navigation | 16:1535: icons, filled rounded active item                | Text only, gold underline; "Soon" captions knock four items off the baseline             | D03.1 |
| Mobile navigation  | 16:1709: fixed bottom Home/Calendar/Students/Lessons/More | Six compressed items in a second top row, plus a wrapped Tutor tools row above content   | D03.1 |
| Header             | 16:1535: floating rounded card, switcher, bell, avatar    | Full-width bar; no bell (notifications do not exist and must not be implied)             | D03.1 |
| Heading typeface   | SC-60: Nunito                                             | Fraunces serif, loaded in the root layout and used across every workspace                | D03.2 |
| Brand colours      | SC-60: #0B2D5C, #F6B61C, #F36F2B, #DDEBFF                 | `.parent-theme`: #001C44, #FBB800, #FB6204, #F4F7FC; shared with Parent and Student      | D03.2 |
| Home hierarchy     | 16:8807: greeting, student-first Next lesson hero         | Setup card first, no visible greeting, small Next lesson strip                           | D04.1 |
| Home motifs        | SC-60: restrained accents                                 | Two faint corner shapes only                                                             | D04.1 |
| Calendar           | 16:15546 (approval unverified): toolbar card and legend   | Text links, no legend; seven-day geometry correct; overlapping openings stack unreadably | D04.2 |

Typeface and colour differences affect all workspaces, so they need their own slice with Parent and Student regressions. The rendered PR #64 baseline and the named historical PNGs remain outstanding, so D02 is not complete. None of this is owner visual acceptance, which stays reserved for D05.

## D03.1 Tutor navigation — 30 December 2026

References: 16:1535 (desktop light header) and 16:1709 (mobile light navigation), decisions G-029 and G-030. Tutor only; Parent and Student keep their existing navigation. Compared by eye with full-shell captures at 320, 390, 768, 1024, 1280 and 1440 px.

Restored: rounded header card with the official logo; six destinations with icons and a filled rounded active state; fixed bottom Home / Calendar / Students / Lessons / More; a More sheet with a close button. Active fill #FFE6AC is sampled from the reference.

Deliberate differences:

- Students, Lessons, Earnings and Resources stay inert and are marked "Soon". The reference shows them as live.
- No notification bell. Notifications do not exist, so showing one would imply something false.
- More also holds Booking requests, Availability, Services, Getting paid and My profile, which the reference predates. It opens over the bottom bar as a modal sheet, so focus stays inside it.
- The desktop Tutor tools row remains, because those tools have no home in the approved header. Where they belong is a D05 question.
- The bottom bar serves widths below 1024 px, tablets included, because six labelled destinations do not fit there. Tablet designs are unapproved.
- Workspace switcher and avatar keep their existing shared styling. Typeface and brand colours are D03.2.

Known and unchanged: the Availability toolbar is 1 px too wide at 320 px (D04.2). Owner visual acceptance remains outstanding until D05.
