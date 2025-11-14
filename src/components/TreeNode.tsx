import { useState } from 'react';
import type { FileNode } from '../types';

type Props = {
  node: FileNode;
  activePath: string | null;
  onOpenFile: (path: string) => void;
  indent?: number;
};

export default function TreeNode({ node, activePath, onOpenFile, indent = 0 }: Props) {
  const [expanded, setExpanded] = useState(false);
  const isActive = node.path === activePath;

  const handleClick = () => {
    if (node.isFile) {
      onOpenFile(node.path);
    } else {
      setExpanded((v) => !v);
    }
  };

  return (
    <div style={{ marginLeft: indent }}>
      <div
        onClick={handleClick}
        style={{
          cursor: 'pointer',
          padding: '6px 8px',
          borderRadius: 8,
          background: isActive ? 'rgba(255,255,255,0.03)' : 'transparent',
          fontWeight: isActive ? 700 : 500,
          color: node.isFile ? '#d0d0d0' : '#ffffff',
          userSelect: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <span style={{ width: 18, textAlign: 'center' }}>
          {node.isFile ? '📄' : expanded ? '📂' : '📁'}
        </span>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {node.name}
        </span>
      </div>

      {!node.isFile && expanded && node.children && (
        <div>
          {node.children
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((child) => (
              <TreeNode
                key={child.path}
                node={child}
                activePath={activePath}
                onOpenFile={onOpenFile}
                indent={indent + 12}
              />
            ))}
        </div>
      )}
    </div>
  );
}
