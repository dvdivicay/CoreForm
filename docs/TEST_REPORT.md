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

## 0.1.2

Lint, 19 frontend tests, 4 Rust tests, strict TypeScript, the optimized build and NSIS packaging passed. The read-only workbook preview reproduced all ten sample cost and price outputs to the centavo. An independent Python Decimal calculation confirmed the results. No production data was imported. The export buttons have not been verified end to end.

Created and verified a recovery snapshot before upgrading. The installed executable matched the release binary with the expected NSIS marker. Two launches succeeded and both SQLite integrity checks passed. The unsigned local installer is src-tauri/target/release/bundle/nsis/CoreForm Studio_0.1.2_x64-setup.exe. Its SHA-256 is 643F766465D5C4E4361C3806099AA084BB54CEDEF68C61535C4445946FF67466.

## 0.2.0

- ESLint, 25 Vitest tests in eight suites, strict TypeScript, the optimized frontend build and seven locked Rust tests passed. Coverage includes financial recognition, usage reversals, snapshot recovery, quote review, local model filtering, response validation and fallback. No real Ollama runtime or model was installed.
- Chrome with a simulated Tauri bridge used synthetic records. Captured and reviewed the dashboard, cash flow, stock, orders, products, STL viewer, jobs, calculator, assistant, quotation draft, wide dashboard, reports, empty state, order editor and reduced-effects compact layout. Viewports were 1366 by 768, 1920 by 1080, 1240 by 710 and 900 by 600. The final run reported no page errors or main panel horizontal overflow.
- Resolved the partially hidden preview and unhelpful empty chart axis. Exercised rotate, zoom, reset, table switching, sidebar, theme, reduced effects, model unavailability and draft review. Browser tests run with local Chrome and software WebGL. These do not measure sustained GPU performance.
- Vite warned about large bundles and dependency annotations. ExcelJS and the 3D viewer remain separately loaded. The optimized Tauri build produced the unsigned src-tauri/target/release/bundle/nsis/CoreForm Studio_0.2.0_x64-setup.exe. SHA-256 is 535F45E5D4F56DF543093585F0252B1B4B0FE787982E93B4677ABDC5D0125409.
- Validated a private SQLite snapshot before upgrading. Confirmed the installed image matched the release binary accounting for the NSIS marker. Windows UI Automation found Dashboard, Production floor and CoreForm AI on both starts. Following each close, every SQLite table matched the snapshot. Integrity and foreign key checks passed. No live migration or full network-isolation test.

## 0.3.0

- Ran npm run lint, npm test (33 tests in 10 suites), npm run build and the locked Rust suite (8 tests including isolated recovery, native synthesis and streamed provider tests). Passed. Node warned about its experimental localStorage implementation. Browser and WebView preference checks passed. Vite retained bundle size and dependency annotation warnings.
- Ran npm run test:layout in Chrome with synthetic data at 1366 by 768, 1920 by 1080, 1240 by 710 and 900 by 600. Reviewed voice settings and conversation captures in both themes. The final 17-screen pass checks an opaque panel with effects disabled.
- Ran npm run test:voice with Windows-generated English input, a synthetic MediaStream, actual Core audio processing and the Windows helper via a test bridge. Chrome output was muted. Verified a pending-order query, the Hey Core grammar, the following dashboard request, spoken response state, Stop, continuous resumption, closed tracks, missing device, typed fallback and preference reload. The initial dashboard misrecognition was corrected with navigation grammar alongside dictation. The revised test checks the text and route. No saves were requested.
- The physical speaker API completed one short announcement. The three-second default input level check detected no sound. This is insufficient to verify a live conversation. No raw audio was saved. The installed language was US English. No live language model, multilingual, acoustic echo or speaker quality result is claimed.
- Checked the isolated Windows QA executable for the dedicated com.coreform.voiceqa identifier and absence of the production identifier before startup. Launched twice, opened voice settings via UI Automation, verified a preference change survived restart, reverted that test preference and checked the QA database integrity and foreign keys. The final opaque-panel adjustment was checked in Chrome. No production profile was opened or updated.
- Packaged the unsigned NSIS installer under src-tauri/target/release/bundle/nsis/CoreForm Studio_0.3.0_x64-setup.exe. Verified its build manifest includes gen/CoreSpeech.exe and the normal release executable has the Studio identifier. The installer was not executed. SHA-256 is 50624D3E4B1AE6397D540B4A3F031C9602EF1AA98F0B135D92BA5A9D2D1D3D38.

## 0.3.1

- Lint, 33 frontend tests, TypeScript and Vite, eight locked Rust tests including recovery and 20 synthetic Chrome layout checks passed. Reviewed both theme settings, compact reduced effects, active briefing and wake prompt. Node localStorage, Vite annotation and chunk warnings remain.
- Verified a spoken launch after preference reload, a simulated miss followed by real Windows wake recognition and transcript review, waiting longer than the ten-second request timeout, blur, resume and Stop. No saves. The synthetic dashboard command failed with David even in a direct Windows check. The test uses Zira for that fixture. Clips share the worklet clock with a silent synthetic stream. Human voice accuracy is unverified.
- Verified separate QA and release identifiers. Two QA launches confirmed welcome navigation and preference persistence. Reverted the test preference and checked QA integrity and foreign keys. Verified CoreSpeech packaging. Unsigned installer SHA-256 is 711E532BE99EE4CE53B8DDD78C112BD9AE1C2FBCABABDFB092465E944B966E58.
- Separately verified a private backup before authorized installation. Checked the installed binary and helper, startup options and wake prompt. Table comparison, integrity and foreign keys passed before and after installation and reopening.
