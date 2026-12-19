# Preview limitations

## Blockers to live migration

The exported workbook mixes ordinary identifiers and DEMO tags. Both keyed orders and both customer rows carry demo markers. Demo references are disconnected. Twelve keyed product rows lack names. Some payments predate transactions and some opening weights are planned. The calculator's financed basis and actual principal split are unverified. The owner must confirm the authoritative customer and order set, physical spool weights, actual payment dates, printer acquisition basis and financing documentation. Do not infer these from caches.

The wizard uses fixed V2 mappings. It does not fully reconstruct secondary purchase logs, credit notes, overwritten cells, all asset-register details, or formula-only references. Comparison covers mapped IDs and selected totals. Missing caches, excluded demo records and unsupported transactions still require review. Review every proposed assumption. Optional plan import does not mark repayments made. Test the migration on a separate profile before replacing the workbook.

## Engineering work remaining

- Extend the verified five-sample pricing comparison to historical financial periods. Separate actual maintenance from estimated reserves, account for credits, canceled and unfinished work and reconcile financing cost splits. Validate financial close procedures.
- Extend typed database constraints and migration tests. Some checks still depend on UI validation. No record deletion UI. Corrections use edits, archival where available, refunds, usage reversals or adjustments. Job-to-order-item allocation, correction of historical line items and granular history views remain limited.
- Improve printer and product defaults, estimate reuse, data configuration, optional milestone hiding, chart coverage, native file reveal and broader assistive technology coverage. The shell uses custom Tailwind controls. Printable output relies on Windows print to PDF. No dedicated PDF generator or shadcn component suite. Attachments are limited to 24 MiB.
- Exercise downloads, print layouts, automatic rotation, missing destinations, malformed backups, multi-window edits, disk exhaustion, full network-disabled workflows and Windows 10. Benchmark larger datasets. Validate offline installation where WebView2 is absent. Setup is unsigned. No MSI or automatic updates.
- Local data and backups are unencrypted. Protect the Windows account and destination. Only restore trusted snapshots. Avoid placing personal records in development files. Build and dependency caches use significant disk space.
## 0.2 preview

- The optional Ollama adapter has synthetic protocol coverage. No installed model was available for live inference quality, latency or GPU testing. Model interpretations can select the wrong tool. Verify the displayed period and calculation before acting.
- Assistant language support is bounded. Drafts use templates. Cost and margin prompts compare aggregate periods and can reflect changes in job mix.
- Only STL has interactive inspection. Other supported formats remain attachments. Rendering needs WebGL. Complex geometry or numerous high-resolution attachments can affect performance. Swatches approximate named colors.
- Timelines use stored stages. Utilization uses logged durations, including planned hours where recorded. There is no printer telemetry. Review browser captures separately from desktop and printer-specific testing.

## Core 0.3 preview

The Windows speech tests use synthetic US English and a simulated input stream. An initial input check reported no level. A later check detected sound on the Windows default input. Live recognition of the owner's speech, wake reliability, workshop noise, other accents and multilingual input remain unverified. The output API completed the test announcement. Perceived quality was not measured.

Local dictation can mishear names, dates and measurements. Keep review on. Wake mode expects a separate phrase and request. Use the keyboard shortcut or Stop during speech because capture is gated. Some systems restrict automatic startup audio and output routing.

## Core operations 0.4 preview

Validated a portable local model on four synthetic routing cases. Slow startup, recognition errors, incorrect field assignment, ambiguous references and unsupported language remain possible. Check identities, units, pricing assumptions, date, payment method and totals on every preview. The default offline path supports fewer phrasings. Keep the model off for data that should not enter the local runtime. External providers are disabled by project policy.

The conversational sale workflow prepares one line per proposal. Use the editor for complex orders. Payment tracking supports single-order receipts, existing scheduled installments and separate expense entries. Use the dedicated correction workflow for posted records. Undo affects one draft step. The wake phrase and the user's request remain separate utterances. English speech was tested with generated clips. Multilingual speech, live accent accuracy and acoustic reliability are unverified.
