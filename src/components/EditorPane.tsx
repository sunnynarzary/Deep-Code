import Editor from '@monaco-editor/react';

type Props = {
  code: string;
  language?: string;
  onChange: (v: string) => void;
};

export default function EditorPane({ code, language = 'typescript', onChange }: Props) {
  return (
    <div style={{ flex: 1 }}>
      <Editor
        height="100%"
        theme="vs-dark"
        defaultLanguage={language}
        value={code}
        onChange={(v) => onChange(v || '')}
        options={{ fontSize: 13, minimap: { enabled: false }, folding: true }}
      />
    </div>
  );
}
