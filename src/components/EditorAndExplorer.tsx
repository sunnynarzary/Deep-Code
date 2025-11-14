// src/components/EditorAndExplorer.tsx
import React, { useEffect, useRef, useState } from 'react';
import ExplorerSidebar from './ExplorerSidebar';
import FileTree from './FileTree';
import EditorPane from './EditorPane';
import { readFile, writeFile } from '../tauri-bridge';
import type { FileNode } from '../types';
import './EditorAndExplorer.css';

export default function EditorAndExplorer() {
  const DEFAULT_WIDTH = 320;
  const MIN_WIDTH = 200;
  const MAX_WIDTH = 800;

  const [sidebarWidth, setSidebarWidth] = useState<number>(DEFAULT_WIDTH);
  const [isDragging, setIsDragging] = useState(false);

  const startXRef = useRef<number | null>(null);
  const startWidthRef = useRef<number | null>(null);

  const [rootPath, setRootPath] = useState<string | null>(null);
  const [tree, setTree] = useState<FileNode[]>([]);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [code, setCode] = useState<string>('');

  function onTreeReady(root: string, newTree: FileNode[]) {
    setRootPath(root);
    setTree(newTree);
  }

  async function onOpenFile(path: string) {
    try {
      const content = await readFile(path);
      setActivePath(path);
      setCode(content);
    } catch (err) {
      alert('Failed to open file: ' + JSON.stringify(err));
    }
  }

  async function _saveNow() {
    if (!activePath) return;
    try {
      await writeFile(activePath, code);
    } catch (err) {
      console.error('Auto-save failed', err);
    }
  }

  // --- Sidebar resize handlers ---
  useEffect(() => {
    function onMove(e: MouseEvent) {
      if (!isDragging || startXRef.current === null || startWidthRef.current === null) return;
      const dx = e.clientX - startXRef.current;
      let newWidth = startWidthRef.current + dx;
      if (newWidth < MIN_WIDTH) newWidth = MIN_WIDTH;
      if (newWidth > MAX_WIDTH) newWidth = MAX_WIDTH;
      setSidebarWidth(newWidth);
    }
    function onUp() {
      setIsDragging(false);
      startXRef.current = null;
      startWidthRef.current = null;
      document.body.style.cursor = '';
    }
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isDragging]);

  function onDragStart(e: React.MouseEvent) {
    setIsDragging(true);
    startXRef.current = e.clientX;
    startWidthRef.current = sidebarWidth;
    document.body.style.cursor = 'col-resize';
  }

  function onDividerDoubleClick() {
    setSidebarWidth(DEFAULT_WIDTH);
  }

  return (
    <div className="deepcode-app">
      {/* Sidebar */}
      <div
        className="deepcode-sidebar"
        style={{ width: sidebarWidth, minWidth: MIN_WIDTH, maxWidth: MAX_WIDTH }}
      >
        <ExplorerSidebar onTreeReady={onTreeReady} />
        <div style={{ marginTop: 8, flex: 1, overflow: 'auto' }}>
          <FileTree rootPath={rootPath} tree={tree} activePath={activePath} onOpenFile={onOpenFile} />
        </div>
      </div>

      {/* Divider */}
      <div
        className="deepcode-divider"
        onMouseDown={onDragStart}
        onDoubleClick={onDividerDoubleClick}
      >
        <div style={{ width: 2, background: 'rgba(255,255,255,0.05)', borderRadius: 1 }} />
      </div>

      {/* Editor */}
      <div className="deepcode-editor">
        <div className="deepcode-header">
          {activePath ? `Editing: ${activePath}` : 'No file opened'}
        </div>
        <EditorPane code={code} onChange={setCode} />
      </div>
    </div>
  );
}
