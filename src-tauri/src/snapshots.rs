use super::*;
use std::fs;
pub fn directory(db: &Db) -> Result<PathBuf> {
    let location = db.1.with_file_name("backup-folder.json");
    if !location.exists() {
        return Ok(db.1.clone());
    }
    let dir: PathBuf =
        serde_json::from_slice(&fs::read(location).map_err(|_| "Cannot access backup preference")?)
            .map_err(|_| "Invalid backup directory")?;
    if !dir.is_dir() || !dir.is_absolute() {
        return Err("Backup directory unavailable. Select another folder.".into());
    }
    Ok(dir)
}
#[tauri::command]
pub async fn folder(db: State<'_, Db>) -> Result<String> {
    let dir = rfd::FileDialog::new()
        .set_title("Choose a private CoreForm backup folder")
        .pick_folder()
        .ok_or("No directory selected")?;
    let path = dir.join("CoreForm Backups");
    fs::create_dir_all(&path).map_err(|_| "Cannot create backup directory")?;
    fs::write(
        db.1.with_file_name("backup-folder.json"),
        serde_json::to_vec(&path).map_err(|_| "Unsupported path")?,
    )
    .map_err(|_| "Cannot store backup preference")?;
    Ok(path.display().to_string())
}
pub fn manifest(c: &Connection) -> Result<Value> {
    c.query_row("select count(*),(select count(*) from file_links),(select user_version from pragma_user_version) from records",[],|r|Ok(json!({"records":r.get::<_,i64>(0)?,"files":r.get::<_,i64>(1)?,"schema":r.get::<_,i64>(2)?}))).map_err(err)
}
pub fn automatic(db: &Db) -> Result<Value> {
    let c = db.0.lock().map_err(|_| "Database busy")?;
    let config = rows(&c)?
        .into_iter()
        .find(|a| a["id"] == "business")
        .unwrap_or(Value::Null);
    let interval = config["backupDays"].as_u64().unwrap_or(0).min(365);
    if interval == 0 {
        return Ok(json!(false));
    }
    let keep = config["retain"].as_u64().unwrap_or(10).clamp(1, 365) as usize;
    let path = directory(db)?;
    let mut entries: Vec<_> = fs::read_dir(&path)
        .map_err(|_| "Backup directory unavailable")?
        .flatten()
        .filter_map(|e| {
            let name = e.file_name().into_string().ok()?;
            let ts = name.strip_prefix("auto-")?.strip_suffix(".sqlite")?;
            if ts.len() != 13 || !ts.bytes().all(|b| b.is_ascii_digit()) {
                return None;
            }
            Some((ts.parse::<u64>().ok()?, e.path()))
        })
        .collect();
    entries.sort_by_key(|e| std::cmp::Reverse(e.0));
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|_| "Invalid clock")?
        .as_millis() as u64;
    if entries
        .first()
        .is_some_and(|e| now.saturating_sub(e.0) < interval * 86400000)
    {
        return Ok(json!(false));
    }
    let name = snapshot(&c, &path)?;
    fs::rename(path.join(&name), path.join(format!("auto-{name}")))
        .map_err(|_| "Cannot record automatic backup")?;
    for (_, old) in entries.into_iter().skip(keep - 1) {
        if let Ok(src) =
            Connection::open_with_flags(&old, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)
        {
            if validate(&src).is_ok() {
                drop(src);
                fs::remove_file(old).map_err(|_| "Could not rotate old snapshot")?;
            }
        }
    }
    Ok(json!(true))
}
