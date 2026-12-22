import { useCallback, useEffect, useState } from "react";

/** localStorage-backed state; reads after mount to avoid hydration mismatch. Accepts value or updater. */
export function useLocalState<T>(key: string, initial: T): [T, (v: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {
      /* ignore corrupt data */
    }
    setReady(true);
    const sync = (e: Event) => {
      const d = (e as CustomEvent<{ key: string; value: T }>).detail;
      if (d?.key === key) setValue(d.value);
    };
    window.addEventListener("ttp-local", sync);
    return () => window.removeEventListener("ttp-local", sync);
  }, [key]);

  const set = useCallback(
    (v: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const next = typeof v === "function" ? (v as (p: T) => T)(prev) : v;
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {
          /* storage full/blocked */
        }
        queueMicrotask(() => window.dispatchEvent(new CustomEvent("ttp-local", { detail: { key, value: next } })));
        return next;
      });
    },
    [key],
  );

  return [value, set, ready];
}
