"use client";
// [CODE] The visitor's portfolios, kept ONLY in this browser (localStorage), like the alert
// settings (lib/alert-store.ts). No account, no server: holdings are never sent anywhere, so no
// other visitor can ever see them. Two open tabs stay in step (the "storage" event).
import { useCallback, useSyncExternalStore } from "react";
import { EMPTY_STORE, parseStore, type Store } from "./portfolio";

const KEY = "rt-portfolios-v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; store: Store } | null = null;
let failed = false; // storage blocked: changes are kept for this visit only

function read(): Store {
  let raw: string | null = cache?.raw ?? null;
  if (!failed) {
    try {
      raw = window.localStorage.getItem(KEY);
    } catch {
      failed = true;
    }
  }
  if (!cache || cache.raw !== raw) cache = { raw, store: parseStore(raw) };
  return cache.store;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

/** [store, update, ready, saved]. saved = false when the browser blocks storage (private mode). */
export function usePortfolios(): [Store, (change: (s: Store) => Store) => void, boolean, boolean] {
  const store = useSyncExternalStore(subscribe, read, () => EMPTY_STORE);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const saved = useSyncExternalStore(subscribe, () => !failed, () => true);
  const update = useCallback((change: (s: Store) => Store) => {
    const next = change(read());
    const raw = JSON.stringify(next);
    try {
      if (failed) throw new Error("blocked");
      window.localStorage.setItem(KEY, raw);
    } catch {
      failed = true;
    }
    cache = { raw, store: next };
    listeners.forEach((fn) => fn());
  }, []);
  return [store, update, ready, saved];
}
