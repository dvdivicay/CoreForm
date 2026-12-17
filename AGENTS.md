# CoreForm Studio

Read MASTER_SPEC.md, docs/PROGRESS.md and docs/KNOWN_ISSUES.md first. Update progress and record actual verification at each checkpoint.

Keep references read-only. Never commit business records, exports, secrets or runtime storage. Use synthetic fixtures and isolated databases. Never reset user data. Require validated backups before import or restore and confirmation before restore.

Keep React views separate from pure domain calculations and repository calls. Restrict native operations to typed commands. Enforce foreign keys, atomic writes and forward migrations. Store centavos and fixed scale quantities. Preserve historical rates, IDs and failed attempts. Derive balances from transactions.

Run npm test, npm run build and cargo test --manifest-path src-tauri/Cargo.toml before release. Verify offline startup, recovery and installer separately. Keep assets local and follow references/brand-guide.md.
