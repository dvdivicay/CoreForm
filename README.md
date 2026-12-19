# CoreForm Studio

Local Windows workshop manager for quotations, 3D printing, inventory and business reporting. Version 0.4.0 is a preview. Keep using the original workbook until reconciliation, acceptance testing and recovery verification are complete.

See the [design system](docs/DESIGN_SYSTEM.md) and [optional local assistant](docs/AI_INTEGRATION.md). Use `npm run test:layout` with Chrome installed for browser checks using synthetic records.

See [Core Voice Intelligence](docs/VOICE.md) for microphone consent, speech settings and test coverage. Voice and local inference are opt-in. On the prepared workstation, run `powershell.exe -NoProfile -File scripts/start-core-local.ps1` from this directory to start the optional portable runtime. In Ask, expand the provider selector, choose Find local models and select core-qa. Keep the terminal open and press Ctrl+C to stop the runtime. The script uses existing local files and does not download a model. Other installations can use an existing local Ollama model.

## Development

Install Node with npm, Rust stable x64 MSVC, Visual Studio C++ Build Tools with a Windows SDK and WebView2. This workspace used Node 26.15, npm 11.21, Rust 1.100.1, MSVC 14.44 and the 22621 SDK. Use npm.cmd on PowerShell if script policy blocks npm.ps1.

- Restore dependencies with `npm ci`. Cargo resolves its locked dependencies during compilation.
- Run `npm run tauri dev` from the repository root. The web-only Vite server has no database bridge.
- Run `npm test`, `npm run lint`, `npm run build` and `cargo test --manifest-path src-tauri/Cargo.toml`.
- The Windows speech build uses the x64 .NET Framework 4 compiler and System.Speech. After the Rust tests, run `npm run test:voice` with Chrome and the US English speech components installed. It uses synthetic audio only.
- Build with `npm run tauri build`. Look in src-tauri/target/release for coreform-studio.exe and bundle/nsis for setup. No signing certificate is configured.
- Optional workbook audit uses Python with openpyxl installed into .localtools. Run `python scripts/audit.py` on the expected V2 export only. Review the output for private metadata before committing changes.

## Data

Windows stores studio.sqlite in %LOCALAPPDATA%\com.coreform.studio. Recovery → Create backup creates a validated snapshot including files. Keep a separate private copy. Read [recovery](docs/BACKUP_AND_RECOVERY.md), [migration](docs/MIGRATION_GUIDE.md), [user guide](docs/USER_GUIDE.md) and [limitations](docs/KNOWN_ISSUES.md) before entering records. Never sync or replace a live database.
