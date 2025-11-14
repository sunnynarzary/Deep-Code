import { useEffect, useState, useCallback } from 'react';

const STORAGE_KEY = 'deepcode.fontSize';
const DEFAULT = 13;
const MIN = 10;
const MAX = 30;
const STEP = 1;

export default function useFontSize() {
  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? Number(raw) : DEFAULT;
    } catch {
      return DEFAULT;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(fontSize));
    } catch { }
    // also set CSS var on document root for all UI
    document.documentElement.style.setProperty('--deepcode-font-size', `${fontSize}px`);
  }, [fontSize]);

  const increase = useCallback(() => setFontSize((s) => Math.min(MAX, s + STEP)), []);
  const decrease = useCallback(() => setFontSize((s) => Math.max(MIN, s - STEP)), []);
  const reset = useCallback(() => setFontSize(DEFAULT), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      // handle '+' which may appear as '=' without shift on some layouts
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        increase();
      } else if (e.key === '-') {
        e.preventDefault();
        decrease();
      } else if (e.key === '0') {
        e.preventDefault();
        reset();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [increase, decrease, reset]);

  return { fontSize, setFontSize, increase, decrease, reset, min: MIN, max: MAX };
}
