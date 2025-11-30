import { useEffect, useRef, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

type Props = {
  initialCommand?: string;
};

export default function TerminalPanel({ initialCommand }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const [termId, setTermId] = useState<string | null>(null);

  useEffect(() => {
    const term = new Terminal({
      cursorBlink: true,
      fontFamily: "Menlo, Monaco, 'Courier New', monospace",
      fontSize: 13,
      scrollback: 2000,
      theme: { background: '#000000', foreground: '#ffffff' },
    });
    termRef.current = term;

    const fit = new FitAddon();
    fitRef.current = fit;

    if (containerRef.current) {
      containerRef.current.tabIndex = 0;
      term.open(containerRef.current);
      fit.fit();
      try { term.focus(); } catch (_) { }

      containerRef.current.addEventListener('mousedown', () => {
        try { term.focus(); } catch (_) { }
      });
    }

    // Unlisten placeholders
    let unlistenData: (() => void) | null = null;
    let unlistenExit: (() => void) | null = null;
    let unlistenErr: (() => void) | null = null;

    (async () => {
      try {
        const id: string = await invoke('tauri_create_terminal');
        setTermId(id);

        // listen events
        unlistenData = await listen(`deepcode://terminal/${id}/data`, (evt) => {
          const payload = evt.payload as any;
          term.write(payload.data);
        });

        unlistenExit = await listen(`deepcode://terminal/${id}/exit`, () => {
          term.writeln('\r\n[process exited]');
        });

        unlistenErr = await listen(`deepcode://terminal/${id}/error`, (evt) => {
          term.writeln(`\r\n[pty error] ${JSON.stringify(evt.payload)}`);
        });

        term.onData(async (d) => {
          if (!id) return;
          invoke('tauri_write_terminal', { id, data: d });
        });

        if (initialCommand) {
          invoke('tauri_write_terminal', { id, data: initialCommand + '\n' });
        }
      } catch (e) {
        console.error('Failed to spawn terminal', e);
      }
    })();

    // resize logic
    const onResize = () => {
      if (!termRef.current || !fitRef.current) return;
      fitRef.current.fit();

      if (termId && termRef.current) {
        invoke('tauri_resize_terminal', {
          id: termId,
          cols: termRef.current.cols,
          rows: termRef.current.rows,
        });
      }
    };

    const obs = new ResizeObserver(onResize);
    if (containerRef.current) obs.observe(containerRef.current);
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      obs.disconnect();

      try { term.dispose(); } catch (_) { }

      if (termId) invoke('tauri_kill_terminal', { id: termId });

      if (unlistenData) unlistenData();
      if (unlistenExit) unlistenExit();
      if (unlistenErr) unlistenErr();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        background: '#000',
        overflow: 'hidden', // let xterm manage its scrollback
        display: 'flex',
      }}
    ></div>
  );
}
