import { useEffect, useState } from "react";

/** localStorage-backed state; reads after mount to avoid hydration mismatch. */
export function useLocalState<T>(key: string, initial: T): [T, (v: T) => void, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const raw = localStorage.getItem(key); if (raw) setValue(JSON.parse(raw) as T); } catch { /* ignore corrupt data */ }
    setReady(true);
  }, [key]);
  const set = (v: T) => { setValue(v); try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage full/blocked */ } };
  return [value, set, ready];
}
