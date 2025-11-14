import { useCallback, useEffect, useRef } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import type * as monacoType from 'monaco-editor';

type Props = {
  code: string;
  language?: string;
  onChange: (v: string) => void;
  fontSize?: number;
};

const THEME_NAME = 'deepcode-vs-dark';

export default function EditorPane({ code, language = 'typescript', onChange, fontSize = 13 }: Props) {
  const editorRef = useRef<monacoType.editor.IStandaloneCodeEditor | null>(null);

  const handleEditorMount: OnMount = useCallback((editor, monacoInstance) => {
    // Save ref to update options later
    editorRef.current = editor;

    try {
      monacoInstance.editor.defineTheme(THEME_NAME, {
        base: 'vs-dark',
        inherit: true,
        rules: [
          { token: 'comment', foreground: '6A9955' },
          { token: 'keyword', foreground: '569CD6' },
          { token: 'identifier', foreground: '9CDCFE' },
          { token: 'type', foreground: '4EC9B0' },
          { token: 'string', foreground: 'CE9178' },
          { token: 'number', foreground: 'B5CEA8' },
          { token: 'regexp', foreground: 'D16969' },
          { token: 'operator', foreground: 'D4D4D4' },
          { token: 'function', foreground: 'DCDCAA' },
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
    } catch { }

    monacoInstance.editor.setTheme(THEME_NAME);

    editor.updateOptions({
      fontSize,
      minimap: { enabled: false },
      folding: true,
      wordWrap: 'off',
      smoothScrolling: true,
      automaticLayout: true,
      scrollbar: { useShadows: false, verticalHasArrows: false, horizontal: 'hidden' },
      scrollBeyondLastLine: false,
    });
  }, [fontSize]);

  // react to fontSize changes by updating the editor options via ref
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.updateOptions({ fontSize });
    }
  }, [fontSize]);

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
          fontSize,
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
