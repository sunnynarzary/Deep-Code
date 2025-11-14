import { useState } from 'react';
import { openFolder, listFiles } from '../tauri-bridge';
import type { FileNode } from '../types';

type Props = {
  onTreeReady: (rootPath: string, tree: FileNode[]) => void;
};

export default function ExplorerSidebar({ onTreeReady }: Props) {
  const [loading, setLoading] = useState(false);
  const [rootPath, setRootPath] = useState<string | null>(null);

  // build tree helper (keeps here to avoid repeating)
  function buildTree(paths: string[], root: string): FileNode[] {
    const sep = '/';
    const rootLen = root.endsWith(sep) ? root.length : root.length + 1;
    const map: Record<string, FileNode> = {};

    for (const full of paths) {
      const relative = full.slice(rootLen);
      if (!relative) continue;
      const parts = relative.split(sep);
      let parent = root;

      for (let i = 0; i < parts.length; i++) {
        const name = parts[i];
        if (!name) continue;
        const currentPath = parent === root ? `${parent}/${name}` : `${parent}/${name}`;
        if (!map[currentPath]) {
          map[currentPath] = {
            name,
            path: currentPath,
            isFile: i === parts.length - 1,
            children: [],
          };
        }
        // attach to parent if parent tracked
        if (parent !== root && map[parent]) {
          if (!map[parent].children!.find((c) => c.path === currentPath)) {
            map[parent].children!.push(map[currentPath]);
          }
        }
        parent = currentPath;
      }
    }

    // top-level nodes are those whose parent is root
    const top: FileNode[] = [];
    for (const node of Object.values(map)) {
      const parent = node.path.slice(0, node.path.lastIndexOf('/'));
      if (parent === root) top.push(node);
    }

    return top.sort((a, b) => a.name.localeCompare(b.name));
  }

  async function handleOpen() {
    try {
      const p = await openFolder();
      if (!p) return;
      setRootPath(p);
      setLoading(true);
      const entries = await listFiles(p, 8, 5000);
      const paths = entries.map((e) => e.path);
      const tree = buildTree(paths, p);
      onTreeReady(p, tree);
    } catch (err) {
      console.error('Open folder failed', err);
      alert('Failed to open folder: ' + JSON.stringify(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ width: 320, borderRight: '1px solid #2b2b2b', padding: 0, overflow: 'auto' }}>
      <div style={{ marginBottom: 12 }}>
        <button onClick={handleOpen}>Open Workspace</button>
      </div>
      {/* {loading ? <div>Loading…</div> : <div>{rootPath}</div>} */}
    </div>
  );
}
