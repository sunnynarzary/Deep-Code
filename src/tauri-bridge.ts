import { invoke } from '@tauri-apps/api/core'

export async function openFolder(): Promise<string | null> {
  return (await invoke('open_folder')) as string | null;
}

export async function listFiles(path: string, maxDepth = 6, maxFiles = 2000) {
  return (await invoke('list_files', { path, maxDepth, maxFiles })) as Array<{ path: string }>;
}

export async function readFile(path: string) {
  return (await invoke('read_file', { path })) as string;
}

export async function writeFile(path: string, contents: string) {
  return (await invoke('write_file', { path, contents })) as boolean;
}
