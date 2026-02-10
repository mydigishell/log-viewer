#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tauri::Manager;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogSource {
    pub function: Option<String>,
    pub file: Option<String>,
    pub line: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogEntry {
    pub id: usize,
    pub datetime: Option<String>,
    pub level: String,
    pub source: Option<LogSource>,
    pub msg: Option<String>,
    #[serde(rename = "service-name")]
    pub service_name: Option<String>,
    #[serde(rename = "Error")]
    pub error: Option<String>,
    #[serde(flatten)]
    pub extra: HashMap<String, serde_json::Value>,
    pub raw_line: String,
    pub line_number: usize,
    pub is_json: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogStats {
    pub total_lines: usize,
    pub json_lines: usize,
    pub non_json_lines: usize,
    pub levels: HashMap<String, usize>,
    pub services: HashMap<String, usize>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ParsedLogs {
    pub entries: Vec<LogEntry>,
    pub stats: LogStats,
}

fn parse_log_line(line: &str, line_number: usize, id: usize) -> LogEntry {
    let trimmed = line.trim();
    
    // Try to parse as JSON
    if trimmed.starts_with('{') {
        if let Ok(mut json) = serde_json::from_str::<serde_json::Value>(trimmed) {
            let datetime = json.get("datetime").and_then(|v| v.as_str()).map(String::from);
            let level = json.get("level")
                .and_then(|v| v.as_str())
                .map(String::from)
                .unwrap_or_else(|| "UNKNOWN".to_string());
            let msg = json.get("msg").and_then(|v| v.as_str()).map(String::from);
            let service_name = json.get("service-name").and_then(|v| v.as_str()).map(String::from);
            let error = json.get("Error").and_then(|v| v.as_str()).map(String::from);
            
            let source = json.get("source").and_then(|s| {
                Some(LogSource {
                    function: s.get("function").and_then(|v| v.as_str()).map(String::from),
                    file: s.get("file").and_then(|v| v.as_str()).map(String::from),
                    line: s.get("line").and_then(|v| v.as_i64()),
                })
            });

            // Remove known fields to get extra
            if let Some(obj) = json.as_object_mut() {
                obj.remove("datetime");
                obj.remove("level");
                obj.remove("msg");
                obj.remove("service-name");
                obj.remove("Error");
                obj.remove("source");
            }

            let extra: HashMap<String, serde_json::Value> = 
                serde_json::from_value(json).unwrap_or_default();

            return LogEntry {
                id,
                datetime,
                level,
                source,
                msg,
                service_name,
                error,
                extra,
                raw_line: line.to_string(),
                line_number,
                is_json: true,
            };
        }
    }

    // Non-JSON line (header or other)
    LogEntry {
        id,
        datetime: None,
        level: "META".to_string(),
        source: None,
        msg: Some(line.to_string()),
        service_name: None,
        error: None,
        extra: HashMap::new(),
        raw_line: line.to_string(),
        line_number,
        is_json: false,
    }
}

#[tauri::command]
fn parse_logs(content: String) -> ParsedLogs {
    let mut entries = Vec::new();
    let mut levels: HashMap<String, usize> = HashMap::new();
    let mut services: HashMap<String, usize> = HashMap::new();
    let mut json_lines = 0;
    let mut non_json_lines = 0;

    for (idx, line) in content.lines().enumerate() {
        if line.trim().is_empty() {
            continue;
        }

        let entry = parse_log_line(line, idx + 1, entries.len());
        
        if entry.is_json {
            json_lines += 1;
        } else {
            non_json_lines += 1;
        }

        *levels.entry(entry.level.clone()).or_insert(0) += 1;
        
        if let Some(ref service) = entry.service_name {
            *services.entry(service.clone()).or_insert(0) += 1;
        }

        entries.push(entry);
    }

    ParsedLogs {
        stats: LogStats {
            total_lines: entries.len(),
            json_lines,
            non_json_lines,
            levels,
            services,
        },
        entries,
    }
}

#[tauri::command]
fn filter_logs(
    logs: Vec<LogEntry>,
    hidden_levels: Vec<String>,
    search_text: String,
    selected_services: Vec<String>,
) -> Vec<LogEntry> {
    let search_lower = search_text.to_lowercase();
    
    logs.into_iter()
        .filter(|entry| {
            // Filter by level
            if hidden_levels.contains(&entry.level) {
                return false;
            }

            // Filter by service
            if !selected_services.is_empty() {
                if let Some(ref service) = entry.service_name {
                    if !selected_services.contains(service) {
                        return false;
                    }
                } else {
                    return false;
                }
            }

            // Filter by search text
            if !search_text.is_empty() {
                let matches = entry.raw_line.to_lowercase().contains(&search_lower)
                    || entry.msg.as_ref().map(|m| m.to_lowercase().contains(&search_lower)).unwrap_or(false)
                    || entry.error.as_ref().map(|e| e.to_lowercase().contains(&search_lower)).unwrap_or(false)
                    || entry.source.as_ref().map(|s| {
                        s.function.as_ref().map(|f| f.to_lowercase().contains(&search_lower)).unwrap_or(false)
                            || s.file.as_ref().map(|f| f.to_lowercase().contains(&search_lower)).unwrap_or(false)
                    }).unwrap_or(false);
                
                if !matches {
                    return false;
                }
            }

            true
        })
        .collect()
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![parse_logs, filter_logs])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
