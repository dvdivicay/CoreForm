use super::*;
type Versions = Vec<(String, i64)>;

#[tauri::command]
pub fn confirm_core(db: State<Db>, batch: Vec<Value>, expected: Versions) -> Result<Vec<Value>> {
    let mut c = db.0.lock().map_err(|_| "Database busy")?;
    apply_checked(&mut c, batch, Some(expected))
}

pub fn check(c: &Connection, batch: &[Value], expected: Versions) -> Result<()> {
    let versions: Versions = rows(c)?
        .iter()
        .map(|v| {
            (
                v["id"].as_str().unwrap_or_default().to_string(),
                v["rev"].as_i64().unwrap_or(0),
            )
        })
        .collect();
    if expected != versions {
        return Err("Records changed. Reload and review the proposal again.".into());
    }
    let modules = batch
        .iter()
        .map(|v| v["kind"].as_str().unwrap_or_default())
        .collect::<Vec<_>>();
    match modules.as_slice() {
        ["Customers" | "Payments" | "Expenses" | "Installments" | "Spools" | "Adjustments"
        | "Usage" | "Jobs"]
        | ["Jobs", "Usage"]
        | ["Orders" | "Quotes", "Lines"]
        | ["Customers", "Orders" | "Quotes", "Lines"] => (),
        _ => return Err("Unsupported proposal".into()),
    }
    for b in batch {
        let kind = b["kind"].as_str().unwrap_or_default();
        if b["rev"].as_i64().unwrap_or(0) != 0
            && !matches!(kind, "Customers" | "Jobs" | "Installments")
        {
            return Err("Create a new proposal.".into());
        }
        if matches!(
            kind,
            "Payments" | "Installments" | "Spools" | "Expenses" | "Lines"
        ) && b["amount"].as_i64().unwrap_or(0) <= 0
        {
            return Err("Check amount".into());
        }
        if kind == "Payments" {
            if !matches!(b["type"].as_str(), Some("Deposit" | "Balance" | "Partial"))
                || b["method"].as_str().unwrap_or("").trim().is_empty()
            {
                return Err("Check payment details".into());
            }
            let due:i64=c.query_row("select coalesce((select sum(amount*json_extract(body,'$.quantity')) from records where kind='Lines' and sale=o.id),0)+coalesce(json_extract(o.body,'$.cad'),0)+coalesce(json_extract(o.body,'$.delivery'),0)+coalesce(json_extract(o.body,'$.finishing'),0)-coalesce(json_extract(o.body,'$.discount'),0)-coalesce((select sum(case when json_extract(body,'$.type')='Refund' then -amount else amount end) from records where kind='Payments' and sale=o.id),0) from records o where o.id=? and o.kind='Orders' and coalesce(json_extract(o.body,'$.status'),'')!='Cancelled'",[b["sale"].as_str()],|r|r.get(0)).map_err(err)?;
            if b["amount"].as_i64().unwrap_or(0) > due {
                return Err("Payment exceeds balance".into());
            }
        }
        if kind == "Lines" {
            let parent = &batch[batch.len() - 2];
            let key = if parent["kind"] == "Orders" {
                "sale"
            } else {
                "quote"
            };
            if b[key] != parent["id"] {
                return Err("Line link changed".into());
            }
        }
        if kind == "Usage" && batch.len() == 2 && b["job"] != batch[0]["id"] {
            return Err("Job link changed".into());
        }
        if kind == "Installments" && b["rev"].as_i64().unwrap_or(0) > 0 {
            let old: Value = c
                .query_row(
                    "select body from records where id=? and kind='Installments'",
                    [b["id"].as_str()],
                    |r| r.get(0),
                )
                .map_err(err)?;
            if !old["paid"].as_str().unwrap_or("").is_empty()
                || old["account"] != b["account"]
                || old["amount"] != b["amount"]
            {
                return Err("Check installment".into());
            }
        }
    }
    Ok(())
}

#[test]
fn reviewed_batches_are_atomic_audited_and_cannot_be_replayed() {
    let mut c = Connection::open_in_memory().unwrap();
    open(&mut c).unwrap();
    let batch = vec![
        json!({"kind":"Customers","id":"c","name":"Fixture"}),
        json!({"kind":"Orders","id":"o","customer":"c"}),
        json!({"kind":"Lines","id":"l","sale":"o","quantity":2,"amount":100}),
    ];
    let saved = apply_checked(&mut c, batch.clone(), Some(vec![])).unwrap();
    assert_eq!(saved.len(), 3);
    assert!(apply_checked(&mut c, batch, Some(vec![])).is_err());
    let expected: Versions = saved
        .iter()
        .map(|r| (r["id"].as_str().unwrap().to_string(), 1))
        .collect();
    let mut payment = json!({"kind":"Payments","sale":"o","id":"p","method":"Cash","type":"Balance","amount":201});
    assert!(apply_checked(&mut c, vec![payment.clone()], Some(expected.clone())).is_err());
    payment["amount"] = json!(200);
    apply_checked(&mut c, vec![payment], Some(expected)).unwrap();
    assert_eq!(
        c.query_row("select count(*) from audit", [], |r| r.get::<_, i64>(0))
            .unwrap(),
        4
    );
}
