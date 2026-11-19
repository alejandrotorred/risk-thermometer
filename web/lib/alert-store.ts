"use client";
// [CODE] The visitor's alert settings, kept ONLY in this browser (localStorage). No account, no
// server, nothing sent anywhere. The bell in the header and the notification center share it,
// and two open tabs stay in step (the "storage" event).
//
// Future channels (email, daily / weekly email summaries, push) need to know WHO to send to, so
// they need accounts first (decision 006). The state below is the same shape a server would keep.
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { DEFAULT_STATE, parseState, type UserState } from "./alerts";

const KEY = "rt-alerts-v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; state: UserState } | null = null;

function read(): UserState {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // Private window or blocked storage: the page still works, it just forgets.
  }
  if (!cache || cache.raw !== raw) cache = { raw, state: parseState(raw) };
  return cache.state;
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

export function useAlertState(): [UserState, (change: (s: UserState) => UserState) => void, boolean] {
  const state = useSyncExternalStore(subscribe, read, () => DEFAULT_STATE);
  // false on the server and during the first paint: the page is pre-built for everyone.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const update = useCallback((change: (s: UserState) => UserState) => {
    const next = change(read());
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      cache = { raw: cache?.raw ?? null, state: next }; // keep it for this visit at least
    }
    listeners.forEach((fn) => fn());
  }, []);
  return [state, update, ready];
}

const noop = () => () => {};
const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * "Now" for the recency points. The pages are pre-built, so the clock is only read in the
 * browser; before that (and on the server) `fallback` is used, e.g. the newest alert's date.
 */
export function useNow(fallback: string): Date {
  const day = useSyncExternalStore(noop, todayIso, () => fallback);
  return useMemo(() => new Date(`${day}T12:00:00Z`), [day]);
}
