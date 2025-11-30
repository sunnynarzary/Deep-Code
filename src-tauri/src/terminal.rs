// src-tauri/src/terminal.rs
use anyhow::Result;
use portable_pty::{native_pty_system, CommandBuilder, PtySize};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::sync::{Arc, Mutex};
use std::thread;
use tauri::AppHandle;
use tauri::Emitter;
use uuid::Uuid;

/// A handle keeping the master PTY, an optional writer, and the child process handle.
pub struct TerminalHandle {
  /// The master pty object (for resize/get_size calls).
  // NOTE: require `Send` only — many portable_pty masters are Send but not Sync.
  pub master: Box<dyn portable_pty::MasterPty + Send>,
  /// The child process handle so we can kill it.
  pub child: Box<dyn portable_pty::Child + Send + Sync>,
  /// Writer for sending data to the PTY slave. We take this once at creation and keep it here.
  /// Wrapped in a Mutex so writes can be performed from different threads.
  pub writer: Arc<Mutex<Option<Box<dyn Write + Send>>>>,
}

pub type SharedTerminals = Arc<Mutex<HashMap<String, TerminalHandle>>>;

pub fn init_terminal_manager() -> SharedTerminals {
  Arc::new(Mutex::new(HashMap::new()))
}

pub fn create_terminal(app_handle: AppHandle, terms: SharedTerminals) -> Result<String> {
  let pty_system = native_pty_system();
  let size = PtySize {
    rows: 24,
    cols: 80,
    pixel_width: 0,
    pixel_height: 0,
  };

  // create a pty pair
  let pair = pty_system.openpty(size)?;

  // spawn appropriate shell
  let cmd = if cfg!(target_os = "windows") {
    CommandBuilder::new("powershell.exe")
  } else {
    let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/bash".into());
    CommandBuilder::new(shell)
  };

  // spawn child attached to slave pty
  let child = pair.slave.spawn_command(cmd)?;
  // take master
  let mut master = pair.master;

  // try to create a reader from master (for reading output)
  let mut reader = master.try_clone_reader()?;

  // take a writer from the master (this consumes the one-writer token)
  // If this fails on some implementations, we'll still continue without writer and return error on writes.
  let writer_box = match master.take_writer() {
    Ok(w) => Some(w),
    Err(_) => None,
  };

  // create id & clones for the thread closures
  let id = Uuid::new_v4().to_string();
  let id_clone = id.clone();
  let app_clone = app_handle.clone();
  let terms_clone_for_thread = terms.clone();

  // insert handle into the shared map
  {
    let mut m = terms.lock().unwrap();
    m.insert(
      id.clone(),
      TerminalHandle {
        master,
        child,
        writer: Arc::new(Mutex::new(writer_box)),
      },
    );
  }

  // spawn reader thread to stream data to frontend via tauri events
  thread::spawn(move || {
    let mut buf = [0u8; 4096];
    loop {
      match reader.read(&mut buf) {
        Ok(0) => {
          // EOF / child exit
          let _ = app_clone.emit(
            &format!("deepcode://terminal/{}/exit", id_clone),
            serde_json::json!({ "id": id_clone }),
          );
          break;
        }
        Ok(n) => {
          let s = String::from_utf8_lossy(&buf[..n]).to_string();
          let _ = app_clone.emit(
            &format!("deepcode://terminal/{}/data", id_clone),
            serde_json::json!({ "id": id_clone, "data": s }),
          );
        }
        Err(e) => {
          let _ = app_clone.emit(
            &format!("deepcode://terminal/{}/error", id_clone),
            serde_json::json!({ "id": id_clone, "error": format!("{}", e) }),
          );
          break;
        }
      }
    }

    // cleanup: remove entry from map on reader thread exit
    let mut m = terms_clone_for_thread.lock().unwrap();
    m.remove(&id_clone);
  });

  Ok(id)
}

/// Write data (from frontend) into the PTY master.
/// We lock the stored writer and write into it.
pub fn write_to_terminal(terms: SharedTerminals, id: &str, data: &str) -> Result<()> {
  let map = terms.lock().unwrap();
  if let Some(handle) = map.get(id) {
    let writer_arc = handle.writer.clone();
    drop(map); // release map lock before acquiring writer lock to avoid deadlocks
    let mut opt_w = writer_arc.lock().unwrap();
    if let Some(w) = opt_w.as_mut() {
      w.write_all(data.as_bytes()).map_err(|e| anyhow::anyhow!(e.to_string()))?;
      w.flush().map_err(|e| anyhow::anyhow!(e.to_string()))?;
      Ok(())
    } else {
      Err(anyhow::anyhow!("no writer available for this PTY"))
    }
  } else {
    Err(anyhow::anyhow!("terminal not found"))
  }
}

/// Resize PTY window
pub fn resize_terminal(terms: SharedTerminals, id: &str, cols: u16, rows: u16) -> Result<()> {
  let mut map = terms.lock().unwrap();
  if let Some(handle) = map.get_mut(id) {
    handle
      .master
      .resize(PtySize {
        cols,
        rows,
        pixel_width: 0,
        pixel_height: 0,
      })
      .map_err(|e| anyhow::anyhow!(e.to_string()))?;
    Ok(())
  } else {
    Err(anyhow::anyhow!("terminal not found"))
  }
}

/// Kill and remove terminal
pub fn kill_terminal(terms: SharedTerminals, id: &str) -> Result<()> {
  let mut map = terms.lock().unwrap();
  if let Some(mut handle) = map.remove(id) {
    let _ = handle.child.kill();
    Ok(())
  } else {
    Err(anyhow::anyhow!("terminal not found"))
  }
}
