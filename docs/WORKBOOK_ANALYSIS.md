# Workbook analysis

V2 local export. No row contents reproduced. External links 0

## Defined names

- TotalFinancing → 'Startup Capital'!$B$14

- Installment → 'Startup Capital'!$B$10

- MatList → 'Pricing Calculator'!$J$15:$J$22

- RM → Dashboard!$G$4

- ProtectedReserve → 'Startup Capital'!$B$7

- OpeningCash → 'Startup Capital'!$B$6

- FinPaid → 'Cash Flow'!$C$47

- PrinterWatts → 'Pricing Calculator'!$K$26

- ElecRate → 'Pricing Calculator'!$K$25

- FirstDueDate → 'Startup Capital'!$B$16

- StartupEnd → 'Startup Capital'!$B$19

- InstallmentCount → 'Startup Capital'!$B$11

- UsefulLife → 'Startup Capital'!$B$17

- HourlyRunCost → 'Pricing Calculator'!$K$32

- MachineRate → 'Pricing Calculator'!$K$30

- RMEnd → Dashboard!$H$4

- FinBalance → 'Cash Flow'!$C$50

- PrinterLifeHours → 'Pricing Calculator'!$K$28

- CFMonths → 'Cash Flow'!$C$7:$N$7

- DefaultFail → 'Pricing Calculator'!$K$33

- FinPaidCount → 'Cash Flow'!$C$48

- FinFees → 'Startup Capital'!$B$13

- MatPrice → 'Pricing Calculator'!$K$15:$K$22

- BooksThrough → 'Cash Flow'!$J$5

- PrinterPurchaseDate → 'Startup Capital'!$B$15

- SalesTarget → 'Startup Capital'!$B$18

## START HERE → Guide

visible, A1:E82

Fields — A COREFORM | SIMPLE BUSINESS MANAGEMENT — START HERE

Inputs by sheet — 

0 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

## Dashboard → Derived dashboard

visible, A1:T123

Fields — A COREFORM | EXECUTIVE DASHBOARD — DEMO DATA

- C4 list  'Cash Flow'!$C$7:$N$7 

Inputs by sheet — Expenses, Orders, Filament Inventory, Print Jobs, Cash Flow, Products, Timeline, Lists, Order Items

174 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

## Startup Capital → Capital and financing

hidden, A1:S51

- tblAssets A24:S51

Fields — A Asset ID, B Date, C Item, D Category, E Description, F Supplier, G Purchase Price, H Payment Method, I Financing Type, J Installment Amount, K Number of Installments, L Total Financing Amount, M Installments Paid, N Remaining Balance, O Cash Outlay, P Warranty, Q Purchase Status, R Notes, S Data Tag

- G25:G51 J25:K51 decimal greaterThanOrEqual 0.0 

- I25:I51 list  Lists!$S$2:$S$5 

- H25:H51 list  Lists!$B$2:$B$9 

- D25:D51 list  Lists!$R$2:$R$10 

- Q25:Q51 list  Lists!$T$2:$T$6 

- B25:B51 date greaterThan 36526.0 

Inputs by sheet — Dashboard, Startup Capital, Expenses, Filament Inventory

139 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

## Expenses → Expense ledger

visible, A1:Z302

- tblExpenses A5:R302

Fields — A Transaction Date, B Expense ID, C Expense Category, D Description, E Supplier, F Amount, G Payment Method, H Cash or Credit, I Recurring or One-Time, J Receipt Reference, K Linked Asset ID, L Notes, M Month, N Week Start, O Cash Flow Line, P PL Treatment, Q Data Tag, R Actual Paid Date, S EXPENSE SUMMARY (automatic), Y Expense Data Check, Z Effective Paid Date

- C6:C302 list  Lists!$A$2:$A$15 

- F6:F302 decimal greaterThanOrEqual 0.0 

- H6:H302 list  Lists!$C$2:$C$3 

- G6:G302 list  Lists!$B$2:$B$9 

- I6:I302 list  Lists!$D$2:$D$3 

- A6:A302 date greaterThan 36526.0 

Inputs by sheet — Expenses, Lists

1269 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

7 rows with key, 0 with demo markers. Review unmarked records individually.

## Orders → Sales

visible, A1:AW205

- tblOrders A5:AW205

Fields — A Order ID, B Order Date, C Customer Name, D Contact Information, E Product Name, F Product Category, G Material, H Color, I Filament Consumption (grams), J Estimated Print Duration (hrs), K Quantity, L Unit Selling Price, M Total Order Amount, N Deposit Received, O Final Payment Received, P Final Payment Date, Q Remaining Balance, R Production Status, S Payment Status, T Delivery Date, U Delivery Method, V Actual Production Cost, W Actual Order Profit, X Customer Feedback, Y Notes, Z Revenue Recognized, AA Revenue Date, AB Customer Advance, AC Paid-in-Full Sale, AD Deposit Portion, AE Actual Filament Used (g), AF Material Variance (g), AG Data Tag, AH Completion Date, AI CAD Labor Cost, AJ Finishing Labor Cost, AK Packaging Cost, AL Delivery Cost, AM Other Direct Cost, AN Cash Received as of Report, AO Order Data Check, AP Item Count, AQ Customer ID, AR Total Credit Notes, AS Net Earned Revenue, AT Credits as of Report, AU Cancellation / Failure Date, AV Receivables as of Report, AW Advances as of Report

- G6:G205 list  Lists!$G$2:$G$9 

- R6:R205 list  Lists!$E$2:$E$12 

- U6:U205 list  Lists!$I$2:$I$9 

- I6:L205 decimal greaterThanOrEqual 0.0 

- H6:H205 list  Lists!$H$2:$H$12 

- E6:E205 list  #REF! 

- B6:B205 T6:T205 date greaterThan 36526.0 

Inputs by sheet — Print Jobs, Products, Customers, Payments, Order Items

4195 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

2 rows with key, 2 with demo markers. Review unmarked records individually.

## Pricing Calculator → Estimates

visible, A1:T41

Fields — A COREFORM  |  3D PRINTING PRICING CALCULATOR

- C22 list  Lists!$K$2:$K$3 

- C28:C29 decimal  0.0 0.95

- C8 K37:K41 list  Lists!$X$2:$X$6 

- C12 list  Lists!$H$2:$H$12 

- C13:C14 decimal greaterThanOrEqual 0.0 

- C7 list  Lists!$F$2:$F$10 

- C11 list  Lists!$G$2:$G$9 

- C16 decimal greaterThanOrEqual 0.01 

- C9 decimal greaterThanOrEqual 1.0 

Inputs by sheet — Lists

78 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

## Filament Inventory → Spools and purchases

visible, A1:AD105

- tblInventory A5:T55

- tblFilamentLog V5:AD105

Fields — A Filament ID, B Material Type, C Brand, D Color, E Initial Weight (g), F Initial Cost, G Purchased Weight (g), H Purchase Price, I Total Available Weight (g), J Used Weight (g), K Remaining Weight (g), L Cost per Gram, M Inventory Value, N Supplier, O Purchase Date, P Storage Location, Q Moisture/Drying Status, R Reorder Level (g), S Reorder Alert, T Data Tag, V Purchase Date, W Log ID, X Filament ID, Y Weight Purchased (g), Z Total Cost, AA Supplier, AB Expense ID Ref, AC Notes, AD Data Tag

- B6:B55 list  Lists!$G$2:$G$9 

- X6:X105 list  'Filament Inventory'!$A$6:$A$55 

- E6:F55 R6:R55 Y6:Z105 decimal greaterThanOrEqual 0.0 

- Q6:Q55 list  Lists!$V$2:$V$6 

- D6:D55 list  Lists!$H$2:$H$12 

- O6:O55 V6:V105 date greaterThan 36526.0 

Inputs by sheet — Filament Inventory, Material Consumption, Stock Adjustments

396 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

6 rows with key, 2 with demo markers. Review unmarked records individually.

## Print Jobs → Production

visible, A1:AN305

- tblJobs A5:AD305

Fields — A Job ID, B Order ID, C Product, D Filament ID, E Material, F Color, G Filament Weight (g), H Estimated Print Time (hrs), I Actual Print Time (hrs), J Print Start, K Print Completion, L Printer, M Print Status, N Success or Failure, O Failure Reason, P Material Wasted (g), Q Reprint Required, R Quality Inspection, S Notes, T Inventory Deduction (g), U ID Check, V Cost per Gram, W Job Material Cost, X Machine and Power Cost, Y Total Job Cost, Z Job Date, AA Data Tag, AB Hourly Run Cost Snapshot, AC Job Data Check, AD Suggested Hourly Rate, AF PRODUCTION SUMMARY (all records)

- O6:O305 list  Lists!$M$2:$M$14 

- M6:M305 list  Lists!$J$2:$J$6 

- B6:B305 list  Orders!$A$6:$A$205 

- H6:H305 decimal greaterThanOrEqual 0.0 

- Q6:Q305 list  Lists!$K$2:$K$3 

- R6:R305 list  Lists!$L$2:$L$5 

Inputs by sheet — Orders, Filament Inventory, Print Jobs, Cash Flow, Material Consumption

5183 formulas, 300 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

4 rows with key, 4 with demo markers. Review unmarked records individually.

## Cash Flow → Derived treasury

visible, A1:O68

Fields — A COREFORM  |  CASH FLOW, MONTHLY P&L & FINANCING

Inputs by sheet — Expenses, Orders, Filament Inventory, Print Jobs

514 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

## Products → Catalog

visible, A1:U65

- tblProducts A5:U65

Fields — A Product ID, B Product Name, C Category, D Material, E Color, F Average Filament Consumption (g), G Average Printing Hours, H Finishing and Packaging per Unit, I Production Cost, J Selling Price, K Profit Per Unit, L Profit Margin, M Sales Quantity, N Total Revenue, O Total Profit, P Actual Margin, Q Product Status, R Profit Rank, S Sort Key Qty, T Sort Key Profit, U Data Tag

- Q6:Q65 list  Lists!$U$2:$U$5 

- D6:D65 list  Lists!$G$2:$G$9 

- C6:C65 list  Lists!$F$2:$F$10 

- F6:H65 J6:J65 decimal greaterThanOrEqual 0.0 

- E6:E65 list  Lists!$H$2:$H$12 

Inputs by sheet — Orders, Order Items

598 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

19 rows with key, 2 with demo markers. Review unmarked records individually.

## Customers → Contacts

visible, A1:M155

- tblCustomers A5:M155

Fields — A Customer ID, B Customer Name, C Contact Number, D Email, E Customer Type, F Location, G First Order Date, H Total Orders, I Total Purchases, J Outstanding Balance, K Customer Feedback, L Notes, M Data Tag

- E6:E155 list  #REF! 

Inputs by sheet — Orders

598 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

2 rows with key, 2 with demo markers. Review unmarked records individually.

## Timeline → Milestones

hidden, A1:AS64

- tblTimeline A8:N53

Fields — A Task ID, B Phase, C Task Description, D Category, E Start Date, F Deadline, G Priority, H Status, I Completion Percentage, J Budget, K Actual Expense, L Dependencies, M Notes, N Schedule Flag

- D9:D53 list  Lists!$W$2:$W$10 

- I9:I53 decimal  0.0 1.0

- B9:B53 list  Lists!$Y$2:$Y$8 

- J9:K53 decimal greaterThanOrEqual 0.0 

- G9:G53 list  Lists!$P$2:$P$4 

- H9:H53 list  Lists!$O$2:$O$6 

- E9:F53 date greaterThan 36526.0 

Inputs by sheet — Timeline, Lists

158 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

32 rows with key, 0 with demo markers. Review unmarked records individually.

## Lists → Configuration

hidden, A1:AA32

Fields — A Expense Categories, B Payment Methods, C Cash or Credit, D Recurrence, E Order Statuses, F Product Categories, G Materials, H Colors, I Delivery Methods, J Print Statuses, K Yes No, L Quality Inspection, M Failure Reasons, N Customer Types, O Task Statuses, P Priorities, Q Verification, R Asset Categories, S Financing Types, T Purchase Statuses, U Product Statuses, V Drying Statuses, W Task Categories, X Pricing Presets, Y Phases, Z Ratings, AA Frequencies

- Expense Categories / Filament / Electricity / Packaging / Consumables / Printer Maintenance / Replacement Parts / Tools / Marketing / Delivery / Internet / Software / Financing Installments / Business Registration / Other Expenses / These lists feed every dropdown in the workbook. To add an option, INSERT a cell inside the list (not below the last item) so the dropdown range grows automatically.

- Payment Methods / Cash / GCash / Maya / Bank Transfer / Debit Card / Credit Card / SPayLater / Other

- Cash or Credit / Cash / Credit

- Recurrence / One-Time / Recurring

- Order Statuses / Inquiry / Quotation Sent / Awaiting Deposit / Confirmed / Queued / Printing / Quality Inspection / Completed / Delivered / Cancelled / Failed

- Product Categories / Keychains / Phone Stands / Desk Organizers / Headphone Stands / Electronics Enclosures / Mechanical Brackets / Robotics Components / Engineering Prototypes / Customized Products

- Materials / PLA / PLA+ / PETG / TPU / ABS / ASA / PLA-CF / PETG-CF

- Colors / Black / White / Yellow / Gray / Red / Blue / Green / Orange / Clear / Multi-color / Other

- Delivery Methods / Pickup / Lalamove / Grab Express / Maxim / J&T Express / LBC / Own Delivery / Other

- Print Statuses / Queued / Printing / Completed / Failed / Cancelled

- Yes No / Yes / No

- Quality Inspection / Pending / Passed / Passed - Minor Defect / Rejected

- Failure Reasons / Bed adhesion / Warping / Stringing / Layer shift / Clog / under-extrusion / Filament runout / Filament tangle / Power interruption / Spaghetti / detached / Support failure / Wrong slicer settings / Moist filament / Other

- Customer Types / Individual / Student / Engineer / Hobbyist / Small Business / Corporate

- Task Statuses / Not Started / In Progress / Completed / Delayed / On Hold

- Priorities / High / Medium / Low

- Verification / Pending / Verified / Missing / Not Applicable

- Asset Categories / 3D Printer / Filament / Tools / Accessories / Packaging / Consumables / Marketing / Business Setup / Other

- Financing Types / Cash / Installment (SPayLater) / Credit Card / Other Financing

- Purchase Statuses / Planned / Ordered / Purchased / Received / Cancelled

- Product Statuses / Active / In Development / Paused / Discontinued

- Drying Statuses / Sealed / Dry - Ready / Needs Drying / Drying / Moist / Old

- Task Categories / Branding / Marketing / Finance / Equipment / Production / Product Development / Sales / Operations / Review

- Pricing Presets / Decorative products / Personalized products / Engineering components / Custom prototypes / Small-batch production

- Phases / Pre-Launch / Month 1 / Month 2 / Month 3 / Month 4 / Month 5 / Month 6

- Ratings / 1.0 / 2.0 / 3.0 / 4.0 / 5.0

- Frequencies / Per order / Per purchase / Per job / Monthly / One-time / As needed / Annual

Inputs by sheet — 

0 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

## Material Consumption → Usage ledger

visible, A1:M1000

Fields — A Usage ID, B Job ID, C Filament ID, D Part grams, E Waste grams, F Cost per gram (snapshot), G Posted grams, H Material cost, I Validation, J Notes, K Suggested Cost per Gram, L Job Date, M Waste Cost

Inputs by sheet — Filament Inventory, Print Jobs

5994 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

6 rows with key, 6 with demo markers. Review unmarked records individually.

## Payments → Collections

visible, A1:J1000

Fields — A Payment ID, B Order ID, C Payment date, D Type, E Amount (positive), F Method, G Reference, H Net cash, I Validation, J Notes

Inputs by sheet — Orders

1998 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

5 rows with key, 5 with demo markers. Review unmarked records individually.

## Order Items → Sales lines

hidden, A1:N1000

Fields — A Item ID, B Order ID, C Product ID, D Description, E Quantity, F Unit price, G Line total, H Validation, I Earned Revenue, J Earned Quantity, K Allocated Order Profit, L Order Revenue Date, M Product Category, N Product Name

Inputs by sheet — Orders, Products

7992 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

4 rows with key, 4 with demo markers. Review unmarked records individually.

## Machine Register → Equipment

hidden, A1:R1000

Fields — A Machine ID, B Printer, C Purchase date, D Purchase cost, E Life hours, F Maintenance per hour, G Average watts, H Status, I Notes, J Actual Print Hours, K Remaining Life Hours, L Suggested Run Rate, M Last Service Hours, N Service Interval Hours, O Next Service At Hours, P Maintenance Alert, Q Last Service Date, R Maintenance Cost

Inputs by sheet — Startup Capital, Pricing Calculator, Print Jobs, Maintenance Log

7996 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

2 rows with key, 2 with demo markers. Review unmarked records individually.

## Stock Adjustments → Movement ledger

hidden, A1:H1000

Fields — A Adjustment ID, B Date, C Filament ID, D Signed grams, E Reason, F Cost per gram snapshot, G Value change, H Validation

Inputs by sheet — Filament Inventory

1998 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

1 rows with key, 1 with demo markers. Review unmarked records individually.

## Maintenance Log → Service

hidden, A1:I1000

Fields — A Maintenance ID, B Machine ID, C Service Date, D Meter Hours, E Service / Repair, F Cost, G Expense ID, H Notes, I Validation

Inputs by sheet — Expenses, Machine Register

999 formulas, 0 compatibility wrappers, 0 broken reference tokens. Cached errors {}.

1 rows with key, 1 with demo markers. Review unmarked records individually.

## Interpretation and migration conflicts

Orders Z requires a unique ID, numeric AA date, numeric amount and Completed or Delivered. Use recognition date, never payment date. M uses valid child lines when present, otherwise quantity times unit price. Never add header and lines together. Payments H negates positive refunds. Rebuild customer balances from linked IDs. Customers H6 and I6 override rollups. Demo jobs, payments and hidden items reference absent demo orders or products. Quarantine unresolved IDs. Dashboard demo banner cannot classify all records. Even ordinary IDs can carry DEMO tags.

Expense paid dates can precede transaction dates. Verify before posting. Planned spool rows require physical confirmation and independent review of the purchase log at V–AD.

Inventory combines opening stock and V–AD purchases minus posted part and waste plus validated signed corrections. G8 and G9 contain literal purchase weights. Reconcile before posting. Use weighted acquisition cost for legacy pools and preserve usage rates. Job machine cost uses actual hours at frozen rates including power. Service links expenses once. Machine Register distinguishes a demo device from setup pending equipment. Purchase basis and financing split need verification. Do not seed cash or debt from planned values.

Pricing K25–33 confirms 15 PHP/kWh, 150 W, 3000 h, 2 PHP/h reserve and 10% default risk. C30–31 specify 100 minimum and 5 increment. K7:N11 overrides vary by preset. Apply risk to material, power and machine only. Include design once in cost, exclude separately billed labor from margin base. Apply minimum before upward unit rounding, then add CAD fee. Demo row 37 with a synthetic zero acquisition basis gives 49.90 material, 13.50 power, 12 machine, 7.54 risk, 100 finishing and 150 packaging. Total 332.94, target 554.90, rounded 600 (ten units at 60).

Recompute monthly cash from paid dates and capital flows. Keep reserve separate. Rebuild dashboard and ignore report caches. Completed Timeline rows can show partial percentages. Preserve both pending review. Formula scanning does not establish full numerical parity.