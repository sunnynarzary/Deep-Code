import { useCallback } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';

type Props = {
  code: string;
  language?: string;
  onChange: (v: string) => void;
};

const THEME_NAME = 'deepcode-vs-dark';

export default function EditorPane({ code, language = 'typescript', onChange }: Props) {
  const handleEditorMount: OnMount = useCallback((editor, monacoInstance) => {
    try {
      monacoInstance.editor.defineTheme(THEME_NAME, {
        base: 'vs-dark',
        inherit: true,
        rules: [
          { token: 'comment', foreground: '6A9955' },      // comments (green)
          { token: 'keyword', foreground: '569CD6' },      // keywords (blue)
          { token: 'identifier', foreground: '9CDCFE' },   // identifiers/vars (light blue)
          { token: 'type', foreground: '4EC9B0' },         // types (teal)
          { token: 'string', foreground: 'CE9178' },       // strings (orange)
          { token: 'number', foreground: 'B5CEA8' },       // numbers (soft green)
          { token: 'regexp', foreground: 'D16969' },       // regex (red-ish)
          { token: 'operator', foreground: 'D4D4D4' },     // operators (light gray)
          { token: 'delimiter', foreground: 'D4D4D4' },
          { token: 'function', foreground: 'DCDCAA' },     // functions (pale yellow)
          { token: 'property', foreground: '9CDCFE' },
          { token: 'namespace', foreground: '4EC9B0' },
          { token: 'class', foreground: '4EC9B0' },
          { token: 'interface', foreground: '4EC9B0' },
          { token: 'typeParameter', foreground: '4EC9B0' },
        ],
        colors: {
          'editor.background': '#000000',
          'editor.foreground': '#D4D4D4',
          'editorLineNumber.foreground': '#5A5A5A',
          'editorLineNumber.activeForeground': '#9CDCFE',
          'editorCursor.foreground': '#AEAFAD',
          'editor.selectionBackground': 'rgba(255,255,255,0.06)',
          'editor.inactiveSelectionBackground': 'rgba(255,255,255,0.03)',
          'editorIndentGuide.background': '#1e1e1e',
          'scrollbarSlider.background': 'rgba(255,255,255,0.02)',
          'editorError.foreground': '#F44747',
          'editorGutter.background': '#000000',
          'editorOverviewRuler.background': '#000000',
        },
      });
    } catch (e) {
      // ignore if theme already defined
    }

    // Apply the theme to this monaco instance
    monacoInstance.editor.setTheme(THEME_NAME);

    // Helpful editor options
    editor.updateOptions({
      fontSize: 13,
      minimap: { enabled: false },
      folding: true,
      wordWrap: 'off',
      smoothScrolling: true,
      automaticLayout: true,
      scrollbar: { useShadows: false, verticalHasArrows: false, horizontal: 'hidden' },
      scrollBeyondLastLine: false,
    });
  }, []);

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Editor
        height="100%"
        theme={THEME_NAME}
        defaultLanguage={language}
        value={code}
        onChange={(v) => onChange(v || '')}
        onMount={handleEditorMount}
        options={{
          fontSize: 13,
          minimap: { enabled: false },
          folding: true,
          wordWrap: 'off',
          automaticLayout: true,
          smoothScrolling: true,
          scrollBeyondLastLine: false,
        }}
      />
    </div>
  );
}
