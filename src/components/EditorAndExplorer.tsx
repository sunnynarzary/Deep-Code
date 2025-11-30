import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import ExplorerSidebar from './ExplorerSidebar';
import FileTree from './FileTree';
import EditorPane from './EditorPane';
import TabsBar from './TabsBar';
import { readFile } from '../tauri-bridge';
import type { FileNode } from '../types';
import './EditorAndExplorer.css';
import useFontSize from '../hooks/useFontSize';
import TerminalPanel from './TerminalPanel';

type OpenTab = {
  path: string;
  title: string;
  dirty: boolean;
  buffer: string;
};

export default function EditorAndExplorer() {
  const DEFAULT_WIDTH = 320;
  const MIN_WIDTH = 200;
  const MAX_WIDTH = 800;

  // terminal height defaults / bounds
  const DEFAULT_TERMINAL_HEIGHT = 220;
  const MIN_TERMINAL_HEIGHT = 80;
  const MAX_TERMINAL_HEIGHT = 600;

  // font size hook (global) — only use fontSize for now
  const { fontSize } = useFontSize();

  const [sidebarWidth, setSidebarWidth] = useState<number>(DEFAULT_WIDTH);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef<number | null>(null);
  const startWidthRef = useRef<number | null>(null);

  const [rootPath, setRootPath] = useState<string | null>(null);
  const [tree, setTree] = useState<FileNode[]>([]);
  const [tabs, setTabs] = useState<OpenTab[]>([]);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [code, setCode] = useState<string>('');

  const [showTerminal, setShowTerminal] = useState(false);
  const [terminalHeight, setTerminalHeight] = useState<number>(DEFAULT_TERMINAL_HEIGHT);

  // terminal vertical resize state
  const [isResizingTerminal, setIsResizingTerminal] = useState(false);
  const startYRef = useRef<number | null>(null);
  const startHeightRef = useRef<number | null>(null);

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

  // terminal resize drag handlers (vertical)
  useEffect(() => {
    function onMove(e: MouseEvent) {
      if (!isResizingTerminal || startYRef.current === null || startHeightRef.current === null) return;
      const dy = startYRef.current - e.clientY; // drag up increases terminal height
      let newHeight = startHeightRef.current + dy;
      if (newHeight < MIN_TERMINAL_HEIGHT) newHeight = MIN_TERMINAL_HEIGHT;
      if (newHeight > MAX_TERMINAL_HEIGHT) newHeight = MAX_TERMINAL_HEIGHT;
      setTerminalHeight(newHeight);
    }
    function onUp() {
      if (!isResizingTerminal) return;
      setIsResizingTerminal(false);
      startYRef.current = null;
      startHeightRef.current = null;
      document.body.style.cursor = '';
    }
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isResizingTerminal]);

  function onDragStart(e: React.MouseEvent) {
    setIsDragging(true);
    startXRef.current = e.clientX;
    startWidthRef.current = sidebarWidth;
    document.body.style.cursor = 'col-resize';
  }
  function onDividerDoubleClick() {
    setSidebarWidth(DEFAULT_WIDTH);
  }

  // terminal drag start
  function onTerminalDragStart(e: React.MouseEvent) {
    setIsResizingTerminal(true);
    startYRef.current = e.clientY;
    startHeightRef.current = terminalHeight;
    document.body.style.cursor = 'row-resize';
    // prevent selecting text while dragging
    e.preventDefault();
  }
  function onTerminalDividerDoubleClick() {
    setTerminalHeight(DEFAULT_TERMINAL_HEIGHT);
  }

  function onTreeReady(root: string, newTree: FileNode[]) {
    setRootPath(root);
    setTree(newTree);
  }

  async function openFileInTab(path: string) {
    const existing = tabs.find((t) => t.path === path);
    if (existing) {
      setActivePath(path);
      setCode(existing.buffer);
      return;
    }
    try {
      const content = await readFile(path);
      const title = path.split('/').pop() || path;
      const newTab: OpenTab = { path, title, dirty: false, buffer: content };
      setTabs((prev) => [...prev, newTab]);
      setActivePath(path);
      setCode(content);
    } catch (err) {
      console.error('openFileInTab error', err);
      alert('Failed to open file: ' + String(err));
    }
  }

  function handleOpenFile(path: string) {
    openFileInTab(path);
  }

  function activateTab(path: string) {
    const t = tabs.find((x) => x.path === path);
    if (!t) return;
    setActivePath(path);
    setCode(t.buffer);
  }

  function closeTab(path: string) {
    setTabs((prev) => {
      const idx = prev.findIndex((p) => p.path === path);
      if (idx === -1) return prev;
      const next = prev.slice(0, idx).concat(prev.slice(idx + 1));
      if (activePath === path) {
        const neighbor = next[idx] || next[idx - 1] || null;
        setActivePath(neighbor ? neighbor.path : null);
        setCode(neighbor ? neighbor.buffer : '');
      }
      return next;
    });
  }

  function handleEditorChange(newCode: string) {
    setCode(newCode);
    setTabs((prev) =>
      prev.map((t) => {
        if (t.path !== activePath) return t;
        const dirty = t.buffer !== newCode;
        return { ...t, dirty, buffer: newCode };
      })
    );
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        if (activePath) closeTab(activePath);
      } else if (mod && e.key === 'Tab') {
        e.preventDefault();
        if (tabs.length <= 1) return;
        const idx = tabs.findIndex((t) => t.path === activePath);
        const nextIdx = (idx + 1) % tabs.length;
        const next = tabs[nextIdx];
        if (next) activateTab(next.path);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePath, tabs]);

  return (
    <div className="deepcode-app" style={{ fontSize: `${fontSize}px` }}>
      <div className="deepcode-sidebar" style={{ width: sidebarWidth, minWidth: MIN_WIDTH, maxWidth: MAX_WIDTH }}>
        <ExplorerSidebar onTreeReady={onTreeReady} />
        <div style={{ marginTop: 8, flex: 1, overflow: 'auto' }}>
          <FileTree rootPath={rootPath} tree={tree} activePath={activePath} onOpenFile={handleOpenFile} />
        </div>
      </div>

      <div className="deepcode-divider" onMouseDown={onDragStart} onDoubleClick={onDividerDoubleClick}>
        <div style={{ width: 2, background: 'rgba(255,255,255,0.05)', borderRadius: 1 }} />
      </div>

      <div className="deepcode-editor" style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <TabsBar tabs={tabs.map((t) => ({ path: t.path, title: t.title, dirty: t.dirty }))} activePath={activePath} onActivate={activateTab} onClose={closeTab} />
        <div className="deepcode-header">{activePath ? activePath : 'No file opened'}</div>
        <div style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <EditorPane code={code} onChange={handleEditorChange} fontSize={fontSize} />
        </div>

        {/* terminal divider (subtle border + drag handle) */}
        {showTerminal && (
          <div
            onMouseDown={onTerminalDragStart}
            onDoubleClick={onTerminalDividerDoubleClick}
            style={{
              height: 10,
              cursor: 'row-resize',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              userSelect: 'none',
              background: 'transparent',
              borderTop: '1px solid rgba(255, 255, 255, 0.10)', // subtle line on top
            }}
            title="Drag to resize terminal (double-click to reset)"
          >
            <div style={{ width: 32, height: 2, borderRadius: 1, background: 'rgba(255,255,255,0.12)' }} />
          </div>
        )}

        {/* terminal container — DO NOT wrap xterm in an outer scroll div; xterm manages its own scrollback */}
        <div
          style={{
            height: showTerminal ? terminalHeight : 0,
            transition: 'height 120ms ease',
            overflow: 'hidden',
          }}
        >
          {showTerminal && <TerminalPanel />}
        </div>

        {/* toggle button */}
        <div style={{ padding: 8, display: 'flex', justifyContent: 'flex-end' }}>
          <button onClick={() => setShowTerminal((s) => !s)}>Toggle Terminal</button>
        </div>
      </div>
    </div>
  );
}
