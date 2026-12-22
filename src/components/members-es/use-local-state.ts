import { useCallback, useEffect, useState } from "react";

function readStored<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function isUpdater<T>(value: T | ((prev: T) => T)): value is (prev: T) => T {
  return typeof value === "function";
}

const LOCAL_STATE_EVENT = "ttp-es-local-state";

function notifyLocalState(key: string) {
  window.dispatchEvent(new CustomEvent(LOCAL_STATE_EVENT, { detail: key }));
}

export function useLocalState<T>(
  key: string,
  initial: T,
  isValid: (value: unknown) => value is T,
): [T, (value: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      setValue(readStored(key, initial, isValid));
      setReady(true);
    };
    sync();
    const onLocal = (event: Event) => {
      if (event instanceof CustomEvent && event.detail === key) {
        setValue(readStored(key, initial, isValid));
      }
    };
    window.addEventListener(LOCAL_STATE_EVENT, onLocal);
    return () => window.removeEventListener(LOCAL_STATE_EVENT, onLocal);
  }, [initial, isValid, key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = isUpdater(next) ? next(prev) : next;
        try {
          localStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          // Storage can be unavailable in private mode; keep the in-memory value.
        }
        queueMicrotask(() => notifyLocalState(key));
        return resolved;
      });
    },
    [key],
  );

  return [value, update, ready];
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}
