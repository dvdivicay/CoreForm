# Verification · Windows x64 · 17 December 2026

## 0.1.1

- npm run lint passed. npm test passed 8 tests across 5 files. Coverage includes pricing and CAD, payments and refunds, inventory, form submission, quote conversion, synthetic Excel import, usage reversal and leap-year installment scheduling.
- cargo test --manifest-path src-tauri/Cargo.toml passed 4 tests. They cover file names, duplicate records, foreign keys, rollback, migration reruns, negative stock, failed jobs, duplicate reversal, refund limits, stale edits, snapshot integrity and restoring a synthetic database.
- npm run tauri build passed strict TypeScript, Vite, optimized Rust compilation and NSIS packaging. Vite warned about large chunks and a dependency comment. No signing certificate was used.
- Standalone binary at src-tauri/target/release/coreform-studio.exe. Installer at src-tauri/target/release/bundle/nsis/CoreForm Studio_0.1.1_x64-setup.exe. SHA-256 6070AB8C8613131F085D32047B1F128056192688B7BB1F708A5004D381D605D3.
- Initial 0.1.0 install exited 0. Windows UI Automation found all 24 sidebar links. Opened and closed new customer, order, quote, payment, usage, job and expense forms without submitting. Captured a verified SQLite snapshot before the upgrade.
- Upgrade exited 0. Both standalone and installed executables report 0.1.1. Their only three differing bytes change the Tauri bundle marker from UNK to NSS. The installed program at %LOCALAPPDATA%\CoreForm Studio\coreform-studio.exe responded on two launches after upgrade. Dashboard text was accessible. Each read-only integrity check returned ok. Settings, printer and two audit entries survived without duplication.
- Read-only ExcelJS preview of the supplied export used a synthetic existing printer key. It staged 39 records, excluded 30 demo candidates and logged 22 exceptions. No live transactions were posted. Git check-ignore matched the export and git ls-files reported no tracked references.

## Outstanding

No complete business acceptance test, independent live reconciliation, Windows 10 test, full offline network isolation, print inspection, download verification, disk-full simulation or external automatic backup rotation test. See KNOWN_ISSUES.md before using real records.