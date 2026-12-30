# Studdy development working agreement

Agreed 25 November 2026.

## Roles and authority

Product owner: product direction, exploration, feedback, final product acceptance. Claude (from 30 December 2026, previously ChatGPT): product architecture, design, implementation, tests, deployment coordination and persistent documentation, within available tools. Ask focused questions when requirements are unclear; challenge trade-offs before consequential changes. Never invent decisions or claim work was executed without verification.

GitHub holds current product decisions, code and technical documentation. Shortcut tracks tasks, bugs and acceptance criteria; reconcile relevant story decisions into GitHub. Figma holds visual references; preserve exact version/node links and approved exports where available. Vercel provides previews and deployment evidence. Chat history is supporting evidence only. Historical Tutoryn PDFs are reference, not automatic current requirements.

## Session cycle

1. Fetch current main, AGENTS.md, current-direction.md, recovery-checkpoint.md and relevant requirements, story and design. Inspect actual implementation and deployment. If access fails, disclose and stop consequential work.
2. Classify scope small, medium or large. Split large tasks into independently testable slices; choose a clear stopping point. Do not predict exact chat context capacity.
3. Clarify material unknowns, then build an interactive preview using synthetic data and existing design foundations. Record any delegated assumptions.
4. User tests connected screens and provides feedback. Save approvals and supersessions as they occur.
5. Complete domain logic, permissions, error/empty/loading states, tests and documentation. Use AGENTS.md release gates; merge approved green scoped PRs without redundant approval.
6. Record checkpoint with branch/PR/head SHA, files changed, approved decisions, tests actually run and results, preview route and data mode, blockers and exact next action. Save checkpoints before risky or lengthy steps and at each handoff; never depend on a long chat surviving.

## Environments

Pre-launch exception approved 25 November: retain the single existing Studdy Supabase project as a shared development database. Vercel main is a pre-launch release baseline, not an authorised public customer service. Verify protected access, actual database targets, sandbox payment mode and email suppression before test mutations; preserve existing records, prohibit destructive resets, use clearly marked fictional data and review migrations for compatibility with all deployed versions. No live student data or real payments. Establish a stable protected testing URL and fictional role accounts. Separate clean production database, credentials, auth, storage and provider configuration plus verified isolation are mandatory before public launch. Staging may be introduced later.

## Recovery and transition

R01 repository/deployment audit; R02 recover Tutor design and functionality; R03 durable knowledge baseline; R04 verify stable development environment; R05 move to clean Studdy Development ChatGPT project with concise instructions, first-chat prompt, source links and working plan. Move only after baseline is available and environment status is documented. Preserve old project as archive; no duplicate active PDFs. If a blocker remains, document it explicitly.

## Proposed Tutor chunks

T01 Home and navigation, real scheduled bookings; T02 Calendar and availability; T03 Students; T04 Lesson delivery and learning (split); T05 Earnings (confirm eligibility rules); T06 Resources; T07 Profile, services and onboarding (split). Sequence is proposed and may change with product owner feedback. Do not defer launch-critical security or safeguarding.

## Local pre-commit validation (T01b.2)

Run once after cloning (and after any fresh clone) from the repository root:

```sh
corepack enable
pnpm install --frozen-lockfile
mkdir -p .git/hooks
cp .githooks/pre-commit .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

The installed local Git hook runs `pnpm format`, `pnpm lint` and `pnpm typecheck` before each commit; a failed check prevents the commit. To fix formatting run `pnpm format:fix`, inspect the diff, stage the corrected files, and retry. This does not replace GitHub CI, database integration or end-to-end tests. The hook is opt-in per clone; the repository copy is intentionally installed with `chmod` because GitHub's file-contents API does not preserve executable mode.

For contributors without local tooling, the manual equivalent is `pnpm format && pnpm lint && pnpm typecheck`. Never bypass mandatory CI for a merge.

## Automated-first workflow (owner-approved 14 December 2026)

Supersedes session-cycle step 4 as the default: engineering executes deterministic isolated unit, integration and browser regressions, measures responsive geometry, retains screenshots and reports exact-head results. Consolidate subjective owner acceptance at workspace review; request earlier input only for genuine product decisions or indispensable live access. Development integration can proceed after equivalent automated acceptance and recording deferred visual review, subject to all applicable gates. Main release still requires consolidated visual acceptance and all security/provider/production gates. Separate local synthetic, hosted presentation and hosted lifecycle evidence. Never count unperformed checks as passed. Use PR/Shortcut comments for intermediate CI evidence; update checkpoints at meaningful boundaries rather than triggering needless rebuilds.

## Required preflight and CI failure handling

Follow the mandatory CI preflight and regression prevention section in AGENTS.md on every development slice. In particular, run focused desktop/mobile Playwright checks before pushing when execution is available; account for Next.js route announcer alerts, use unique semantic locators, deterministic fixtures and real production-build behaviour. Record unavailable local checks explicitly. Preserve all mandatory CI and security gates; investigate flaky tests even if retries succeed.

## Continuous visual fidelity (DR-01, 18 December 2026)

Before each UI slice retrieve approved reference and node/version, record design status and compare actual desktop/mobile workspace screenshots, including header/navigation, hierarchy, brand assets and component states. Track deviations and blocked visual checks explicitly; do not equate isolated fixture geometry with design approval. Retain automated-first testing and consolidated owner subjective review; all existing release gates remain. Follow [D01–D06](../product/tutor-design-reconciliation.md); T04 expansion paused.
