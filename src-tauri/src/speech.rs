use serde_json::{json, Value};
use std::{
    io::{Read, Write},
    process::{Command, Stdio},
    sync::atomic::{AtomicU64, Ordering},
    time::{Duration, Instant},
};
use tauri::Manager;
static EPOCH: AtomicU64 = AtomicU64::new(0);

#[tauri::command]
pub fn cancel_voice() {
    EPOCH.fetch_add(1, Ordering::SeqCst);
    super::local_model::cancel();
}
#[tauri::command]
pub async fn voice(
    app: tauri::AppHandle,
    action: String,
    name: String,
    data: String,
    rate: i32,
) -> Result<Value, String> {
    if name.len() > 160
        || !(-5..=5).contains(&rate)
        || !match action.as_str() {
            "catalog" => data.is_empty(),
            "listen" | "wake" => data.len() <= 1_400_000,
            "speak" => data.len() <= 2200,
            _ => false,
        }
    {
        return Err("Invalid speech request".into());
    }
    let path = app
        .path()
        .resource_dir()
        .map_err(|_| "Speech bridge unavailable")?
        .join("gen/CoreSpeech.exe");
    let input = json!({"action":action,"name":name,"data":data,"rate":rate}).to_string();
    let token = EPOCH.load(Ordering::SeqCst);
    tauri::async_runtime::spawn_blocking(move || run(path, input, token))
        .await
        .map_err(|_| "Speech worker unavailable")?
}

fn run(path: std::path::PathBuf, input: String, token: u64) -> Result<Value, String> {
    let mut command = Command::new(path);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x08000000);
    }
    let mut child = command
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| "Windows speech helper unavailable")?;
    let mut stdin = child.stdin.take().unwrap();
    let out = child.stdout.take().unwrap();
    let writer = std::thread::spawn(move || stdin.write_all(input.as_bytes()));
    let reader = std::thread::spawn(move || {
        let mut buf = Vec::new();
        out.take(8000000).read_to_end(&mut buf).ok();
        buf
    });
    let start = Instant::now();
    loop {
        if EPOCH.load(Ordering::SeqCst) != token || start.elapsed() > Duration::from_secs(25) {
            let _ = child.kill();
            let _ = child.wait();
            return Err("Speech timed out or cancelled".into());
        }
        if let Some(status) = child.try_wait().map_err(|_| "Speech process stopped")? {
            if !status.success() {
                return Err(
                    "Windows speech service unavailable. Check the selected voice and language."
                        .into(),
                );
            }
            break;
        }
        std::thread::sleep(Duration::from_millis(25));
    }
    writer
        .join()
        .map_err(|_| "Speech input interrupted")?
        .map_err(|_| "Speech unavailable")?;
    serde_json::from_slice(&reader.join().map_err(|_| "Speech output interrupted")?)
        .map_err(|_| "Invalid speech response".into())
}
#[cfg(all(test, windows))]
#[test]
fn speech_catalog_and_wave() {
    let path = std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("gen/CoreSpeech.exe");
    let request = |action: &str, data: &str| {
        run(
            path.clone(),
            json!({"action":action,"name":"","data":data,"rate":0}).to_string(),
            EPOCH.load(Ordering::SeqCst),
        )
        .unwrap()
    };
    let catalog = request("catalog", "");
    if !catalog["voices"].as_array().unwrap().is_empty() {
        assert!(request("speak", "Studio is ready.")
            .as_str()
            .unwrap()
            .starts_with("UklGR"));
    }
}
