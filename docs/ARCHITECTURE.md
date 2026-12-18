# Desktop architecture

React uses hash navigation, local component state and a shared record list. One root view manages mutations, refresh and notifications. Editor builds forms from schema.ts. The calculator and reports use domain.ts. ExcelJS is loaded on demand. Vite bundles local fonts and spiral images. The development server excludes references and private tools.

Tauri owns the SQLite connection behind a mutex. list, save, files, folder, backup and local_model are the native entry points. No shell, arbitrary network or general SQL commands are exposed. A write returns the complete committed record list. This favors simplicity at single-owner volumes. Benchmark before increasing scale.

Schema 1 separates line, payment, job and movement records but uses a shared JSON payload with generated relational keys. This is less restrictive than dedicated typed tables. Additional constraints and a migration to typed ledgers remain important. Schema 2 adds file storage. Native backup uses SQLite's backup API. Frontend validation is an additional check and must not become the only integrity boundary.

The desktop WebView handles downloads and printing. WebView2, user profile access and Windows print settings are runtime dependencies. No remote database, customer telemetry or web font service is used.
## Studio 0.2

The shell owns navigation, theme, effects and assistant visibility. Gallery and Grid share the same filtered records. Pulse, Trend, Reports and CostChart consume domain functions. The assistant receives the current list and a callback that opens the existing editor. Only the normal commit path can save a quotation. Refresh invalidates the conversation. Browser preferences store display choices only.

Attachment thumbnails reuse the existing files command on intersection. Adding an attachment refreshes visible previews for that owner. Model dynamically imports the Three.js STL loader and controls for the selected file. It releases the renderer, geometry, controls and observer on unmount. No new persistence schema or data transfer is required for these views.

The local_model command has no database handle. Rust handles optional loopback HTTP with a fixed address, bounded response and validated selection. The WebView has no generic HTTP bridge. See [AI integration](AI_INTEGRATION.md) and [design system](DESIGN_SYSTEM.md).
