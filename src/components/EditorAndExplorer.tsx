import { useState } from 'react';
import ExplorerSidebar from './ExplorerSidebar';
import FileTree from './FileTree';
import EditorPane from './EditorPane';
import { readFile, writeFile } from '../tauri-bridge';
import type { FileNode } from '../types';


export default function EditorAndExplorer() {
  const [rootPath, setRootPath] = useState<string | null>(null);
  const [tree, setTree] = useState<FileNode[]>([]);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [code, setCode] = useState<string>('');
  const [loadingFile, setLoadingFile] = useState(false);

  function onTreeReady(root: string, newTree: FileNode[]) {
    setRootPath(root);
    setTree(newTree);
  }

  async function onOpenFile(path: string) {
    console.log('[DeepCode] openFile called with path:', path);
    try {
      setLoadingFile(true);
      const content = await readFile(path);
      console.log('[DeepCode] readFile success, length:', content?.length);
      setActivePath(path);
      setCode(content);
    } catch (err) {
      console.error('[DeepCode] readFile error:', err);
      alert('Failed to open file (see console): ' + JSON.stringify(err));
    } finally {
      setLoadingFile(false);
    }
  }

  // NOTE: writeFile remains available for manual debugging but we do not expose a Save button.
  // Autosave feature will call this in a debounced effect later.
  async function _saveNow() {
    if (!activePath) return;
    try {
      await writeFile(activePath, code);
      // silent success or show small toast later
    } catch (err) {
      console.error('Auto-save failed', err);
    }
  }

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#1e1e1e', color: 'white' }}>
      {/* LEFT: Explorer column (fixed width) */}
      <div style={{
        width: 320,
        borderRight: '1px solid #2b2b2b',
        padding: 12,
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }}>
        {/* Open folder control and loading/root info */}
        <ExplorerSidebar onTreeReady={onTreeReady} />
        {/* File tree (collapsible) */}
        <div style={{ marginTop: 8, flex: 1, overflow: 'auto' }}>
          <FileTree rootPath={rootPath} tree={tree} activePath={activePath} onOpenFile={onOpenFile} />
        </div>
      </div>

      {/* RIGHT: Editor column (flexible) */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ height: 36, padding: '6px 12px', borderBottom: '1px solid #2b2b2b', color: '#bfc7cf' }}>
          {activePath ? `Editing: ${activePath}` : 'No file opened'}
        </div>
        <EditorPane code={code} onChange={setCode} />
      </div>
    </div>
  );
}
