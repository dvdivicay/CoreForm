# Desktop architecture

React uses hash navigation, local component state and a shared record list. One root view manages mutations, refresh and notifications. Editor builds forms from schema.ts. The calculator and reports use domain.ts. ExcelJS is loaded on demand. Vite bundles local fonts and spiral images. The development server excludes references and private tools.

Tauri owns the SQLite connection behind a mutex. list, save, files, folder and backup are the native entry points. No shell, network or general SQL commands are exposed. A write returns the complete committed record list. This favors simplicity at single-owner volumes. Benchmark before increasing scale.

Schema 1 separates line, payment, job and movement records but uses a shared JSON payload with generated relational keys. This is less restrictive than dedicated typed tables. Additional constraints and a migration to typed ledgers remain important. Schema 2 adds file storage. Native backup uses SQLite's backup API. Frontend validation is an additional check and must not become the only integrity boundary.

The desktop WebView handles downloads and printing. WebView2, user profile access and Windows print settings are runtime dependencies. No remote database, customer telemetry or web font service is used.