use super::*;
pub fn validate_write(db: &Connection, b: &Value) -> Result<()> {
    let kind = b["kind"].as_str().ok_or("Missing module")?;
    if b["id"]
        .as_str()
        .is_none_or(|id| id.trim().is_empty() || id.len() > 160)
    {
        return Err("Invalid identifier".into());
    }
    if kind == "Settings" && b["id"] != "business" {
        return Err("Use business settings".into());
    }
    if matches!(
        kind,
        "Payments"
            | "Expenses"
            | "Installments"
            | "Financing"
            | "Capital"
            | "Usage"
            | "Spools"
            | "Lines"
    ) && b["amount"]
        .as_i64()
        .is_none_or(|n| !(0..=1_000_000_000_000).contains(&n))
    {
        return Err("Invalid centavo amount".into());
    }
    if kind == "Lines"
        && b["quantity"]
            .as_u64()
            .is_none_or(|n| n == 0 || n > 1_000_000)
    {
        return Err("Invalid quantity".into());
    }
    if kind == "Payments" && b["type"] == "Refund" {
        let paid:i64=db.query_row("select coalesce(sum(case when json_extract(body,'$.type')='Refund' then -amount else amount end),0) from records where kind='Payments' and sale=?",[b["sale"].as_str()],|r|r.get(0)).map_err(err)?;
        if b["amount"].as_i64().unwrap_or(0) > paid {
            return Err("Refund exceeds collections".into());
        }
    }
    if let Some(source) = b["reverses"].as_str() {
        let valid:bool=db.query_row("select exists(select 1 from records where kind='Usage' and id=? and spool=? and weight=?) and not exists(select 1 from records where json_extract(body,'$.reverses')=?)",params![source,b["spool"].as_str(),b["weight"].as_i64(),source],|r|r.get(0)).map_err(err)?;
        if kind != "Adjustments" || !valid {
            return Err("Invalid or repeated reversal".into());
        }
    }
    if kind == "Jobs" && b["rev"].as_i64().unwrap_or(0) > 1 {
        let prior: Value = db
            .query_row(
                "select body from records where id=?",
                [b["id"].as_str()],
                |r| r.get(0),
            )
            .map_err(err)?;
        if prior["status"] == "Failed" && b["status"] != "Failed" {
            return Err("Create a retry to preserve the failed attempt".into());
        }
        if prior["printer"] == b["printer"] && prior["hourly"] != b["hourly"] {
            return Err("Cannot change the saved hourly rate".into());
        }
    }
    Ok(())
}
#[test]
fn payments() {
    let mut db = Connection::open_in_memory().unwrap();
    open(&mut db).unwrap();
    let a = vec![
        json!({"kind":"Customers","id":"c","name":"Synthetic"}),
        json!({"kind":"Orders","id":"o","customer":"c"}),
        json!({"kind":"Lines","id":"l","sale":"o","quantity":2,"amount":100}),
        json!({"kind":"Payments","id":"p","sale":"o","amount":100,"type":"Deposit"}),
    ];
    apply(&mut db, a).unwrap();
    let mut refund = json!({"kind":"Payments","id":"r","sale":"o","amount":101,"type":"Refund"});
    assert!(apply(&mut db, vec![refund.clone()]).is_err());
    refund["amount"] = json!(100);
    assert_eq!(apply(&mut db, vec![refund]).unwrap().len(), 5);
}
