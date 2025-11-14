import type { FileNode } from '../types';
import TreeNode from './TreeNode';

type Props = {
  rootPath: string | null;
  tree: FileNode[];
  activePath: string | null;
  onOpenFile: (path: string) => void;
};

export default function FileTree({ rootPath, tree, activePath, onOpenFile }: Props) {
  return (
    <div style={{ paddingBottom: 32 }}>
      <div style={{ fontSize: 12, color: '#9aa4b2', marginBottom: 8 }}>{rootPath || 'No folder opened'}</div>
      <div>
        {tree.map((node) => (
          <TreeNode key={node.path} node={node} activePath={activePath} onOpenFile={onOpenFile} />
        ))}
      </div>
    </div>
  );
}
