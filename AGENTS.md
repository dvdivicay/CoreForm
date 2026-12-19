# CoreForm Studio

Read MASTER_SPEC.md, docs/PROGRESS.md and docs/KNOWN_ISSUES.md first. Update progress and record actual verification at each checkpoint.

Keep references read-only. Never commit business records, exports, secrets or runtime storage. Use synthetic fixtures and isolated databases. Never reset user data. Require validated backups before import or restore and confirmation before restore.

Keep React views separate from pure domain calculations and repository calls. Restrict native operations to typed commands. Enforce foreign keys, atomic writes and forward migrations. Store centavos and fixed scale quantities. Preserve historical rates, IDs and failed attempts. Derive balances from transactions.

Run npm test, npm run build and cargo test --manifest-path src-tauri/Cargo.toml before release. Verify offline startup, recovery and installer separately. Keep assets local and follow references/brand-guide.md.

## Git and GitHub

Before edits, inspect status, branch and tracking, origin, recent history and remote refs. Preserve unrelated changes.

For every milestone

1. Run relevant tests and build checks. Resolve failures.
2. Review the diff, staged files and any outgoing history. Stage only intended paths. Exclude databases, customer and financial data, private workbooks, credentials, backups and build artifacts.
3. Update docs/PROGRESS.md with changes, verification and remaining work. Review the final staged diff and run git diff --cached --check.
4. Use Conventional Commits and the configured Git identity. Keep comments minimal. Omit Codex co-author trailers.
5. Push the verified commit to the current branch on the existing origin. Compare git rev-parse HEAD with git ls-remote origin refs/heads/<branch>. Report failures.

Never force-push, rewrite remote history or overwrite remote changes without explicit user approval. Stop a divergent push and preserve both histories.

## Studio interface and local AI

Follow docs/DESIGN_SYSTEM.md and docs/AI_INTEGRATION.md. Use synthetic fixtures for layout review. Run npm run test:layout with Chrome and inspect the local captures after visual changes. Test reduced effects and both themes. Keep the STL viewer lazy and preserve table access and printable details.

Default to offline lookup. Keep inference opt-in and restricted to the local runtime. Route questions through bounded read-only tools, validate model choices and derive every financial result from tested domain code. Never execute model SQL or post a draft without explicit user action. Keep private links and prompts out of version control.

## Core voice

Keep voice, model selection, startup speech and hands-free sessions opt-in. Preserve the separate local settings key. Never store audio, transcript content or prompts in the project or runtime logs. Use synthetic fixtures for speech tests. Require explicit permission before a physical microphone or audible hardware test.

Build the Windows speech helper with cargo test before npm run test:voice. Check cancellation, closed input tracks, settings persistence, typed fallback, visual confirmation and the native resource in the bundle. Use an isolated application identifier for QA when current app data must remain unchanged. Never run live-profile startup, import or installation as part of an isolated test. Keep live speech and model quality claims separate from synthetic coverage.

## Reviewed operations

Keep the model output limited to task names and source-grounded fields. Extend src/intent.ts and the native selection schema together. Treat fields as suggestions. Use the ledger, calculate and prepare for actual records. Keep pending proposals in memory and separate from saved preferences. Cancel invalidates the preview. Never interpret a transcript, a wake phrase or model output as permission to post.

Only a deliberate visual confirmation may invoke confirm_core. Check the current revisions, validate an allowed batch, commit through the audited transaction and verify returned fields before speaking success. Test stale previews, replay, duplicate detection, rollback and unavailable providers. Run the isolated model test separately when the operator has enabled it. Never auto-start a model service during Studio launch.
