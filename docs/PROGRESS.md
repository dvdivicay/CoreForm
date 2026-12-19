# Development log · 17 December 2026

## Phase 0
Read all 38 sections. Verified Windows build 26300, Node 26.15.0, npm 11.21.3, Rust and Cargo 1.100.1, WebView2 159 and Git 2.44. Initial link.exe probe failed. Installed Microsoft Build Tools 2022 and SDK via winget. Final probe succeeded. Installed Python readers under ignored .localtools. Both supplied transparent assets are square 2048 PNGs with #FFD400 centers. No separate design folder. Audited 19 sheets including seven hidden, 26 defined names and 300 compatibility wrappers. Protected references before checkpoint 838dcc0. No global Git identity changes.

## Phases 1 and 2
Resolved npm peer type conflict and Fontsource entry paths. Built Tauri 2, React 19, strict TypeScript, Vite and Tailwind. Generated real logo icons. Initial native repository checkpoint 43536d4. Fixed rusqlite backup signature. SQLite migrations, audit history, snapshot and attachment storage implemented. The schema uses shared record storage. See DATABASE_SCHEMA.md.

## Phases 3 through 5
Implemented sales forms, multi-item quotation conversion, linked payments and refunds. Added pricing, physical spools, usage and corrections, job costs, failed attempts, printer and service records. Added expenses, owner funds, financing, cash flow and installment dates. Corrected the hand-calculated rounded example and cash-report test setup. Added usage reversal and service interval reminders. Financial estimates and limitations are in FINANCIAL_LOGIC.md.

## Phases 6 and 7
Implemented period filtering, charts, reports, printable quotes, CSV and Excel downloads. Added V2 staged import and optional plan selection. Original workbook remains unchanged. Final default read-only preview found 39 staged records, 30 demo exclusions and 22 exceptions. Classifying the two inventory regions separately moved three planned rows from demo exclusions to exceptions. No business records imported. Backups include files. Optional automatic rotation is disabled by default.

## Phases 8 and 9
See TEST_REPORT.md for executed checks. Fixed an obsolete dependency graph during packaging by rebuilding with the current lockfile. Installed the 0.1.0 preview, verified startup and navigated the screens. Built 0.1.1 after additional checks. Keep the workbook as the operational source while acceptance work remains.

## Resume
Open KNOWN_ISSUES.md, then run npm ci, npm run lint, npm test, npm run build and cargo test --manifest-path src-tauri/Cargo.toml. Use an isolated Windows profile for end-to-end test entries. Start npm run tauri dev. Prioritize migration reconciliation and failure-path tests, verify the business decisions with the owner, then repeat the release and upgrade checks. Do not auto-import the workbook.
## GitHub workflow · 17 December 2026

Verified master and the empty origin. Reviewed outgoing history and expanded private file exclusions. Added milestone checks, Conventional Commits and remote verification to AGENTS.md. Lint, 8 frontend tests, the production frontend build and 4 Rust tests passed. Next focus is import reconciliation.

## Migration reconciliation · 0.1.2

Verified origin/master at d714cc5. Added comparison and export of projected balances, five pricing samples, duplicate and date checks, and exclusion of incomplete orders. Lint, 19 frontend tests, 4 Rust tests, production build, upgrade and two launch checks passed. No business data imported. Remaining work includes secondary purchase logs, credit notes and verification of the source exceptions.

## Studio redesign 0.2.0, 18 December 2026

Worked on feature/studio-redesign from origin/master at 880191d. Audited the existing shell, business logic, local schema and branding. Kept the private original specification outside Git and removed the source URL from the repository copy.

Implemented the glass themes, compact navigation, dashboard, trends, card and table workflows, graphical calculator, original printer illustration, dynamic filament spools, attachment previews and on-demand STL inspection. Added CoreForm AI with explicit local model selection, offline lookups, validated tool choices and draft review. Retained the storage schema, ledger and pricing formulas.

Verified lint, 25 frontend tests, TypeScript, production build, 7 Rust tests, 15 browser captures across four sizes, NSIS packaging and two installed launches. The pre-upgrade snapshot matched every SQLite table after both launches. No workbook import. See TEST_REPORT.md for evidence and KNOWN_ISSUES.md for remaining migration, model and release checks.

## Core services, 19 December 2026

Started from verified feature/studio-redesign at 1459c55. Added typed read-only conversation, date comparisons, draft preparation and a private in-memory Windows speech bridge. The existing Ollama adapter now consumes bounded streamed selections and supports cancellation. No database changes. Phase 1 verification passed with 28 frontend tests, lint and the production frontend build. Eight Rust tests passed including synthesis, streamed model validation and isolated recovery. Windows US English dictation reproduced a synthetic order inquiry verbatim. Next integrate audio capture, settings and interruption in the panel. No live inference or user speech accuracy claim.

## Core Voice Intelligence 0.3.0, 19 December 2026

Verified the first services push at 02949ca. Added the voice panel, device and privacy settings, personalized local greeting, spoken replies and optional save notifications. Wired read-only tools to contextual comparisons, filtered navigation and editor-only draft review. Added local input segmentation, corrective transcript review, playback metering, cancellation, visible wake and continuous sessions and typed fallback.

Validation passed with 33 frontend tests, eight Rust tests, lint, strict TypeScript, optimized frontend, 17 layout captures and the Windows synthetic speech workflow. Fixed a dashboard transcription error with English navigation hints. Verified foreground wake detection, continuous re-entry, playback cancellation, microphone shutdown, preference reload and unavailable input fallback. Two isolated Windows QA launches verified preference persistence. Produced the 0.3.0 installer without running it. No migration, install, live Studio startup or production profile access.

Live speech remains unverified. The brief approved physical input check measured no signal. No Ollama installation or model download was performed. See TEST_REPORT.md, VOICE.md and KNOWN_ISSUES.md for evidence and limitations.

## Welcome and foreground wake listening 0.3.1, 19 December 2026

Added the sound-reactive welcome screen, spoken briefing control and opt-in launch listening. The logo reopens the screen. Wake capture retries missed phrases and waits through silence. Stop, loss of focus and record dialogs release the mic. The screen and briefing share a read-only summary.

Passed lint, 33 frontend tests, eight Rust tests, production build, 20 Chrome layouts, the synthetic Windows voice workflow and two QA starts. Installed the verified release separately with approval and confirmed both startup options and the wake prompt. All database tables matched the private backup. Live recognition accuracy remains unverified.

## Core reviewed operations 0.4.0, 19 December 2026

Verified the welcome release on origin at d9d3d1b. Audited Core, the ledger, pricing, the SQLite write transaction and audit triggers. Extended the request planner and the local Ollama selector with structured fields, bounded tools and in-memory corrections. Added reviewed customer, sale, payment, expense, installment, stock, usage and production workflows, additional operational reports and user-managed preferences. Added selectable pitch and clearer technical pronunciation.

Record changes require an explicit visual action. The native path checks the preview revisions and approved batch shapes in the existing audited transaction. The UI verifies the returned fields and revisions before reporting success. No schema changes, automatic model startup, external provider access or machine commands.

Passed lint, 46 frontend tests, the production build, nine standard Rust tests, 21 synthetic Chrome layouts and the Windows voice workflow. The separate isolated Qwen test passed all four selection cases after tightening field grounding and retaining active pricing context on corrections. See TEST_REPORT.md for the packaging checks. Remaining limitations include live speech accuracy, model interpretation outside the test set and complex multi-line conversations.

The isolated desktop build passed discard, save, audit and restart checks. A separate authorized deployment verified a fresh private backup and the installed 0.4.0 application and helper. Welcome speech preceded the active wake prompt. All tables matched the snapshot after launch. Model startup remains manual and model selection stays opt-in.
