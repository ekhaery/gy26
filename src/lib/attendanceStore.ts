"use client";

import { useSyncExternalStore } from "react";

/** name -> ISO time the attendee was ticked present on this device. */
export type Ticks = Record<string, string>;

const STORAGE_KEY = "gy26-attendance-ticks-v1";
const EMPTY: Ticks = {};

let cache: Ticks | null = null;
const listeners = new Set<() => void>();

function read(): Ticks {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    cache = parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    cache = {};
  }
  return cache!;
}

function write(next: Ticks) {
  cache = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable — keep working in memory
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useTicks(): Ticks {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function setTick(name: string, present: boolean) {
  const current = read();
  const next = { ...current };
  if (present) next[name] = new Date().toISOString();
  else delete next[name];
  write(next);
}

export function clearTicks() {
  write({});
}
