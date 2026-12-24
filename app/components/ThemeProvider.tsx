"use client";

import { createContext, useContext, useEffect, useSyncExternalStore } from "react";

type Theme = "light" | "dark";

type ThemeContextValue = {
  theme: Theme;
  toggle: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

// El tema vive en localStorage, que es un sistema externo a React: se lee con
// useSyncExternalStore para no arrancar con un setState dentro de un efecto.
// En el servidor devuelve "dark" y al hidratar aparece el guardado.

let cachedTheme: Theme | null = null;
const listeners = new Set<() => void>();

function readTheme(): Theme {
  if (cachedTheme !== null) return cachedTheme;
  try {
    const stored = localStorage.getItem("theme") as Theme | null;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    cachedTheme = stored ?? (prefersDark ? "dark" : "light");
  } catch {
    cachedTheme = "dark"; // sin storage disponible (modo privado)
  }
  return cachedTheme;
}

function writeTheme(next: Theme) {
  cachedTheme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // seguimos sólo en memoria
  }
  listeners.forEach((notify) => notify());
}

function subscribeTheme(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  window.addEventListener("storage", onStoreChange); // otra pestaña cambió el tema
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getThemeServerSnapshot(): Theme {
  return "dark";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, getThemeServerSnapshot);

  // Side effect puro: sincronizar la clase del <html> con el tema elegido
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  const toggle = () => writeTheme(readTheme() === "dark" ? "light" : "dark");

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme debe usarse dentro de ThemeProvider");
  return ctx;
}
