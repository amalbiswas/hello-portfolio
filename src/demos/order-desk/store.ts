import { useSyncExternalStore } from "react";
import { parseSaved, todayInIndia, type Orders } from "./logic";
import { sampleOrders } from "./sampleData";

const KEY = "order-desk-demo";
const listeners = new Set<() => void>();
let current: Orders | null = null;

function read(): Orders {
  if (!current) {
    try {
      current = parseSaved(localStorage.getItem(KEY));
    } catch {
      // Storage is blocked, so the demo runs from memory.
    }
    current ??= sampleOrders(todayInIndia());
  }
  return current;
}

export function save(orders: Orders) {
  current = orders;
  try {
    localStorage.setItem(KEY, JSON.stringify(orders));
  } catch {
    // Storage is blocked or full, so changes last until the page closes.
  }
  listeners.forEach((notify) => notify());
}

export function loadSamples() {
  save(sampleOrders(todayInIndia()));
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

/** Null until the browser takes over, because orders live only in the browser. */
export function useOrders(): Orders | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

function subscribeHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

export function useHash(): string {
  return useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
}
