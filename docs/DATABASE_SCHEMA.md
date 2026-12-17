# SQLite design

The initial migration creates STRICT records and audit tables. PRAGMA application_id is 1128678214. user_version advances through 1 and 2. Startup verifies foreign keys, enables FULL synchronous mode and rejects unsupported versions. The default rollback journal and serialized connection support one owner.

Record IDs are globally unique. Indexed generated fields expose module, ID, spool and sale from the JSON body. Generated customer, product, sale, quote, printer, job, spool, account and expense links reference existing IDs. Triggers validate their module and log every new revision with a UTC timestamp. Optimistic revisions reject stale edits. Quote conversion creates a unique source reference. Customers use a trimmed ASCII case-insensitive name index.

Lines belong to exactly one order or quotation. Payments, usage, corrections, capital, original spools and imports are append-only via save. A negative resulting spool balance aborts the transaction. Master records use status changes. IDs cannot be reused across modules.

Schema 2 stores unique binary content in files and owner/name associations in file_links. Both survive snapshots. Paths from record names are never passed to the shell. Business dates are ISO calendar strings, money fields use centavos, weight fields use milligrams. Pricing input preferences use displayed PHP rates. The serialized shape depends on the module. See src/schema.ts for unit suffixes and src-tauri/migrations/001.sql for constraints.