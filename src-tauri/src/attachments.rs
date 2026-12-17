use super::*;
use base64::{engine::general_purpose::STANDARD, Engine};
pub fn migrate(c: &mut Connection) -> Result<()> {
    let tx = c.transaction().map_err(err)?;
    tx.execute_batch("CREATE TABLE files(id INTEGER PRIMARY KEY,content BLOB NOT NULL UNIQUE) STRICT;
 CREATE TABLE file_links(owner TEXT NOT NULL REFERENCES records(id),name TEXT NOT NULL,file_id INTEGER NOT NULL REFERENCES files(id),created TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(owner,name)) STRICT;
 PRAGMA user_version=2;").map_err(err)?;
    tx.commit().map_err(err)
}
fn valid(name: &str) -> bool {
    !name.is_empty()
        && name.len() < 180
        && !name
            .chars()
            .any(|c| c.is_control() || "\\/:*?\"<>|".contains(c))
        && name.rsplit_once('.').is_some_and(|(_, ext)| {
            matches!(
                ext.to_ascii_lowercase().as_str(),
                "png"
                    | "jpg"
                    | "jpeg"
                    | "webp"
                    | "pdf"
                    | "stl"
                    | "3mf"
                    | "step"
                    | "stp"
                    | "dxf"
                    | "dwg"
                    | "iges"
                    | "obj"
                    | "f3d"
            )
        })
}
#[tauri::command]
pub fn files(db: State<Db>, owner: String, name: String, data: Option<String>) -> Result<Value> {
    let mut c = db.0.lock().map_err(|_| "Database busy")?;
    if !name.is_empty() {
        if !valid(&name) {
            return Err("Unsupported file name or type".into());
        }
        if let Some(encoded) = data {
            if encoded.len() > 33554432 {
                return Err("File exceeds 24 MiB".into());
            }
            let bytes = STANDARD.decode(encoded).map_err(|_| "Invalid file")?;
            if bytes.is_empty() {
                return Err("Empty file".into());
            }
            let t = c.transaction().map_err(err)?;
            t.execute("INSERT OR IGNORE INTO files(content) VALUES(?)", [&bytes])
                .map_err(err)?;
            t.execute("INSERT INTO file_links(owner,name,file_id) SELECT ?,?,rowid FROM files WHERE content=?",params![owner,name,bytes]).map_err(err)?;
            t.commit().map_err(err)?;
        } else {
            let bytes:Vec<u8>=c.query_row("select content from files f join file_links l on l.file_id=f.rowid where owner=? and name=?",params![owner,name],|r|r.get(0)).map_err(|_|"Attachment unavailable")?;
            return Ok(json!(STANDARD.encode(bytes)));
        }
    }
    let mut q = c
        .prepare("select name from file_links where owner=? order by name")
        .map_err(err)?;
    let names = q
        .query_map([owner], |r| r.get::<_, String>(0))
        .map_err(err)?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(err)?;
    Ok(json!(names))
}
#[test]
fn paths() {
    assert!(!valid("../bad.pdf"));
    assert!(!valid("a.pdf.exe"));
    assert!(valid("Part 2.3mf"));
}
