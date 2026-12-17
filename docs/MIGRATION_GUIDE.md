# V2 import

1. Preserve the original workbook. Use a copy if correcting inputs. Make a manual snapshot in Recovery. Keep a separate copy offline.
2. Choose Migration and the local .xlsx file. The reader requires all 19 sheet names and checks ID headers. Review the field mapping, detected sheets and row details. A blank or formula-only key is skipped. Unmarked rows are candidates, never proof of authenticity.
3. Demo preview cannot post. Review unidentified records, unresolved references, planned stock, overwritten totals, contradictory dates and sample descriptions. Check hidden Timeline, Machine Register, Order Items, Stock Adjustments and Maintenance Log separately. Existing printer IDs need manual verification.
4. Compare quantities, dates, costs and computed totals against source transactions. Missing dates on master data may use the import date. Cached totals are comparison references only. Resolve unmatched relationships in the source copy before posting. Commit only if all staged rows have been verified. Exceptions are excluded. Import creates a local recovery snapshot and writes the accepted batch and import history together.
5. Review Settings → Import history, Orders, Payments, Stock, Expenses and Reports. Match balances by customer and compare recognition dates. Repeated IDs are excluded. If totals diverge restore the pre-import snapshot before trying a corrected import.

The reader does not yet provide full reconciliation. Optional opening cash uses the import date. Optional financing uses the unsplit repayment total and generates unpaid installments only when no additional fees are present. Review due dates and reconcile past payments separately. The settings option replaces the displayed assumptions. Verify stock purchases and catalogs separately. Do not import the supplied export directly into an operational database. Both keyed orders carry DEMO tags. A planned printer record and the ambiguous cost basis require owner review.

## Reconciliation

Open Compare amounts and stock before posting. The projected column combines existing records and selected rows. The difference is projected minus workbook. Review indicates a mismatch, No reference means the workbook lacks a numeric value, and Unresolved means no unique projected record or calculation was available. Matches alone cannot confirm that the source data is correct. CSV and Excel downloads contain private information. Store them outside the repository.

Orders with incomplete child lines and dependent transactions are excluded. Header pricing applies only when the workbook has no child rows for that order. Correct invalid dates, duplicate keys and missing references on a separate copy. The pricing checks use the workbook financing assumptions to recompute sample costs and prices before minimums and rounding. Import history retains discrepancies.
