#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod attachments;
mod checks;
mod core_actions;
mod local_model;
mod speech;
mod snapshots;
use rusqlite::{params, Connection};
use serde_json::{json, Value};
use std::{path::PathBuf, sync::Mutex};
use tauri::{Manager, State};
struct Db(Mutex<Connection>, PathBuf);
type Result<T> = std::result::Result<T, String>;
fn err(e: rusqlite::Error) -> String {
    match e.sqlite_error_code() {
        Some(rusqlite::ErrorCode::ConstraintViolation) => {
            "Duplicate, invalid or missing linked record".into()
        }
        _ => "Database operation failed. Check storage and backup integrity.".into(),
    }
}
fn open(c: &mut Connection) -> Result<()> {
    c.execute_batch("PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL;")
        .map_err(err)?;
    if c.query_row("PRAGMA foreign_keys", [], |r| r.get::<_, i32>(0))
        .map_err(err)?
        != 1
    {
        return Err("Foreign keys unavailable".into());
    }
    match c
        .query_row("PRAGMA user_version", [], |r| r.get::<_, i32>(0))
        .map_err(err)?
    {
        0 => {
            let tx = c.transaction().map_err(err)?;
            tx.execute_batch(include_str!("../migrations/001.sql"))
                .map_err(err)?;
            tx.commit().map_err(err)?;
            attachments::migrate(c)
        }
        1 => attachments::migrate(c),
        2 => Ok(()),
        _ => Err("Unsupported schema".into()),
    }
}
fn rows(c: &Connection) -> Result<Vec<Value>> {
    let mut stmt = c
        .prepare("select body from records order by rowid desc")
        .map_err(err)?;
    let items = stmt.query_map([], |r| r.get(0)).map_err(err)?;
    items.collect::<rusqlite::Result<_>>().map_err(err)
}
#[tauri::command]
fn list(db: State<Db>) -> Result<Vec<Value>> {
    let c = db.0.lock().map_err(|_| "Database busy")?;
    rows(&c)
}
fn apply(c: &mut Connection, batch: Vec<Value>) -> Result<Vec<Value>> {
    apply_checked(c,batch,None)
}
fn apply_checked(c:&mut Connection,batch:Vec<Value>,expected:Option<Vec<(String,i64)>>)->Result<Vec<Value>>{
    let t = c.transaction().map_err(err)?;
    if let Some(prior)=expected{core_actions::check(&t,&batch,prior)?;}
    for mut b in batch {
        let rev = b["rev"].as_i64().unwrap_or(0);
        b["rev"] = json!(rev + 1);
        checks::validate_write(&t, &b)?;
        let kind = b["kind"].as_str().ok_or("Missing module")?;
        let id = b["id"].as_str().ok_or("Missing ID")?;
        if !matches!(
            kind,
            "Customers"
                | "Products"
                | "Quotes"
                | "Orders"
                | "Lines"
                | "Payments"
                | "Jobs"
                | "Spools"
                | "Usage"
                | "Adjustments"
                | "Printers"
                | "Service"
                | "Expenses"
                | "Capital"
                | "Financing"
                | "Installments"
                | "Milestones"
                | "Settings"
                | "Estimates"
                | "Presets"
                | "Imports"
        ) {
            return Err("Unknown module".into());
        }
        if rev > 0
            && matches!(
                kind,
                "Payments" | "Usage" | "Adjustments" | "Capital" | "Spools" | "Imports"
            )
        {
            return Err("Posted entries are immutable. Post a correction.".into());
        }
        if rev == 0 {
            t.execute("insert into records(body) values (?)", [&b])
                .map_err(err)?;
        } else if t
            .execute(
                "update records set body=? where id=? and kind=? and json_extract(body,'$.rev')=?",
                params![b, id, kind, rev],
            )
            .map_err(err)?
            != 1
        {
            return Err("Record changed. Reload before saving.".into());
        }
    }
    if t.query_row("select exists(select 1 from records s where kind='Spools' and weight + coalesce((select sum(case when m.kind='Usage' then -m.weight else m.weight end) from records m where m.spool=s.id),0)<0)",[],|r|r.get::<_,bool>(0)).map_err(err)?{return Err("Insufficient stock. No changes saved.".into())}
    let data = rows(&t)?;
    t.commit().map_err(err)?;
    Ok(data)
}
#[tauri::command]
fn save(db: State<Db>, batch: Vec<Value>) -> Result<Vec<Value>> {
    let mut c = db.0.lock().map_err(|_| "Database busy")?;
    if batch.iter().any(|v| v["kind"] == "Imports") {
        snapshot(&c, &db.1)?;
    }
    apply(&mut c, batch)
}
fn snapshot(c: &Connection, path: &std::path::Path) -> Result<String> {
    let name = format!(
        "{}.sqlite",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map_err(|_| "Check clock")?
            .as_millis()
    );
    let file = path.join(&name);
    if file.exists() {
        return Err("Retry backup".into());
    }
    c.backup("main", &file, None).map_err(err)?;
    validate(&Connection::open(&file).map_err(err)?)?;
    Ok(name)
}
fn validate(c: &Connection) -> Result<()> {
    let valid=c.query_row("select (select integrity_check from pragma_integrity_check)='ok' and (select user_version from pragma_user_version)=2 and not exists(select 1 from pragma_foreign_key_check) and (select application_id from pragma_application_id)=1128678214",[],|r|r.get::<_,bool>(0)).map_err(err)?;
    if !valid {
        return Err("Incompatible or damaged snapshot".into());
    }
    rows(c)?;
    snapshots::manifest(c)?;
    Ok(())
}
#[tauri::command]
fn backup(db: State<Db>, action: String, name: String) -> Result<Value> {
    if action == "automatic" {
        return snapshots::automatic(&db);
    }
    if action == "local" {
        let file = db.1.with_file_name("backup-folder.json");
        if file.exists() {
            std::fs::remove_file(file).map_err(|_| "Cannot reset backup preference")?;
        }
        return Ok(json!(true));
    }
    let path = snapshots::directory(&db)?;
    if action == "location" {
        return Ok(json!(path.display().to_string()));
    }
    let mut c = db.0.lock().map_err(|_| "Database busy")?;
    match action.as_str() {
        "create" => Ok(json!(snapshot(&c, &path)?)),
        "history" => Ok(json!(std::fs::read_dir(&path)
            .map_err(|_| "Backup directory unavailable")?
            .flatten()
            .filter_map(|e| e.file_name().into_string().ok())
            .filter(|n| n.ends_with(".sqlite"))
            .collect::<Vec<_>>())),
        "preview" | "restore" => {
            if !name
                .strip_prefix("auto-")
                .unwrap_or(&name)
                .strip_suffix(".sqlite")
                .is_some_and(|s| s.len() == 13 && s.bytes().all(|a| a.is_ascii_digit()))
            {
                return Err("Invalid backup".into());
            }
            let src = Connection::open_with_flags(
                path.join(name),
                rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY,
            )
            .map_err(err)?;
            validate(&src)?;
            if action == "preview" {
                snapshot(&c, &db.1)?;
                return snapshots::manifest(&src);
            }
            snapshot(&c, &db.1)?;
            let copy = rusqlite::backup::Backup::new(&src, &mut c).map_err(err)?;
            copy.run_to_completion(100, std::time::Duration::from_millis(5), None)
                .map_err(err)?;
            drop(copy);
            Ok(json!(rows(&c)?))
        }
        _ => Err("Unknown action".into()),
    }
}
fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let root = app.path().app_local_data_dir()?;
            let path = root.join("backups");
            std::fs::create_dir_all(&path)?;
            let mut c = Connection::open(root.join("studio.sqlite"))?;
            open(&mut c).map_err(std::io::Error::other)?;
            app.manage(Db(Mutex::new(c), path));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list,
            save,
            core_actions::confirm_core,
            backup,
            attachments::files,
            local_model::local_model,
            speech::voice,
            speech::cancel_voice,
            snapshots::folder
        ])
        .run(tauri::generate_context!())
        .expect("Could not start CoreForm Studio");
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn ledger() {
        let mut c = Connection::open_in_memory().unwrap();
        open(&mut c).unwrap();
        open(&mut c).unwrap();
        let spool = json!({"kind":"Spools","id":"s","weight":100,"amount":250});
        let job = json!({"kind":"Jobs","id":"j","status":"Failed","printer":"p"});
        let usage = json!({"kind":"Usage","id":"u","job":"j","spool":"s","weight":80,"amount":200});
        assert!(apply(&mut c, vec![spool.clone(), usage.clone()]).is_err());
        assert!(rows(&c).unwrap().is_empty());
        apply(
            &mut c,
            vec![
                spool,
                json!({"kind":"Printers","id":"p"}),
                job,
                usage.clone(),
            ],
        )
        .unwrap();
        assert!(apply(&mut c, vec![usage]).is_err());
        assert_eq!(
            apply(
                &mut c,
                vec![json!({"kind":"Adjustments","id":"a","spool":"s","weight":-21})]
            )
            .unwrap_err(),
            "Insufficient stock. No changes saved."
        );
        assert_eq!(rows(&c).unwrap().len(), 4);
        validate(&c).unwrap();
        let reversal =
            json!({"kind":"Adjustments","id":"undo","spool":"s","weight":80,"reverses":"u"});
        apply(&mut c, vec![reversal.clone()]).unwrap();
        let mut duplicate = reversal;
        duplicate["id"] = json!("duplicate");
        assert!(apply(&mut c, vec![duplicate]).is_err());
    }
}

#[cfg(test)]
mod recovery_tests;
