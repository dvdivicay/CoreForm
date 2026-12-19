# Desktop architecture

React uses hash navigation, local component state and a shared record list. One root view manages mutations, refresh and notifications. Editor builds forms from schema.ts. The calculator and reports use domain.ts. ExcelJS is loaded on demand. Vite bundles local fonts and spiral images. The development server excludes references and private tools.

Tauri owns the SQLite connection behind a mutex. list, save, files, folder, backup, local_model, voice and cancel_voice are the native entry points. No shell, arbitrary network or general SQL commands are exposed. A write returns the complete committed record list. This favors simplicity at single-owner volumes. Benchmark before increasing scale.

Schema 1 separates line, payment, job and movement records but uses a shared JSON payload with generated relational keys. This is less restrictive than dedicated typed tables. Additional constraints and a migration to typed ledgers remain important. Schema 2 adds file storage. Native backup uses SQLite's backup API. Frontend validation is an additional check and must not become the only integrity boundary.

The desktop WebView handles downloads and printing. WebView2, user profile access and Windows print settings are runtime dependencies. No remote database, customer telemetry or web font service is used.
## Studio 0.2

The shell owns navigation, theme, effects and assistant visibility. Gallery and Grid share the same filtered records. Pulse, Trend, Reports and CostChart consume domain functions. The assistant receives the current list and a callback that opens the existing editor. Only the normal commit path can save a quotation. Refresh invalidates the conversation. Browser preferences store display choices only.

Attachment thumbnails reuse the existing files command on intersection. Adding an attachment refreshes visible previews for that owner. Model dynamically imports the Three.js STL loader and controls for the selected file. It releases the renderer, geometry, controls and observer on unmount. No new persistence schema or data transfer is required for these views.

The local_model command has no database handle. Rust handles optional loopback HTTP with a fixed address, bounded response and validated selection. The WebView has no generic HTTP bridge. See [AI integration](AI_INTEGRATION.md) and [design system](DESIGN_SYSTEM.md).

## Core voice

The voice worklet emits PCM frames to AudioIO. Session owns cancellation, explicit phases and exclusive recording or playback. Voice settings store preferences separately from SQLite. Assistant routes typed and transcribed requests through conversation.ts and drafts.ts. Tools consume the in-memory ledger. Results can select a known module, filter IDs or pass an unsaved draft to the existing editor. A navigation result has no persistence callback.

The Rust voice and cancel_voice commands mediate a fixed Windows helper built from CoreSpeech.cs. It uses the desktop speech recognizer, English navigation hints and separate wake grammar. JSON requests and audio flow over pipes, with bounded input, timeout, abort and output limits. The model adapter consumes a bounded NDJSON stream from loopback and validates the final selection before exposing it. No unvalidated tokens reach the screen or speaker. See [Voice](VOICE.md).

## Core operations 0.4

The original local selector could classify a question and choose a priority. The previous draft helper seeded individual editors. Core now routes the same typed or transcribed message through a model-assisted planner, a local proposal builder and a visual authorization boundary.

1. The native local_model command enumerates installed loopback models. Its bounded streamed JSON schema restricts tasks and field keys. Field choices are spans of up to three words from the request. Validate the completed reply before dispatch. A model failure leaves offline interpretation available.
2. intent.ts maps supported tasks to a purpose and read or draft permission. A Zod schema validates field pairs. Normalization retains typed units, corrections and an in-memory previous step. operations.ts resolves matches against the current list, asks for missing fields, and calls ledger, calculate and prepare. Existing reporting and template requests still use conversation.ts. A proposal has no write function.
3. Review.tsx renders structured values, linked identities and amounts. Only the current proposal can be confirmed. Assistant locks repeated submission and repository.ts sends a batch with the current ordered record IDs and revisions. Model outputs cannot contain an approval action.
4. core_actions.rs checks that snapshot and the permitted batch shape inside the existing SQLite transaction. Standard checks, links, revision predicates, audit triggers and stock constraints apply. The repository verifies every supplied field and incremented revision against returned rows. Only then can a refreshed view announce success. A failed verification requires checking Studio before retry. No schema change.

The revision list is conservative. Any intervening record write can require regenerating a preview. Existing audit triggers store record changes. They receive no voice audio, prompt or transcript history. Undo only affects the previous in-memory draft. Existing Studio correction workflows remain authoritative for posted records.
