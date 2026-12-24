"use client";

// Hook para guardar state en localStorage.
// localStorage es un sistema externo a React, así que se lee con useSyncExternalStore:
// evita el mismatch de hidratación (el servidor ve el fallback) y sincroniza entre pestañas.
//
// IMPORTANTE: `fallback` y `revive` tienen que ser constantes definidas FUERA del componente,
// si no cambian de identidad en cada render y el hook se resuscribe de más.

import { useCallback, useSyncExternalStore } from "react";

type Store = {
  raw: string | null; // último string leído/escrito, para no re-parsear al pedo
  value: unknown;
  works: boolean; // en modo privado el storage puede fallar: seguimos en memoria
  listeners: Set<() => void>;
};

const stores = new Map<string, Store>();

function getStore(key: string, fallback: unknown): Store {
  let store = stores.get(key);
  if (!store) {
    store = { raw: null, value: fallback, works: true, listeners: new Set() };
    stores.set(key, store);
  }
  return store;
}

// Entra: el JSON crudo, sale: un valor validado por `revive` (o el fallback si está roto)
function parseOr<T>(raw: string | null, fallback: T, revive: (raw: unknown) => T): T {
  if (raw === null) return fallback;
  try {
    return revive(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

function readValue<T>(key: string, fallback: T, revive: (raw: unknown) => T): T {
  const store = getStore(key, fallback);
  if (!store.works) return store.value as T;
  try {
    const raw = localStorage.getItem(key);
    if (raw !== store.raw) {
      store.raw = raw;
      store.value = parseOr(raw, fallback, revive);
    }
  } catch {
    store.works = false;
  }
  return store.value as T;
}

function writeValue<T>(key: string, next: T) {
  const store = getStore(key, next);
  store.value = next;
  try {
    store.raw = JSON.stringify(next);
    localStorage.setItem(key, store.raw);
  } catch {
    store.works = false;
  }
  store.listeners.forEach((notify) => notify());
}

export function useStoredState<T>(
  key: string,
  fallback: T,
  revive: (raw: unknown) => T,
): [T, (next: T) => void] {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const store = getStore(key, fallback);
      store.listeners.add(onStoreChange);
      window.addEventListener("storage", onStoreChange);
      return () => {
        store.listeners.delete(onStoreChange);
        window.removeEventListener("storage", onStoreChange);
      };
    },
    [key, fallback],
  );

  const getSnapshot = useCallback(() => readValue(key, fallback, revive), [key, fallback, revive]);
  const getServerSnapshot = useCallback(() => fallback, [fallback]);
  const setValue = useCallback((next: T) => writeValue(key, next), [key]);

  return [useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot), setValue];
}
