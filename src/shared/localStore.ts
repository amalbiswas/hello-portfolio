import { useSyncExternalStore } from "react";

/** Demo data that lives only in the visitor's browser. Damaged data falls back to the samples. */
export function createLocalStore<T>(key: string, parse: (raw: string | null) => T | null, sample: () => T) {
  const listeners = new Set<() => void>();
  let current: T | null = null;

  function read(): T {
    if (current === null) {
      try {
        current = parse(localStorage.getItem(key));
      } catch {
        // Storage is blocked, so the demo runs from memory.
      }
      current ??= sample();
    }
    return current;
  }

  function set(value: T) {
    current = value;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage is blocked or full, so changes last until the page closes.
    }
    listeners.forEach((notify) => notify());
  }

  function subscribe(notify: () => void) {
    const onStorage = () => {
      current = null;
      notify();
    };
    listeners.add(notify);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(notify);
      window.removeEventListener("storage", onStorage);
    };
  }

  return {
    /** Null until the browser takes over from the prerendered page. */
    use: (): T | null => useSyncExternalStore(subscribe, read, () => null),
    /** The latest data, for work that starts outside a screen. */
    now: read,
    set,
    /** Changes the latest data, even after waiting for an answer from the internet. */
    update: (change: (value: T) => T) => set(change(read())),
    reset: () => set(sample()),
  };
}

/** Saves one item of a list in its latest state, and returns the way to take it back. */
export function put<T extends { id: number }>(store: { update: (change: (list: T[]) => T[]) => void }, item: T): () => void {
  let before: T | undefined;
  store.update((list) => list.map((old) => {
    if (old.id !== item.id) return old;
    before = old;
    return item;
  }));
  return () => { if (before) put(store, before); };
}

export type Shape = "string" | "number" | "boolean" | ((value: unknown) => boolean) | [Shape] | { [key: string]: Shape };

/** Checks saved data against a shape: a type name, a test, a one-item list or an object of shapes. */
export function matches(value: unknown, shape: Shape): boolean {
  if (typeof shape === "string") return typeof value === shape;
  if (typeof shape === "function") return shape(value);
  if (Array.isArray(shape)) return Array.isArray(value) && value.every((v) => matches(v, shape[0]));
  return (
    typeof value === "object" && value !== null &&
    Object.entries(shape).every(([key, inner]) => matches((value as Record<string, unknown>)[key], inner))
  );
}

export function parseAs<T>(shape: Shape) {
  return (raw: string | null): T | null => {
    try {
      const value = JSON.parse(raw ?? "null");
      return matches(value, shape) ? (value as T) : null;
    } catch {
      return null;
    }
  };
}

function subscribeHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

export function useHash(): string {
  return useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
}
