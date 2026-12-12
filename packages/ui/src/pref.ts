/**
 * A per-browser choice: one of a fixed set of values, kept in storage of its
 * own rather than in the store.
 *
 * View state, like the folded panels. It belongs to this browser rather than
 * to a run, so it never travels with an exported save or over the
 * BroadcastChannel. A stored value no longer in the set reads as the fallback.
 */

import { safeStorage } from '@z1r/core';

export interface Pref<T extends string> {
  get(): T;
  set(next: T): void;
  /** Returns the unsubscribe, the shape `useSyncExternalStore` expects. */
  watch(listener: () => void): () => void;
}

export function createPref<T extends string>(key: string, values: readonly T[], fallback: T): Pref<T> {
  const saved = safeStorage()?.getItem(key);
  let current: T = values.find((value) => value === saved) ?? fallback;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set(next) {
      if (next === current || !values.includes(next)) return;
      current = next;
      safeStorage()?.setItem(key, next);
      for (const listener of listeners) listener();
    },
    watch(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
