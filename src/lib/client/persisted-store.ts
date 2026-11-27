/**
 * Tiny localStorage-backed store for client state (cart, wishlist).
 *
 * Works with React's useSyncExternalStore: components re-render when the
 * value changes, including when it changes in another browser tab.
 * On the server (and during hydration) it reports the initial value so the
 * HTML matches, then picks up the saved value on the client.
 */
import { useSyncExternalStore } from "react";

export function createPersistedStore<T>(key: string, initial: T, validate: (v: unknown) => v is T) {
  let state: T = initial;
  let loaded = false;
  const listeners = new Set<() => void>();

  function load() {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (validate(parsed)) state = parsed;
      }
    } catch {
      // Corrupt or blocked storage — start fresh.
    }
    window.addEventListener("storage", (e) => {
      if (e.key !== key) return;
      try {
        const parsed: unknown = e.newValue ? JSON.parse(e.newValue) : initial;
        state = validate(parsed) ? parsed : initial;
      } catch {
        state = initial;
      }
      listeners.forEach((l) => l());
    });
  }

  function get(): T {
    load();
    return state;
  }

  function set(next: T | ((prev: T) => T)) {
    load();
    state = typeof next === "function" ? (next as (p: T) => T)(state) : next;
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Storage full / private mode: keep working in memory.
    }
    listeners.forEach((l) => l());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function useValue(): T {
    return useSyncExternalStore(subscribe, get, () => initial);
  }

  return { get, set, subscribe, useValue };
}

/** Simple in-memory store (not persisted) — e.g. whether the cart drawer is open. */
export function createMemoryStore<T>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  return {
    get: () => state,
    set(next: T) {
      state = next;
      listeners.forEach((l) => l());
    },
    useValue: () => useSyncExternalStore(subscribe, () => state, () => initial),
  };
}
