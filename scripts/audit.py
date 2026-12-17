import sys,glob
sys.path.insert(0,'.localtools')
sys.stdout.reconfigure(encoding='utf8')
import openpyxl as x
w=x.load_workbook(glob.glob('references/*.xlsx')[0])
from pathlib import Path
from collections import Counter
caches=x.load_workbook(glob.glob('references/*.xlsx')[0],data_only=True)
targets="Guide|Derived dashboard|Capital and financing|Expense ledger|Sales|Estimates|Spools and purchases|Production|Derived treasury|Catalog|Contacts|Milestones|Configuration|Usage ledger|Collections|Sales lines|Equipment|Movement ledger|Service".split('|')
out=['# Workbook analysis','V2 local export. No row contents reproduced. External links '+str(len(w._external_links)), '## Defined names']
out.extend('- '+n+' → '+v.attr_text for n,v in w.defined_names.items())
for s,module in zip(w,targets,strict=True):
 out+=['## '+s.title+' → '+module,f'{s.sheet_state}, {s.dimensions}']
 for t,r in s.tables.items():out.append(f'- {t} {r}')
 h=24 if s.title=='Startup Capital' else 8 if s.title=='Timeline' else 5 if s.tables else 1
 out.append('Fields — '+', '.join(c.column_letter+' '+str(c.value) for c in s[h] if c.data_type=='s' and c.value))
 if s.title=='Lists':
  for col in s.columns:out.append('- '+' / '.join(str(c.value) for c in col if c.value!=None))
 for d in s.data_validations.dataValidation:out.append(f'- {d.sqref} {d.type} {d.operator or ""} {d.formula1} {d.formula2 or ""}')
 formulas=[getattr(c.value,'text',str(c.value)) for c in s._cells.values() if c.data_type=='f']
 block=' '.join(formulas)
 refs=[a.title for a in w if a.title+'!' in block or a.title+"'!" in block or any(t+'[' in block for t in a.tables)]
 errors=Counter(c.value for c in caches[s.title]._cells.values() if c.data_type=='e')
 out+=['Inputs by sheet — '+', '.join(refs),f'{len(formulas)} formulas, {block.count("DUMMYFUNCTION")} compatibility wrappers, {block.count("#REF!")} broken reference tokens. Cached errors {dict(errors)}.']
 if s.title in ['Dashboard','Cash Flow','START HERE','Pricing Calculator','Startup Capital','Lists']:continue
 rows=[r for r in list(s.values)[h:] if r[1 if s.title=='Expenses' else 0]!=None]
 out.append(f'{len(rows)} rows with key, {sum(any("DEMO" in str(v).upper() for v in (r[:20] if s.title=='Filament Inventory' else r) if isinstance(v,str) and not v.startswith("=")) for r in rows)} with demo markers. Review unmarked records individually.')
out+=['''## Interpretation and migration conflicts

Orders Z requires a unique ID, numeric AA date, numeric amount and Completed or Delivered. Use recognition date, never payment date. M uses valid child lines when present, otherwise quantity times unit price. Never add header and lines together. Payments H negates positive refunds. Rebuild customer balances from linked IDs. Customers H6 and I6 override rollups. Demo jobs, payments and hidden items reference absent demo orders or products. Quarantine unresolved IDs. Dashboard demo banner cannot classify all records. Even ordinary IDs can carry DEMO tags.

Expense paid dates can precede transaction dates. Verify before posting. Planned spool rows require physical confirmation and independent review of the purchase log at V–AD.\n\nInventory combines opening stock and V–AD purchases minus posted part and waste plus validated signed corrections. G8 and G9 contain literal purchase weights. Reconcile before posting. Use weighted acquisition cost for legacy pools and preserve usage rates. Job machine cost uses actual hours at frozen rates including power. Service links expenses once. Machine Register distinguishes a demo device from setup pending equipment. Purchase basis and financing split need verification. Do not seed cash or debt from planned values.

Pricing K25–33 confirms 15 PHP/kWh, 150 W, 3000 h, 2 PHP/h reserve and 10% default risk. C30–31 specify 100 minimum and 5 increment. K7:N11 overrides vary by preset. Apply risk to material, power and machine only. Include design once in cost, exclude separately billed labor from margin base. Apply minimum before upward unit rounding, then add CAD fee. Demo row 37 with a synthetic zero acquisition basis gives 49.90 material, 13.50 power, 12 machine, 7.54 risk, 100 finishing and 150 packaging. Total 332.94, target 554.90, rounded 600 (ten units at 60).

Recompute monthly cash from paid dates and capital flows. Keep reserve separate. Rebuild dashboard and ignore report caches. Completed Timeline rows can show partial percentages. Preserve both pending review. Formula scanning does not establish full numerical parity.''']
Path('docs/WORKBOOK_ANALYSIS.md').write_text('\n\n'.join(out),encoding='utf8')
