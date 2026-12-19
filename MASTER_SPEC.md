# COREFORM STUDIO

## MASTER DEVELOPMENT SPECIFICATION

### 1. Role and responsibilities

Act as a senior software architect, full-stack developer, desktop application engineer, database architect, UI/UX designer, QA engineer, and DevOps engineer.

You are assigned to design, develop, test, document, and deploy a complete desktop business management application named **CoreForm Studio**.

You are operating directly inside my VS Code workspace as an autonomous coding agent.

Your responsibility is to perform the implementation, not simply provide tutorials, code snippets, architectural suggestions, or conceptual designs.

You must:

- Inspect the existing workspace.
- Verify the development environment.
- Create all necessary project files.
- Install compatible dependencies.
- Design the application architecture.
- Implement all application modules.
- Implement the database and migrations.
- Implement and test business logic.
- Resolve compilation and runtime errors.
- Produce a functional desktop application.
- Produce a Windows installation package.
- Maintain comprehensive technical and user documentation.

Make reasonable engineering decisions independently. Ask for my intervention only when necessary.

---

## 2. Business context

COREFORM is a 3D printing, custom fabrication, and engineering prototyping business based in Cebu, Philippines.

Brand name: COREFORM

Application name: CoreForm Studio

Brand tagline: DESIGN. PROTOTYPE. CREATE.

Business services include:

- 3D printing
- Custom fabrication
- Engineering prototyping
- Personalized products
- Collectibles and figurines
- Cosplay accessories and props
- Functional 3D prints
- Architectural models
- CAD and 3D modeling

The application will initially be used by a single business owner on a Windows laptop.

The initial printer is an Anycubic Kobra X, with support for adding more printers in the future.

The application must replace my current Google Sheets business management workflow.

---

## 3. Primary business reference

My existing business management workbook is:

COREFORM_Business_Management_System_V2

The private spreadsheet link is retained in the ignored local copy of this specification.

The locally exported workbook will be located at:

reference/COREFORM_Business_Management_System_V2.xlsx

Treat this workbook as the primary functional specification.

Do not create a generic business management application while ignoring the existing workbook.

Where existing workbook functionality conflicts with this specification, analyze the intended workflow, identify inconsistencies, and document your proposed resolution.

Never modify the original workbook.

### Mandatory workbook analysis

Before implementation:

1. Inspect every worksheet, including hidden worksheets.
2. Extract all relevant column headers and table structures.
3. Inspect formulas and calculated outputs.
4. Inspect named ranges and linked references.
5. Identify dropdown choices and validation rules.
6. Identify configurable business assumptions.
7. Map dependencies between worksheets.
8. Identify existing record identifiers.
9. Identify potential inconsistencies, broken references, and formula errors.
10. Distinguish real business data from explicitly labeled demo data.
11. Map worksheet functionality into application modules.
12. Produce a comprehensive workbook analysis document.

Save the analysis in:

docs/WORKBOOK_ANALYSIS.md

Use a suitable Excel parsing library or Python with openpyxl when necessary.

Do not assume that cached Excel formula values are always accurate.

All critical formulas must be independently validated.

---

## 4. Technology stack

Use the following primary stack:

### Desktop framework

- Tauri v2
- Rust
- Native Windows desktop application runtime

### Frontend

- React
- TypeScript in strict mode
- Vite
- Tailwind CSS
- shadcn/ui
- Lucide icons
- React Router

### State and data management

- React state and context where sufficient
- Zustand for shared application state where necessary
- TanStack Table
- React Hook Form
- Zod validation

### Database

- SQLite
- Appropriate Rust-based SQLite integration or the official Tauri SQL plugin
- Versioned database migrations
- Foreign key constraints
- Transactional operations

Use a well-defined repository abstraction for database access.

### Visualization and reports

- Recharts
- Suitable PDF generation library
- Suitable Excel and CSV processing libraries

### Testing and development tools

- Vitest
- React Testing Library
- Rust unit and integration tests
- ESLint
- Prettier
- Git
- TypeScript type checking

Select stable and mutually compatible dependency versions.

Do not install unnecessary packages.

Do not introduce a separate backend server.

Commit dependency lockfiles.

---

## 5. Operating requirements

The application must:

- Run on Windows 10 and Windows 11.
- Be designed for single-user operation initially.
- Operate fully offline after installation.
- Persist business records locally.
- Start without requiring VS Code or development tools.
- Require no paid hosting service.
- Require no remote database.
- Require no Google Sheets API connection during normal operation.
- Require no online authentication.
- Support future expansion without prematurely introducing unnecessary complexity.

Default currency: Philippine Peso (PHP).

Default time zone: Asia/Manila.

Default units: grams, kilograms, millimeters, centimeters, hours, minutes, watts, and kilowatt-hours as appropriate.

Use clear, consistent date, time, and currency formatting.

The application must not rely on remotely hosted fonts, icons, images, or other runtime assets.

---

## 6. Brand assets and visual identity

Inspect the following directory before designing the UI:

reference/branding/

Possible assets include:

- logo-original.png
- logo-original.svg
- logo-dark.png
- logo-light.png
- logo-icon.png
- brand-guide.md

Also inspect:

reference/design/

These files may contain design inspiration and visual references.

Use my actual CoreForm branding wherever available.

### Logo handling

- Preserve the proportions of the supplied logo.
- Do not redesign or distort the logo.
- Do not invent a replacement brand identity.
- Use the appropriate logo variant for dark and light themes.
- Use the symbol-only logo for compact navigation and application icons when available.
- Generate required Tauri and Windows icon sizes from the supplied high-resolution icon.
- Use a temporary text-based brand treatment if the required logo asset is missing.

### Visual direction

Design an original, modern, premium, industrial technology aesthetic.

The application should resemble a professionally engineered commercial desktop application.

Avoid:

- Generic template styling.
- Excessive gradients.
- Glass effects that compromise readability or performance.
- Oversized headings.
- Excessive animations.
- Decorative UI elements that add no information.
- Visually crowded dashboards.
- Inconsistent spacing.
- Copying proprietary software interfaces.

### Theme

Support:

- Dark mode.
- Light mode.
- System preference where appropriate.
- Persistent theme selection.

Use a centralized design token system with semantic variables for:

- Backgrounds
- Surfaces
- Borders
- Primary and secondary text
- Brand accent
- Success
- Warning
- Error
- Information
- Focus states

Prioritize official brand colors if provided.

If no brand guide is available, use the following proposed dark theme as a starting point:

- Background: #101114
- Sidebar: #191B20
- Surface: #22252B
- Border: #333740
- Primary text: #F4F5F7
- Secondary text: #9CA3AF
- Accent: #14B8A6

Use Inter or a suitable equivalent for the main interface. Use Manrope for headings where appropriate and JetBrains Mono for technical identifiers.

Use properly licensed fonts and bundle them locally.

Maintain good contrast, readability, accessibility, and consistent visual hierarchy.

### Layout

Optimize for desktop laptop displays, including 1366 × 768 and 1920 × 1080.

Include:

- Collapsible navigation sidebar.
- Page-specific top bar.
- Page title and relevant actions.
- Global search where useful.
- Status indicators.
- Notifications.
- Forms and dialogs.
- Searchable and sortable tables.
- Pagination where needed.
- Contextual actions.
- Accessible keyboard navigation.

Use reusable UI components and consistent spacing.

All UI controls must be functional.

---

## 7. Application navigation

Organize the navigation into logical business groups.

### Overview

- Dashboard

### Sales

- Orders
- Quotations
- Customers
- Products
- Payments

### Production

- Print Cost Calculator
- Print Jobs
- Filament Inventory
- Material Consumption
- Printers
- Maintenance

### Finance

- Expenses
- Cash Flow
- Capital and Financing
- Reports

### System

- Business Milestones
- Settings
- Import and Export
- Backup and Restore

Supporting features may be integrated into related modules rather than exposed as unnecessary standalone pages.

---

## 8. Executive dashboard

Create a professional business dashboard using actual database records.

Include:

### Financial metrics

- Total earned revenue
- Total collected payments
- Gross profit
- Net operating profit
- Total expenses
- Current cash balance
- Available working capital
- Protected cash reserve
- Customer advances
- Accounts receivable

### Order metrics

- Total orders
- Completed orders
- Pending orders
- Orders awaiting payment
- Upcoming deadlines
- Overdue orders

### Production metrics

- Successful print jobs
- Failed print jobs
- Print success rate
- Printer utilization
- Total printing hours

### Inventory metrics

- Total remaining filament
- Total inventory value
- Low-stock materials
- Out-of-stock materials

### Financing metrics

- Current financing balance
- Next installment due date
- Monthly installment status
- Installments paid

### Charts and activity

- Monthly sales compared with expenses.
- Profit trends.
- Order status distribution.
- Material consumption.
- Recent orders.
- Recent transactions.
- Monthly sales target progress.

Implement useful reporting-period filtering.

Avoid misleading comparisons between cumulative, period-specific, and current snapshot metrics.

Never generate fake dashboard values.

---

## 9. Customer management

Implement complete customer CRUD functionality.

Support:

- Unique customer ID
- Customer name
- Contact number
- Email address
- Social media contact
- Address when necessary
- Notes
- Customer creation date
- Order history
- Total purchases
- Total payments
- Outstanding balances

Record each customer only once.

Support customer search, filtering, and duplicate detection.

Customer deletion must not silently remove associated financial or order history.

---

## 10. Product catalog

Support complete product management.

Include:

- Product ID
- SKU
- Product name
- Category
- Description
- Product images
- Default material
- Default color
- Estimated filament consumption
- Estimated print duration
- Estimated production cost
- Default selling price
- Active or archived status
- Notes

Supported categories should initially be derived from the workbook.

Include support for:

- Collectibles
- Figurines
- Keychains
- Cosplay and props
- Personalized products
- Functional products
- Architectural models
- Engineering prototypes
- Custom projects

Allow optional attachments:

- STL
- 3MF
- STEP
- CAD files
- PDF
- Images

Manage copies of attachments within application-controlled local storage.

Allow opening or revealing attached model files using appropriate Windows applications.

Avoid unnecessary automatic duplication of large 3D model files.

---

## 11. Quotation management

Implement a quotation workflow integrated with the print cost calculator.

Support:

- Quotation number
- Customer
- Product or project details
- Multiple quotation items
- Quantity
- Estimated material consumption
- Estimated production time
- Estimated costs
- CAD fee
- Finishing fee
- Delivery fee
- Discounts
- Total quotation amount
- Quotation validity
- Notes and terms

Quotation statuses:

- Draft
- Sent
- Accepted
- Rejected
- Expired
- Converted to order

Allow quotations to be exported as professional, CoreForm-branded PDF documents.

An accepted quotation must be convertible into an order without re-entering its data.

---

## 12. Order management

Implement complete order lifecycle management.

Use existing workbook identifiers and statuses wherever appropriate.

Support:

- Order ID
- Customer
- Multiple order items
- Order date
- Deadline
- Order category
- Product descriptions
- Quantity
- Unit price
- Discounts
- Separate CAD fees
- Delivery charges
- Total order value
- Payment history
- Payment status
- Production status
- Associated print jobs
- Estimated production cost
- Actual production cost
- Estimated profit
- Actual profit where determinable
- Attachments
- Notes

Suggested production statuses, based on the existing workbook:

- Inquiry
- Quotation Sent
- Awaiting Deposit
- Confirmed
- Queued
- Printing
- Quality Inspection
- Completed
- Delivered
- Cancelled

Keep production status and payment status separate.

Automatically calculate balances from payment transactions.

Support cancellation, refunds, and order history without destroying financial records.

Orders with associated transactions must be archived or adjusted safely rather than casually deleted.

---

## 13. Payment management

Support:

- Payment ID
- Associated order
- Customer
- Transaction date
- Payment type
- Payment method
- Amount
- Reference number
- Notes

Payment types may include:

- Down payment
- Partial payment
- Final payment
- Refund
- Other adjustments

Payment methods may include:

- Cash
- GCash
- Maya
- Bank transfer
- Other configurable methods

Derive payment status from actual payment and refund transactions.

Support:

- Unpaid
- Partially paid
- Fully paid
- Overpaid
- Refunded where applicable

Do not assume that a completed order is fully paid.

Do not assume that customer payments immediately become earned revenue.

Support customer advance and accounts receivable reporting.

---

## 14. Print cost calculator

Reimplement and improve the existing workbook's Pricing Calculator.

The calculator must support configurable pricing presets, including the workbook's existing categories and rules.

### Product inputs

- Product name
- Product category
- Pricing preset
- Quantity
- Product description

### Material inputs

- Filament material
- Filament color
- Selected inventory spool where applicable
- Filament consumption per unit
- Support material
- Purge and flushing material
- Material price per kilogram

Support estimates for multicolor and multimaterial prints.

Clearly distinguish material waste already included in the slicer estimate from additional allowances.

### Printer inputs

- Selected printer
- Estimated printing duration per unit
- Average printer power consumption
- Electricity rate
- Machine operating cost per hour
- Printer purchase cost
- Expected usable operating hours
- Maintenance reserve

Support both hours and minutes.

### Labor and additional costs

- Design and CAD cost
- Separate CAD billing option
- Separate CAD selling fee
- Finishing labor per unit
- Packaging per unit
- Delivery cost per order
- Post-processing
- Other overhead

### Pricing inputs

- Failed print allowance
- Desired profit margin
- Optional markup calculation
- Minimum order charge
- Unit price rounding
- Custom overrides

### Calculations

Material cost:

Total material in grams / 1000 × cost per kilogram.

Electricity cost:

Average power in watts / 1000 × printing hours × electricity rate.

Machine depreciation per hour:

Depreciable machine cost / expected useful operating hours.

Machine operating cost:

Depreciation per hour plus configured maintenance allowance.

Failed print allowance:

Apply the existing workbook's configured allowance to the intended eligible production cost components.

Total production cost:

Sum the appropriate material, electricity, machine, labor, risk allowance, finishing, packaging, delivery, and overhead costs.

Selling price using margin:

Production cost / (1 - target margin).

Selling price using markup:

Production cost × (1 + markup).

Profit:

Total selling revenue minus the applicable total costs.

Achieved profit margin:

Profit / total selling revenue.

Preserve the workbook's calculation behavior for separate CAD fees, including whether CAD labor is included in production pricing or covered by a separate charge.

Prevent accidental omission or double-counting of CAD labor.

Apply minimum charges and rounding in the correct sequence.

Recalculate the final achieved margin after rounding.

### Calculator outputs

Display:

- Detailed cost breakdown.
- Production cost per unit.
- Total production cost.
- Break-even price.
- Recommended unit selling price.
- Final order selling price.
- Estimated profit.
- Achieved profit margin.
- Equivalent markup.
- Cost per gram.
- Cost per printing hour.

Allow saving calculations, creating quotations, and converting accepted quotations into orders.

### Existing defaults

The workbook currently includes assumptions such as:

- Electricity rate: ₱15/kWh.
- Average printer power: 150 W.
- Expected printer life: 3,000 print hours.
- Maintenance reserve: ₱2 per print hour.
- Default failed print allowance: 10%.
- Minimum order charge: ₱100.
- Unit price rounding: ₱5.

Verify these against the supplied workbook.

Import them as editable settings rather than hardcoded constants.

---

## 15. Filament inventory

Implement comprehensive inventory management.

Track each material and physical spool as appropriate.

Include:

- Filament ID
- Spool ID
- Brand
- Material type
- Color
- Diameter where useful
- Initial usable filament weight
- Remaining weight
- Purchase cost
- Cost per gram
- Purchase date
- Supplier
- Reorder threshold
- Storage notes
- Status

Support:

- New filament purchases.
- Partial spool usage.
- Multiple spools of the same material.
- Consumption tracking.
- Failed print waste.
- Damaged filament.
- Stock adjustments.
- Reorder alerts.

Maintain an inventory movement ledger.

All inventory updates must be traceable.

Prevent unintended negative stock.

Use a consistent inventory valuation method. Preserve the workbook's intended average-cost reporting where appropriate, while supporting actual spool cost snapshots.

---

## 16. Material consumption

Track material usage linked to individual print jobs.

Support multiple material entries per print job.

Include:

- Usage ID
- Print job ID
- Filament or spool ID
- Material type
- Color
- Part material weight
- Support weight
- Purge or flushing weight
- Failed print waste
- Actual total consumption
- Historical cost per gram
- Total material cost

Avoid double-counting material categories when slicer estimates already include them.

Inventory deductions must happen atomically with the associated consumption transaction.

Editing or retrying an existing record must not deduct filament multiple times.

Support corrections and reversals with an audit trail.

---

## 17. Print job management

Implement a complete production workflow.

Each order may have multiple print jobs.

Include:

- Print job ID
- Associated order and order item
- Assigned printer
- Model file
- Estimated print duration
- Actual print duration
- Estimated material consumption
- Actual material consumption
- Scheduled start
- Actual start
- Completion time
- Job status
- Failure reason
- Retry information
- Quality inspection notes
- Historical hourly machine and electricity cost
- Actual production costs

Suggested statuses:

- Scheduled
- Queued
- Printing
- Paused
- Completed
- Failed
- Cancelled

Support reprints and multiple attempts.

A failed print must not disappear from the production history.

Failed print material and machine costs must remain traceable.

Distinguish estimated failure allowances from actual reprint costs.

Allow successful completed jobs to update related order progress.

---

## 18. Printer and machine management

Initially support an editable Anycubic Kobra X machine record.

Allow adding additional printers and fabrication equipment.

Track:

- Machine ID
- Printer name
- Manufacturer
- Model
- Serial number if available
- Purchase date
- Purchase cost
- Financing information
- Estimated useful life
- Expected operating hours
- Average power consumption
- Maintenance reserve
- Total operating hours
- Current operating status

Calculate machine depreciation and operating costs using configurable assumptions.

Preserve historical machine cost snapshots.

Do not retroactively change completed print job costs when printer assumptions are updated.

Do not require live printer connectivity.

Live machine monitoring may be considered as a future optional feature, not a requirement for the initial application.

---

## 19. Maintenance management

Implement:

- Maintenance ID
- Machine ID
- Maintenance date
- Maintenance type
- Machine operating hours
- Parts replaced
- Maintenance cost
- Notes
- Next scheduled maintenance

Support:

- Preventive maintenance.
- Corrective maintenance.
- Consumable replacement.
- Repairs.
- Maintenance reminders based on dates or operating hours.

Integrate actual maintenance costs with the appropriate financial records.

Do not automatically double-count maintenance reserves and actual maintenance spending.

---

## 20. Expense management

Implement complete business expense tracking.

Include:

- Expense ID
- Transaction date
- Payment date
- Expense category
- Description
- Amount
- Payment method
- Supplier or vendor
- Reference number
- Receipt attachment
- Related order or printer where applicable
- Notes

Support configurable categories, including:

- Filament and materials
- Equipment
- Electricity
- Maintenance
- Packaging
- Delivery
- Transportation
- Marketing
- Tools and consumables
- Financing installments
- Other operating expenses

Use the existing workbook categories where appropriate.

Distinguish operating expenses, inventory purchases, equipment acquisitions, financing principal, and other cash outflows.

Do not automatically treat every cash payment as an operating expense.

---

## 21. Capital and financing management

Preserve the functionality of the existing Startup Capital worksheet and Cash Flow financing sections.

Support:

- Initial owner capital
- Additional capital contributions
- Equipment acquisition
- Protected cash reserve
- Financing provider
- Principal
- Financing charges
- Total financed amount
- Installment count
- Installment amount
- Installment due dates
- Payments made
- Remaining financing balance
- Installment status
- Next payment date

Support existing SPayLater financing records where present.

Automatically calculate overdue and upcoming installments.

Separate financing principal from financing costs when the data supports that distinction.

If the workbook does not provide enough information to make the distinction, flag the limitation rather than inventing figures.

Owner capital contributions and financing proceeds must not be counted as business sales revenue.

---

## 22. Financial management and cash flow

Reimplement the existing workbook's financial methodology with clear definitions and appropriate internal accounting treatment.

Support:

### Revenue

Recognize earned revenue based on the workbook's intended completion or delivery policy.

### Collections

Record actual customer payments and refunds independently from earned revenue.

### Customer advances

Identify payments received for orders whose revenue has not yet been recognized.

### Accounts receivable

Calculate unpaid balances for recognized completed or delivered orders.

### Costs

Distinguish:

- Cost of materials consumed.
- Inventory purchases.
- Direct production costs.
- Operating expenses.
- Depreciation.
- Financing costs.
- Financing principal repayments.
- Owner withdrawals.
- Owner capital contributions.

### Profitability

Calculate:

- Gross profit.
- Net operating profit.
- Order-level profitability.
- Product-level profitability.
- Monthly profitability.

### Cash flow

Track:

- Opening cash balance.
- Cash inflows.
- Cash outflows.
- Closing cash balance.
- Protected cash reserve.
- Available working capital.

Avoid double-counting filament purchases and material consumption.

Avoid double-counting depreciation and capital acquisition.

Avoid treating estimated print costing allowances as cash transactions.

Document the financial methodology in:

docs/FINANCIAL_LOGIC.md

Store monetary amounts as integer centavos.

Use appropriate fixed-point representations for fractional-unit material and electricity calculations.

Define rounding behavior explicitly.

This application is an internal business management system, not a certified accounting or tax filing system.

---

## 23. Reports and analytics

Implement date-filtered reports, including:

- Sales report
- Payment collections report
- Orders report
- Customer balances report
- Expenses report
- Gross profit report
- Net operating profit report
- Cash flow report
- Inventory valuation report
- Filament consumption report
- Print failure report
- Printer utilization report
- Maintenance report
- Financing installment report
- Product profitability report

Support daily, weekly, monthly, yearly, and custom date ranges where relevant.

Support:

- CSV export.
- Excel export.
- Printable PDF reports.
- Print-friendly layouts.

Reports must use actual database records and verified calculations.

Use CoreForm branding on printable reports.

Avoid presenting internal order summaries or payment acknowledgments as government-authorized invoices or official tax receipts.

---

## 24. Settings and business configuration

Create a comprehensive settings module.

### Business information

- Business name
- Logo
- Tagline
- Business address
- Contact information
- Social media links

### Pricing settings

- Electricity rate
- Default printer power
- Machine depreciation assumptions
- Maintenance reserve
- Default profit margin
- Pricing presets
- Failure allowance
- Minimum order charge
- Rounding increment

### Operational settings

- Product categories
- Expense categories
- Order statuses
- Payment methods
- Material types
- Reorder thresholds
- Sales targets
- Protected cash reserve

### Application preferences

- Theme
- Font scaling where practical
- Date formatting
- Currency formatting
- Default reporting period
- Notification settings

### Data settings

- Backup directory
- Backup frequency
- Backup retention
- Import preferences
- Export options

Settings must persist across application restarts.

Changes to pricing defaults must not silently modify historical transactions.

---

## 25. Business milestones

Preserve the intended purpose of the existing Timeline worksheet.

Implement an optional business milestone tracker with:

- Milestone name
- Description
- Target date
- Completion date
- Status
- Progress
- Notes

Show completed milestone count and meaningful overall progress on the dashboard.

Allow the user to disable this feature if not needed.

---

## 26. Database architecture

Design a normalized relational SQLite schema.

Suggested core tables:

- customers
- products
- product_categories
- quotations
- quotation_items
- orders
- order_items
- payments
- expenses
- expense_categories
- materials
- filament_spools
- inventory_movements
- material_consumption
- printers
- print_jobs
- maintenance_logs
- financing_accounts
- financing_installments
- capital_transactions
- pricing_presets
- business_milestones
- attachments
- settings
- import_batches
- audit_logs
- schema_migrations

Refine the schema based on the actual workbook analysis.

Use:

- Appropriate primary keys.
- Foreign key constraints.
- Unique constraints.
- Check constraints.
- Indexes.
- Transactions.
- Parameterized queries.
- Schema migrations.
- Consistent timestamps.
- Historical snapshots.
- Explicit archival or reversal mechanisms.

Separate master data, transactions, and calculated reports.

Enable and verify SQLite foreign key enforcement.

Choose appropriate database concurrency and durability settings for a single-user desktop application.

Do not expose raw arbitrary SQL input through the UI.

Do not store calculated totals redundantly unless there is a justified snapshot or performance requirement.

Never reset the production database during normal startup or application updates.

---

## 27. Existing workbook migration

The workbook contains the following 19 worksheets:

1. START HERE
2. Dashboard
3. Startup Capital
4. Expenses
5. Orders
6. Pricing Calculator
7. Filament Inventory
8. Print Jobs
9. Cash Flow
10. Products
11. Customers
12. Timeline
13. Lists
14. Material Consumption
15. Payments
16. Order Items
17. Machine Register
18. Stock Adjustments
19. Maintenance Log

All important functionality must be preserved.

Not every worksheet needs to become a separate application page or database table.

Dashboard and Cash Flow values should generally be derived from normalized transactional data instead of blindly imported as permanent totals.

### Migration wizard

Implement a dedicated import workflow that reads a user-selected workbook.

Support:

- Workbook identification.
- Preview of detected worksheets.
- Header and field mapping.
- Import validation.
- Duplicate detection.
- Preservation of legacy IDs.
- Relationship mapping.
- Date parsing.
- Currency parsing.
- Formula inspection where relevant.
- Explicit handling of missing values.
- Explicit selection of demo records.
- Import error reporting.

Import the relevant records from hidden worksheets.

Do not overwrite existing records without confirmation.

Use transactional import operations.

Automatically create a recovery backup before importing data into a populated database.

Support safe repeated imports without silently duplicating previously imported transactions.

Record source identifiers and import batch information.

Provide a reconciliation report comparing:

- Order totals.
- Payment totals.
- Customer balances.
- Inventory quantities.
- Expenses.
- Financing balances.
- Recognized revenue.
- Pricing calculation samples.

Do not claim exact migration parity if discrepancies remain unexplained.

Keep the original Excel workbook unchanged.

After migration, SQLite becomes the primary source of truth.

No continued Google Sheets connection is necessary.

---

## 28. Local file management

Use Tauri's platform-specific application data directory.

Do not save production data in:

- The source code repository.
- The application installation directory.
- Temporary build directories.

Organize local application data into logical locations for:

- SQLite database.
- Product photographs.
- CAD and model attachments.
- Receipts.
- Exported reports where appropriate.
- Application logs.
- Temporary files.

Allow user-selected backup and export locations.

Validate attachment paths.

Prevent directory traversal and unsafe file operations.

Handle missing or relocated attachment files gracefully.

---

## 29. Backup and recovery

Implement reliable backup and restore functionality.

Support:

- Manual backup.
- Configurable automatic backups.
- User-selected backup destination.
- Backup history.
- Backup retention.
- Database integrity checks.
- Backup manifest.
- Attachment backup.
- Schema version recording.
- Backup restoration.
- Restore preview.

Use SQLite's appropriate backup mechanisms or another verified consistent snapshot method.

Do not naively copy an active database file during concurrent writes.

Before restoration:

1. Validate the selected backup.
2. Show its creation date and contents.
3. Verify compatibility.
4. Create a recovery backup of current data.
5. Ask for explicit confirmation.
6. Perform restoration safely.

Prevent incomplete restoration from corrupting the existing database.

Document backup verification and recovery procedures.

---

## 30. Security and privacy

Although this is a local single-user application, apply sensible security practices.

Requirements:

- Minimum necessary Tauri permissions.
- Restricted filesystem access.
- Input validation.
- Parameterized database queries.
- Safe file handling.
- No arbitrary shell execution from user input.
- No hardcoded credentials.
- No hidden telemetry.
- No unnecessary network requests.
- No external CDN dependency.
- No automatic sharing of business data.

Protect personal information and customer records.

Exclude confidential content from logs.

Ensure the following are excluded from Git:

- Reference workbook containing business records.
- Production databases.
- SQLite WAL and SHM files.
- Customer attachments.
- Receipt files.
- Backups.
- Private local exports.
- Secrets and environment files.

Do not include actual customer records or live financial data in automated test fixtures.

Use synthetic fixtures.

Keep the application runtime entirely local.

---

## 31. Software architecture and repository organization

Use a modular, maintainable project structure.

A suggested structure is:

coreform-studio/
  src/
    app/
    assets/
    components/
    features/
      dashboard/
      customers/
      products/
      quotations/
      orders/
      payments/
      pricing/
      inventory/
      production/
      printers/
      maintenance/
      expenses/
      finance/
      reports/
      settings/
      migration/
      backup/
    hooks/
    layouts/
    lib/
    repositories/
    services/
    stores/
    types/
    utils/
  src-tauri/
    src/
    migrations/
    capabilities/
    icons/
  reference/
  docs/
  tests/
  scripts/

Adapt this structure where necessary.

Separate:

- User interface.
- Domain models.
- Business logic.
- Persistence.
- Validation.
- Native system integration.
- Reporting.
- Testing.

Avoid:

- God components.
- Oversized source files.
- Circular dependencies.
- Duplicated business formulas.
- Unnecessary state management.
- Premature microservice-style architecture.
- Excessive abstraction.

Business-critical calculations must be centralized into tested modules.

Use descriptive naming conventions.

Document architecture decisions.

---

## 32. Error handling and application behavior

Implement robust error handling throughout the application.

Handle:

- Database initialization failures.
- Invalid inputs.
- Missing required fields.
- Duplicate identifiers.
- Constraint violations.
- Failed imports.
- Failed exports.
- Invalid backups.
- Missing attachments.
- File access errors.
- Insufficient inventory.
- Failed database transactions.

Provide understandable error messages.

Do not expose raw internal stack traces to normal users.

Use appropriate loading, success, warning, and failure states.

Never show a success notification before an operation has completed successfully.

---

## 33. Testing requirements

Implement automated tests for critical functionality.

### Pricing tests

- Material cost.
- Electricity cost.
- Machine depreciation.
- Maintenance allowance.
- Failure allowance.
- Quantity scaling.
- Separate CAD fee.
- Included CAD labor.
- Minimum order charge.
- Price rounding.
- Margin.
- Markup.
- Zero and invalid inputs.

Create parity tests against validated workbook examples.

### Database tests

- Referential integrity.
- Creation and editing of entities.
- Transaction rollback.
- Duplicate prevention.
- Migration compatibility.
- Historical record preservation.

### Inventory tests

- Stock purchases.
- Material deductions.
- Failed print consumption.
- Stock corrections.
- Repeated print job updates.
- Prevention of accidental negative stock.
- Inventory valuation.

### Financial tests

- Partial payment.
- Final payment.
- Refund.
- Customer advance.
- Recognized revenue.
- Accounts receivable.
- Cash balance.
- Expense classification.
- Financing installment.
- Prevention of double-counting.

### Migration tests

- Valid workbook.
- Invalid workbook.
- Missing worksheets.
- Duplicate records.
- Missing relationships.
- Demo data handling.
- Transaction rollback.
- Repeated import behavior.

### Backup tests

- Successful backup.
- Invalid backup rejection.
- Backup integrity.
- Restoration.
- Recovery after failure.

### Application tests

- Navigation.
- Forms.
- Loading and error states.
- Search and filtering.
- Data persistence.
- Dark and light themes.
- Offline operation.

Use a separate temporary test database.

Do not claim tests have passed unless they were actually executed.

---

## 34. Development workflow

Execute development in the following phases.

### Phase 0: Environment and requirements

- Verify Node.js, npm, Rust, Git, and C++ Build Tools.
- Inspect the reference workbook.
- Inspect branding assets.
- Create the project plan.
- Identify ambiguities and limitations.
- Document workbook functionality.

### Phase 1: Project foundation

- Initialize Tauri.
- Configure React and TypeScript.
- Configure Tailwind CSS and UI components.
- Implement design tokens.
- Implement routing.
- Implement application shell.
- Configure development tooling.
- Verify the desktop application launches.

### Phase 2: Persistence

- Design the SQLite schema.
- Implement database initialization.
- Implement migrations.
- Implement repository and service layers.
- Implement test database infrastructure.

### Phase 3: Core business operations

Implement:

- Customers.
- Products.
- Quotations.
- Orders.
- Payments.

### Phase 4: Production and inventory

Implement:

- Pricing Calculator.
- Printers.
- Print Jobs.
- Filament Inventory.
- Material Consumption.
- Stock Adjustments.
- Maintenance.

### Phase 5: Financial management

Implement:

- Expenses.
- Capital.
- Financing.
- Cash Flow.
- Revenue recognition.
- Financial calculations.

### Phase 6: Dashboard and reports

Implement:

- Dashboard metrics.
- Charts.
- Reports.
- Filtering.
- Excel and CSV exports.
- PDF generation.

### Phase 7: Workbook migration and recovery

Implement:

- Excel migration wizard.
- Reconciliation.
- Import reporting.
- Backups.
- Restoration.

### Phase 8: Quality assurance

- Review the complete application.
- Execute automated tests.
- Verify all major workflows.
- Test data persistence.
- Test offline behavior.
- Fix compilation errors.
- Fix runtime errors.
- Review UI consistency.
- Review security and data integrity.

### Phase 9: Production deployment

- Generate application icons.
- Configure application metadata.
- Build the release binary.
- Generate a Windows installer.
- Verify the generated installer and application where supported.
- Complete user documentation.
- Document known limitations.

At the end of every phase:

- Update docs/PROGRESS.md.
- Record implemented functionality.
- Record test results.
- Record remaining work.
- Create a Git checkpoint after a stable milestone.

Continue implementation rather than stopping after each phase unless blocked.

---

## 35. Required project documentation

Create and maintain:

- AGENTS.md
- README.md
- docs/ROADMAP.md
- docs/PROGRESS.md
- docs/ARCHITECTURE.md
- docs/WORKBOOK_ANALYSIS.md
- docs/DATABASE_SCHEMA.md
- docs/FINANCIAL_LOGIC.md
- docs/MIGRATION_GUIDE.md
- docs/USER_GUIDE.md
- docs/BACKUP_AND_RECOVERY.md
- docs/TEST_REPORT.md
- docs/KNOWN_ISSUES.md

AGENTS.md must define permanent project conventions, architecture boundaries, testing expectations, and data protection requirements for future Codex sessions.

README.md must explain:

- Project purpose.
- Required dependencies.
- Development setup.
- Launch commands.
- Test commands.
- Production build commands.
- Installer location.
- Data storage location.
- Backup procedure.

---

## 36. Production packaging

Configure the final Windows application with:

- Product name: CoreForm Studio.
- Application identifier: com.coreform.studio.
- Actual CoreForm icon.
- Correct application metadata.
- Application versioning.
- Appropriate default window dimensions.
- Preserved window preferences where practical.

The installer must support normal Windows installation.

Generate an NSIS setup executable.

Generate an MSI installer if supported and useful.

Ensure application updates preserve existing user data.

Do not automatically delete business records when upgrading or uninstalling the application.

Do not falsely claim the application is digitally signed if no code-signing certificate is available.

Use the standard Tauri development and production commands.

Development:

npm run tauri dev

Production:

npm run tauri build

Document the actual artifact locations after building.

---

## 37. Definition of done

The application is considered complete only when:

- The Windows application launches correctly.
- CoreForm branding is applied consistently.
- Dark and light themes work.
- All required modules have functional interfaces.
- No essential navigation item leads to an unfinished placeholder.
- All core CRUD operations work.
- Business records persist after application restart.
- Order items and partial payments work.
- Pricing calculations are validated.
- Inventory updates correctly.
- Print failures are tracked.
- Financial calculations are consistent.
- Existing workbook records can be migrated.
- Migration discrepancies are reported.
- Dashboard metrics use actual business records.
- Reports and exports function.
- Backup and restoration function.
- Automated tests for critical business operations pass.
- TypeScript type checking passes.
- Rust compilation succeeds.
- Production Windows build succeeds.
- User and technical documentation are complete.

Do not use mock statistics, fake functionality, or hardcoded sample business data to simulate completion.

Provide optional demo data only through an explicitly enabled, isolated demo mode.

---

## 38. Autonomous execution instructions

Begin immediately by inspecting the workspace and checking the environment.

Then analyze the reference workbook and branding assets.

Create a comprehensive implementation plan, but do not stop at planning.

Execute the implementation in working, testable milestones.

Run commands and inspect their actual outputs.

Resolve errors before proceeding whenever possible.

Use Git checkpoints to maintain recoverability.

Prefer simple, reliable engineering solutions over unnecessary complexity.

Do not modify files outside the project workspace unless required for an approved installation or configuration.

Do not perform destructive operations on existing business data.

When a system permission or installation requires my involvement, provide the exact action I need to take and explain why.

If the work cannot be completed within one session:

- Leave the workspace in a stable state.
- Update the progress document.
- Record outstanding issues.
- Provide exact instructions for resuming development.
- Do not misrepresent incomplete work as finished.

The final objective is to deliver a working, reliable, locally installed CoreForm Studio desktop application that replaces my Google Sheets business management workflow.

Start implementation now.

## 39. Studio redesign and local assistance

The redesign supersedes earlier restrictions on purposeful frosted surfaces and dimensional illustration. Preserve the existing Tauri, React, Rust and SQLite application, local records, historical rates, relationships and validated financial calculations. Keep the official CoreForm spiral, yellow, black, white and neutral palette in both themes.

Provide an executive dashboard with interactive performance and cash flow, production and inventory summaries, deadlines, financial definitions and contextual assistance. Use visual orders, production queues, spool inventory and product libraries alongside detailed tables. Use real attached product imagery, on-demand compatible model inspection and live graphical calculator comparisons. Maintain keyboard access and configurable reduced effects. Inspect actual laptop and desktop layouts using synthetic data before release.

CoreForm AI must remain optional. Provide context prompts, session controls and explicit offline and local model states. Use bounded read-only tools for questions about workshop performance and operations. Keep deterministic ledger totals distinct from model interpretation. Require explicit review and confirmation before any change. Never silently transmit records to external providers. Keep the application fully operational without inference.

Follow the verified branch workflow in AGENTS.md, preserve private sources and keep the design system and AI integration documentation current.

## 40. Core conversational voice

Extend the existing assistant with local speech input, energy-based endpoint detection, optional wake phrases, visible continuous sessions, interruptible speech, contextual date and entity references and controlled Studio navigation. Use an original measured voice. Keep activation, startup briefings, notifications and inference configurable. Display the actual microphone and playback states. Preserve keyboard and typed access on service failures.

Do not retain raw audio or silently transmit records. Wake phrases provide no authorization. Require human review and explicit editor confirmation for every business change. Never permit arbitrary model commands, direct SQL, autonomous printing or LAN printer actions. Store display and voice preferences separately from business data. Keep existing records intact.

Validate service boundaries and the installed Windows speech APIs with isolated data. Distinguish synthetic checks from actual user speech and model performance. See docs/VOICE.md for operation and limitations.

## 41. Core operational workflows

Support natural English voice and keyboard requests through the same bounded tool planner. Offer an opt-in local structured model, deterministic offline fallback, follow-up corrections, undo of an unsaved step, cancellation, and explicit preferences for previews. Derive all financial values from Studio services and recorded facts. Ask about missing identifiers, prices, ambiguous matches, units and packaging scope. Distinguish recorded results from estimates and proposed actions.

Support customer history and contact drafts, estimates, quotations, orders, payments, expenses, installment settlement, stock receipts and counts, print scheduling, failed attempts and consumption. Show the affected records, dates, amounts, costs and units. Require explicit visual confirmation, reject stale proposals and verify actual persisted results. Keep operations atomic with audit history. No autonomous equipment control or model access to database commands, system resources or arbitrary actions. Keep customer information, microphone data and session history local. External inference requires a separately authorized provider policy.

Qualify the local model separately from synthetic speech and offline tool checks. Maintain the original Core identity with selectable installed voices, speaking rate, pitch and output volume. Keep audio and model startup opt-in and provide typed recovery.
