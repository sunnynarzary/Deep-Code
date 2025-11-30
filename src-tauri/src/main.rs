// src-tauri/src/main.rs
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod terminal;

use serde::Serialize;
use walkdir::WalkDir;
use std::fs;
use anyhow::Result;
use tauri::Manager;
use terminal::{create_terminal, kill_terminal, resize_terminal, write_to_terminal, init_terminal_manager, SharedTerminals};

// Use rfd for native file/folder dialog
// Ensure you have rfd in Cargo.toml: rfd = "0.13"

#[derive(Serialize)]
struct FileEntry {
  path: String,
}

#[tauri::command]
fn tauri_create_terminal(app_handle: tauri::AppHandle, state: tauri::State<'_, SharedTerminals>) -> Result<String, String> {
  let terms = state.inner().clone();
  create_terminal(app_handle, terms).map_err(|e| e.to_string())
}

#[tauri::command]
fn tauri_write_terminal(state: tauri::State<'_, SharedTerminals>, id: String, data: String) -> Result<bool, String> {
  write_to_terminal(state.inner().clone(), &id, &data).map(|_| true).map_err(|e| e.to_string())
}

#[tauri::command]
fn tauri_resize_terminal(state: tauri::State<'_, SharedTerminals>, id: String, cols: u16, rows: u16) -> Result<bool, String> {
  resize_terminal(state.inner().clone(), &id, cols, rows).map(|_| true).map_err(|e| e.to_string())
}

#[tauri::command]
fn tauri_kill_terminal(state: tauri::State<'_, SharedTerminals>, id: String) -> Result<bool, String> {
  kill_terminal(state.inner().clone(), &id).map(|_| true).map_err(|e| e.to_string())
}

#[tauri::command]
fn open_folder() -> Result<Option<String>, String> {
  match rfd::FileDialog::new().pick_folder() {
    Some(p) => Ok(Some(p.display().to_string())),
    None => Ok(None),
  }
}

#[tauri::command]
fn list_files(path: String, max_depth: Option<u32>, max_files: Option<usize>) -> Result<Vec<FileEntry>, String> {
  let max_depth = max_depth.unwrap_or(6);
  let max_files = max_files.unwrap_or(2000);

  let mut out: Vec<FileEntry> = Vec::new();

  let walker = WalkDir::new(&path)
    .max_depth(max_depth as usize)
    .into_iter()
    .filter_map(|e| e.ok());

  for entry in walker {
    if out.len() >= max_files {
      break;
    }
    if entry.file_type().is_file() {
      let p = entry.path().display().to_string();
      out.push(FileEntry { path: p });
    }
  }

  Ok(out)
}

#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
  fs::read_to_string(path).map_err(|e| e.to_string())
}

#[tauri::command]
fn write_file(path: String, contents: String) -> Result<bool, String> {
  fs::write(path, contents).map(|_| true).map_err(|e| e.to_string())
}

fn main() {
  // initialize the shared terminal map and manage it with Tauri
  let terms = init_terminal_manager();

  tauri::Builder::default()
    .manage(terms.clone())
    .invoke_handler(tauri::generate_handler![
      open_folder,
      list_files,
      read_file,
      write_file,
      tauri_create_terminal,
      tauri_write_terminal,
      tauri_resize_terminal,
      tauri_kill_terminal,
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

