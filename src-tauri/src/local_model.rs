use serde_json::{json, Value};
use std::time::Duration;

static ACTIVE: std::sync::Mutex<Option<tauri::async_runtime::JoinHandle<()>>> =
    std::sync::Mutex::new(None);
pub fn cancel() {
    if let Some(handle) = ACTIVE.lock().unwrap().take() {
        handle.abort();
    }
}
const ROOT: &str = "http://127.0.0.1:11434/api";
fn safe_model(s: &str) -> bool {
    !s.is_empty()
        && s.len() <= 120
        && !s.contains("//")
        && !s.contains("..")
        && !s.starts_with('/')
        && !s.to_ascii_lowercase().contains("cloud")
        && s.bytes()
            .all(|v| v.is_ascii_alphanumeric() || b"/._:-".contains(&v))
}
async fn read_json(mut res: reqwest::Response) -> Result<Value, String> {
    if !res.status().is_success() {
        return Err("Ollama rejected the request".into());
    }
    let mut buf = Vec::new();
    while let Some(part) = res
        .chunk()
        .await
        .map_err(|_| "Model response interrupted")?
    {
        if buf.len() + part.len() > 1024 * 1024 {
            return Err("Model response too large".into());
        }
        buf.extend_from_slice(&part)
    }
    serde_json::from_slice(&buf).map_err(|_| "Unexpected model response".into())
}
async fn stream_selection(mut res: reqwest::Response) -> Result<String, String> {
    if !res.status().is_success() {
        return Err("Local model rejected the question".into());
    }
    let mut pending = Vec::new();
    let mut result = String::new();
    let mut bytes = 0;
    while let Some(part) = res.chunk().await.map_err(|_| "Model stream interrupted")? {
        bytes += part.len();
        if bytes > 1048576 {
            return Err("Selection too large".into());
        }
        pending.extend_from_slice(&part);
        while let Some(pos) = pending.iter().position(|b| *b == b'\n') {
            let line: Vec<_> = pending.drain(..=pos).collect();
            let chunk: Value = serde_json::from_slice(&line).map_err(|_| "Invalid model stream")?;
            result.push_str(
                chunk["response"]
                    .as_str()
                    .ok_or("Missing model selection")?,
            );
            if chunk["done"] == true {
                return Ok(result);
            }
        }
    }
    if !pending.is_empty() {
        let chunk: Value = serde_json::from_slice(&pending).map_err(|_| "Invalid model stream")?;
        if chunk["done"] == true {
            result.push_str(chunk["response"].as_str().ok_or("Incomplete selection")?);
            return Ok(result);
        }
    }
    Err("Incomplete model stream".into())
}
#[tauri::command]
pub async fn local_model(
    model: String,
    question: String,
    signals: Vec<String>,
) -> Result<Value, String> {
    let (tx, mut rx) = tauri::async_runtime::channel(1);
    let worker = tauri::async_runtime::spawn(async move {
        let result = call(ROOT, model, question, signals).await;
        let _ = tx.send(result).await;
    });
    if let Some(prev) = ACTIVE.lock().unwrap().replace(worker) {
        prev.abort();
    }
    rx.recv().await.ok_or("Model cancelled")?
}
async fn call(
    root: &str,
    model: String,
    question: String,
    signals: Vec<String>,
) -> Result<Value, String> {
    if question.len() > 1600
        || signals.len() > 14
        || signals
            .iter()
            .any(|v| v.len() > 50 || !v.chars().all(|ch| ch.is_ascii_alphabetic() || ch == ' '))
    {
        return Err("Invalid question or signals".into());
    }
    let client = reqwest::Client::builder()
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .connect_timeout(Duration::from_secs(3))
        .timeout(Duration::from_secs(55))
        .build()
        .map_err(|_| "Cannot initialize local client")?;
    let res = client
        .get(format!("{root}/tags"))
        .send()
        .await
        .map_err(|_| "Ollama unavailable on this computer")?;
    let tags = read_json(res).await?;
    let names: Vec<&str> = tags["models"]
        .as_array()
        .ok_or("Unexpected local model list")?
        .iter()
        .filter(|v| {
            v["remote_host"].is_null()
                && v["remote_model"].is_null()
                && v["size"].as_u64().unwrap_or(0) > 0
        })
        .filter_map(|v| v["name"].as_str())
        .filter(|n| safe_model(n))
        .collect();
    if model.is_empty() {
        return Ok(json!(names));
    }
    if !safe_model(&model) || !names.contains(&model.as_str()) {
        return Err("Select an installed local model".into());
    }
    let tasks = [
        "profit",
        "revenue",
        "products",
        "stock",
        "pending",
        "overdue",
        "usage",
        "costs",
        "quote",
        "summary",
        "financing",
        "failures",
        "balances",
        "description",
        "message",
        "category",
        "help",
    ];
    let schema = json!({"type":"object","properties":{"task":{"type":"string","enum":tasks},"priority":{"type":"string","enum":signals}},"required":["task","priority"]});
    let body = json!({"model":model,"stream":true,"format":schema,"options":{"temperature":0,"num_predict":100},"system":"Classify the business question using the task enum. Use products for ranked sales, revenue for total sales. Choose the most relevant action from the priority enum of current studio signals. Do not supply values or factual claims.","prompt":question});
    let res = client
        .post(format!("{root}/generate"))
        .json(&body)
        .send()
        .await
        .map_err(|_| "Local model did not respond in time")?;
    let output = stream_selection(res).await?;
    let parsed: Value =
        serde_json::from_str(&output).map_err(|_| "Model did not return a supported action")?;
    let task = parsed["task"].as_str().ok_or("Missing task")?;
    let priority = parsed["priority"].as_str().ok_or("Missing priority")?;
    if !tasks.contains(&task) || !signals.iter().any(|s| s == priority) {
        return Err("Unsupported model action".into());
    }
    Ok(json!({"task":task,"priority":priority}))
}
#[test]
fn only_local_model_names() {
    assert!(safe_model("local-model:3b"));
    for model in [
        "",
        "https://host",
        "example:cloud",
        "name\nheader",
        "a:b-cloud",
    ] {
        assert!(!safe_model(model));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{
        io::{Read, Write},
        net::TcpListener,
        thread,
    };
    fn mock_call(model: &str, output: Value) -> Result<Value, String> {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/api", listener.local_addr().unwrap());
        let generation = model == "mini:1b";
        let handle = thread::spawn(move || {
            for path in ["GET /api/tags ", "POST /api/generate "] {
                let (mut socket, _) = listener.accept().unwrap();
                socket
                    .set_read_timeout(Some(Duration::from_secs(5)))
                    .unwrap();
                let mut bytes = vec![];
                let mut buf = [0; 4096];
                loop {
                    let n = socket.read(&mut buf).unwrap();
                    assert!(n > 0);
                    bytes.extend_from_slice(&buf[..n]);
                    if let Some(end) = bytes.windows(4).position(|s| s == b"\r\n\r\n") {
                        let headers = String::from_utf8_lossy(&bytes[..end]).to_lowercase();
                        let count = headers
                            .lines()
                            .find_map(|l| l.strip_prefix("content-length: "))
                            .map(|n| n.parse::<usize>().unwrap())
                            .unwrap_or(0);
                        if bytes.len() >= end + 4 + count {
                            break;
                        }
                    }
                }
                let req = String::from_utf8(bytes).unwrap();
                assert!(req.starts_with(path));
                let body=if path.starts_with("GET"){json!({"models":[{"name":"mini:1b","size":1},{"name":"proxy:1b","remote_host":"elsewhere","size":1},{"name":"other:cloud","size":1}]})}else{
 let payload:Value=serde_json::from_str(req.split_once("\r\n\r\n").unwrap().1).unwrap();
 assert_eq!(payload["prompt"],"Net income?");
 assert_eq!(payload["stream"],true);
 assert_eq!(payload["format"]["properties"]["priority"]["enum"],json!(["Review monthly results"]));
 let data=output.to_string();
 json!({"response":&data[1..],"done":true})
 }.to_string();
                let body = if path.starts_with("POST") {
                    format!("{}\n{}\n", json!({"response":"{","done":false}), body)
                } else {
                    body
                };
                write!(socket,"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",body.len(),body).unwrap();
                if !generation {
                    break;
                }
            }
        });
        let result = tauri::async_runtime::block_on(call(
            &url,
            model.into(),
            "Net income?".into(),
            vec!["Review monthly results".into()],
        ));
        handle.join().unwrap();
        result
    }
    #[test]
    fn filters_remote_models_and_checks_inventory() {
        assert_eq!(mock_call("", Value::Null).unwrap(), json!(["mini:1b"]));
        assert!(mock_call("proxy:1b", Value::Null).is_err());
    }
    #[test]
    fn returns_only_supported_intent_and_priority() {
        assert_eq!(
            mock_call(
                "mini:1b",
                json!({"task":"profit","priority":"Review monthly results","amount":999})
            )
            .unwrap(),
            json!({"task":"profit","priority":"Review monthly results"})
        );
        for bad in [
            json!({"task":"delete","priority":"Review monthly results"}),
            json!({"task":"profit","priority":"Invented"}),
            json!({}),
        ] {
            assert!(mock_call("mini:1b", bad).is_err());
        }
    }
}
