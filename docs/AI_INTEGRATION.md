# CoreForm AI

## Operating modes

Open **Ask** or **CoreForm AI**. Offline lookup is the default. It matches supported questions to local tools without a model. Ask about this month's profit, overdue orders, low stock, weekly usage or production costs. Choose a product or order under draft context for templates. Review draft opens the quotation editor. Confirm customer, quantities, price and terms there. Saving is a separate action. Messages remain drafts. Reviewed operations can be saved using the separate confirmation button.

For optional inference, run a trusted local Ollama installation with a compatible installed model supporting structured output. Expand the mode selector, use **Find local models** and choose a model. The application does not install a runtime, pull models, read API keys or configure a cloud account. Selecting offline lookup disables inference. An unavailable model falls back to labeled offline lookup. An explicit provider choice persists in local voice preferences. Return to Offline lookup to turn it off.

## Data boundary

src/providers.ts defines the provider contract. The local_model Tauri command calls the fixed IPv4 loopback endpoint on port 11434. It checks the installed tag list, filters cloud names, remote metadata and empty models, disables proxies and redirects and limits response size to 1 MiB. No frontend URL is accepted. The model receives the submitted text or recognized transcript, allowed task names and generic status suggestions. A question may itself contain private text. Only use a trusted runtime that operates locally and review its logging settings.

Only validated task and priority choices and supported fields from the request can return. The model cannot authorize a save, provide computed totals or issue arbitrary commands. The assistant labels templates, offline lookups and model selections separately. Responses and drafts use local code and the same ledger as the reports. The panel stores messages in memory. Closing preserves the session unless Clear on close is selected. Clearing, refreshing records or quitting discards it. Clearing invalidates pending replies but cannot erase independent runtime logs.

Core adds optional [voice interaction](VOICE.md). The assistant retains local context for filters, named records, selected results and recent financial periods. The model receives no transcript history. Its structured answer streams over loopback and is checked before use. The app speaks the validated answer in chunks. Model prose never enters financial responses.

## Scope and checks

- Period totals default to month to date. Usage defaults to Monday through today. Sales depend on recognition. Collections use payment dates. Product rankings allocate order value proportionally to linked lines. Unlinked items can leave revenue unallocated.
- Stock, open orders, balances and installment lists reflect current records. An order deadline is separate from any agreed collection date.
- Rule-based prompts flag low stock, overdue work, outstanding recognized balances, installments due and two or more failures this month. Hourly cost alerts compare finished and failed jobs having durations, with two samples per month and a rise over 20 percent. A drop of five percentage points in overall gross margin also prompts review. Both compare month to date with the previous month. These are review heuristics, not audited conclusions.
- Use Reports to verify the date range or an ambiguous interpretation. Templates require a recorded price for quotes. Corrections change pending values only. Studio does not make autonomous changes.

Run `npm test` for ledger answers, review gating and unavailable states. Rust tests exercise the loopback protocol with an ephemeral fake service, including invalid selections and invented numeric output. To validate a real model separately, use synthetic data, select the model, compare an answer against Reports, stop the runtime and confirm offline fallback.

## Structured planning in 0.4

The local selector now accepts an optional active task label and returns a task, an allowed priority and grounded field pairs. The input contains the current request, generic studio signals and the active task label. No database rows, full conversation or audio are sent. Validate selections against the request, then resolve business identities and calculate results locally. The model can suggest a draft. Only a visual confirmation in Studio can post it.

The QA setup uses a portable Ollama runtime with a separate model directory and an isolated local port. The optional ignored Rust test local_workflows uses only synthetic requests. The regular application expects a user-enabled Ollama service on 127.0.0.1 port 11434. Choose Find local models in Ask and explicitly select a model. No runtime is started by Studio. External providers remain outside the local-only workspace policy.
