import '../components/EditorAndExplorer.css';

type Tab = {
  path: string;
  title: string;
  dirty?: boolean;
};

type Props = {
  tabs: Tab[];
  activePath: string | null;
  onActivate: (path: string) => void;
  onClose: (path: string) => void;
};

export default function TabsBar({ tabs, activePath, onActivate, onClose }: Props) {
  return (
    <div className="deepcode-tabsbar">
      {tabs.map((t) => {
        const isActive = t.path === activePath;
        return (
          <div
            key={t.path}
            className={`deepcode-tab ${isActive ? 'active' : ''}`}
            onClick={() => onActivate(t.path)}
            title={t.path}
          >
            <span className="deepcode-tab-title">
              {t.title}
              {t.dirty ? <span className="deepcode-tab-dirty"> •</span> : null}
            </span>
            <button
              className="deepcode-tab-close"
              onClick={(e) => {
                e.stopPropagation();
                onClose(t.path);
              }}
              aria-label={`Close ${t.title}`}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
