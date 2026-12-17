use super::*;
#[test]
fn recovery_roundtrip() {
    let path = std::env::current_dir()
        .unwrap()
        .join("target")
        .join(format!("isolated-{}", std::process::id()));
    std::fs::create_dir_all(&path).unwrap();
    let mut db = Connection::open_in_memory().unwrap();
    assert!(validate(&db).is_err());
    open(&mut db).unwrap();
    apply(
        &mut db,
        vec![json!({"kind":"Customers","id":"C","name":"Synthetic"})],
    )
    .unwrap();
    let name = snapshot(&db, &path).unwrap();
    let src = Connection::open(path.join(&name)).unwrap();
    validate(&src).unwrap();
    let mut a = rows(&db).unwrap()[0].clone();
    a["name"] = json!("Changed");
    apply(&mut db, vec![a.clone()]).unwrap();
    assert!(apply(&mut db, vec![a]).is_err());
    assert_eq!(rows(&db).unwrap()[0]["name"], "Changed");
    let copy = rusqlite::backup::Backup::new(&src, &mut db).unwrap();
    copy.run_to_completion(100, std::time::Duration::from_millis(2), None)
        .unwrap();
    drop(copy);
    validate(&db).unwrap();
    assert_eq!(rows(&db).unwrap()[0]["name"], "Synthetic");
    drop(src);
    std::fs::remove_file(path.join(name)).unwrap();
}
