"use client";

// Descontador: arrancás con un total (ej: 200) y cada suma resta del restante (200 → 199)
// Soporta varios contadores a la vez y todo vive en localStorage: sobrevive al refresh.

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";

type Movimiento = {
  id: string;
  amount: number; // positivo = descuenta del restante, negativo = devuelve
  at: number; // timestamp para mostrar la hora
};

type Contador = {
  id: string;
  label: string;
  initial: number;
  used: number;
  history: Movimiento[];
};

type EstadoGuardado = {
  counters: Contador[];
  activeId: string;
};

const STORAGE_KEY = "descontador";
const MAX_HISTORY = 50; // historial acotado: sólo se deshace lo que está en la lista
const QUICK_AMOUNTS = [1, 5, 10];

const DEFAULT_STATE: EstadoGuardado = { counters: [], activeId: "" };

// ─── Helpers puros ────────────────────────────────────────────────────────────

// Redondea a 2 decimales para que restar plata no deje colas tipo 0.30000000000000004
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatAmount(value: number): string {
  return value.toLocaleString("es-AR", { maximumFractionDigits: 2 });
}

// Entra: texto del input (acepta coma decimal), sale: número positivo o null si no sirve
function parseAmount(text: string): number | null {
  const normalized = text.replace(",", ".").trim();
  if (normalized === "") return null;
  const value = Number(normalized);
  if (!isFinite(value) || value <= 0) return null;
  return round2(value);
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function getActive(state: EstadoGuardado): Contador | null {
  return state.counters.find((c) => c.id === state.activeId) ?? state.counters[0] ?? null;
}

// Texto plano para pegar en WhatsApp / mail
function buildSummary(counter: Contador): string {
  const lines = [
    counter.label,
    `Inicial: ${formatAmount(counter.initial)}`,
    `Descontado: ${formatAmount(counter.used)}`,
    `Restante: ${formatAmount(counter.initial - counter.used)}`,
  ];
  if (counter.history.length > 0) {
    lines.push("", `Movimientos (últimos ${counter.history.length}):`);
    for (const movimiento of counter.history) {
      const cuando = new Date(movimiento.at).toLocaleString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
      const signo = movimiento.amount > 0 ? "-" : "+";
      lines.push(`${cuando}  ${signo}${formatAmount(Math.abs(movimiento.amount))}`);
    }
  }
  return lines.join("\n");
}

// ─── Memoria local ────────────────────────────────────────────────────────────
// localStorage es un sistema externo a React, así que lo leemos con
// useSyncExternalStore. Cacheamos el string crudo y el objeto parseado porque
// getSnapshot debe devolver la MISMA referencia si nada cambió (si no, loop de renders).

let cachedRaw: string | null = null;
let cachedState: EstadoGuardado = DEFAULT_STATE;
let storageWorks = true; // en modo privado puede fallar: seguimos sólo en memoria
const listeners = new Set<() => void>();

function parseCounter(raw: unknown): Contador | null {
  if (typeof raw !== "object" || raw === null) return null;
  const candidate = raw as Partial<Contador>;
  if (typeof candidate.initial !== "number" || typeof candidate.used !== "number") return null;
  return {
    id: typeof candidate.id === "string" ? candidate.id : newId(),
    label: typeof candidate.label === "string" ? candidate.label : "Contador",
    initial: candidate.initial,
    used: candidate.used,
    history: Array.isArray(candidate.history) ? candidate.history : [],
  };
}

// Entra: el JSON guardado, sale: un estado válido (tolera el formato viejo de 1 solo contador)
function parseState(raw: string | null): EstadoGuardado {
  if (!raw) return DEFAULT_STATE;
  try {
    const saved = JSON.parse(raw) as Record<string, unknown>;

    if (Array.isArray(saved.counters)) {
      const counters = saved.counters.map(parseCounter).filter((c): c is Contador => c !== null);
      const activeId = typeof saved.activeId === "string" ? saved.activeId : "";
      return { counters, activeId };
    }

    // Formato v1: un único contador suelto en la raíz
    const legacy = parseCounter({ ...saved, id: "legacy", label: saved.label ?? "Mi descontador" });
    if (legacy) return { counters: [legacy], activeId: legacy.id };

    return DEFAULT_STATE;
  } catch {
    return DEFAULT_STATE;
  }
}

function readState(): EstadoGuardado {
  if (!storageWorks) return cachedState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedState = parseState(raw);
    }
  } catch {
    storageWorks = false;
  }
  return cachedState;
}

function writeState(next: EstadoGuardado) {
  cachedState = next;
  try {
    cachedRaw = JSON.stringify(next);
    localStorage.setItem(STORAGE_KEY, cachedRaw);
  } catch {
    storageWorks = false;
  }
  listeners.forEach((notify) => notify());
}

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  window.addEventListener("storage", onStoreChange); // otra pestaña tocó los contadores
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

// En el servidor no hay localStorage: se renderiza vacío y al hidratar aparece lo guardado
function getServerSnapshot(): EstadoGuardado {
  return DEFAULT_STATE;
}

// ─── Acciones ─────────────────────────────────────────────────────────────────
// Van fuera del componente: leen el estado fresco del store, así los handlers y
// los atajos de teclado nunca trabajan con una copia vieja.

function updateActive(cambios: Partial<Contador>) {
  const state = readState();
  const active = getActive(state);
  if (!active) return;
  writeState({
    ...state,
    counters: state.counters.map((c) => (c.id === active.id ? { ...c, ...cambios } : c)),
  });
}

function addMovimiento(amount: number) {
  const active = getActive(readState());
  if (!active) return;
  const movimiento: Movimiento = { id: newId(), amount, at: Date.now() };
  updateActive({
    used: round2(active.used + amount),
    history: [movimiento, ...active.history].slice(0, MAX_HISTORY),
  });
}

function undoLast() {
  const active = getActive(readState());
  if (!active || active.history.length === 0) return;
  const [ultimo, ...resto] = active.history;
  updateActive({ used: round2(active.used - ultimo.amount), history: resto });
}

function createCounter(label: string, initial: number) {
  const state = readState();
  const counter: Contador = {
    id: newId(),
    label: label.trim() || `Contador ${state.counters.length + 1}`,
    initial,
    used: 0,
    history: [],
  };
  writeState({ counters: [...state.counters, counter], activeId: counter.id });
}

function deleteCounter(id: string) {
  const state = readState();
  const counters = state.counters.filter((c) => c.id !== id);
  writeState({ counters, activeId: counters[0]?.id ?? "" });
}

function selectCounter(id: string) {
  writeState({ ...readState(), activeId: id });
}

export default function Descontador() {
  const state = useSyncExternalStore(subscribe, readState, getServerSnapshot);
  const active = useMemo(() => getActive(state), [state]);

  // State de UI (no se persiste)
  const [customAmount, setCustomAmount] = useState("");
  const [totalDraft, setTotalDraft] = useState<string | null>(null); // null = espejo del total guardado
  const [showSettings, setShowSettings] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newTotal, setNewTotal] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "ok" | "error">("idle");

  // Atajos de teclado: se suscriben una sola vez, las acciones leen el estado fresco
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const escribiendo =
        target !== null &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (escribiendo || getActive(readState()) === null) return;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        undoLast();
      } else if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      } else if (event.key === " " || event.key === "ArrowUp" || event.key === "+") {
        event.preventDefault();
        addMovimiento(1);
      } else if (event.key === "ArrowDown" || event.key === "-") {
        event.preventDefault();
        addMovimiento(-1);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // La confirmación de reset/borrado se cae sola si el usuario no sigue
  useEffect(() => {
    if (!confirmReset) return;
    const timer = setTimeout(() => setConfirmReset(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmReset]);

  useEffect(() => {
    if (!confirmDelete) return;
    const timer = setTimeout(() => setConfirmDelete(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmDelete]);

  // Lógica pura
  const remaining = active ? round2(active.initial - active.used) : 0;

  const progressPercent = useMemo(() => {
    if (!active || active.initial <= 0) return 0;
    return Math.min(100, Math.max(0, (active.used / active.initial) * 100));
  }, [active]);

  const parsedCustomAmount = useMemo(() => parseAmount(customAmount), [customAmount]);
  const parsedNewTotal = useMemo(() => parseAmount(newTotal), [newTotal]);

  const totalInputValue = totalDraft ?? (active ? active.initial.toString() : "");
  const parsedTotalDraft = useMemo(() => parseAmount(totalInputValue), [totalInputValue]);

  const showSetup = active === null || creating;

  // Handlers
  function handleCustomSubmit(sign: 1 | -1) {
    if (parsedCustomAmount === null) return;
    addMovimiento(parsedCustomAmount * sign);
    setCustomAmount("");
  }

  function handleReset() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    updateActive({ used: 0, history: [] });
    setConfirmReset(false);
  }

  function handleDelete() {
    if (!active) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    deleteCounter(active.id);
    setConfirmDelete(false);
    setShowSettings(false);
    setTotalDraft(null);
  }

  function handleSaveTotal() {
    if (parsedTotalDraft === null) return;
    updateActive({ initial: parsedTotalDraft });
    setTotalDraft(null);
  }

  function handleCreate() {
    if (parsedNewTotal === null) return;
    createCounter(newLabel, parsedNewTotal);
    setNewLabel("");
    setNewTotal("");
    setCreating(false);
    setTotalDraft(null);
  }

  function handleSelect(id: string) {
    selectCounter(id);
    setCreating(false);
    setTotalDraft(null);
    setShowSettings(false);
    setConfirmReset(false);
    setConfirmDelete(false);
  }

  async function handleCopy() {
    if (!active) return;
    try {
      await navigator.clipboard.writeText(buildSummary(active));
      setCopyState("ok");
    } catch {
      setCopyState("error"); // sin permiso de portapapeles (o contexto no seguro)
    }
    setTimeout(() => setCopyState("idle"), 2000);
  }

  return (
    <>
      {/* Fondos decorativos */}
      <div className="fixed inset-0 bg-grid pointer-events-none opacity-50" />
      <div className="fixed inset-0 bg-gradient-to-b from-transparent via-transparent to-gray-50 dark:to-gray-950 pointer-events-none" />

      <main className="relative flex-1 px-6 py-10 max-w-2xl mx-auto w-full">
        <header className="flex items-center justify-between mb-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors group"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="group-hover:-translate-x-0.5 transition-transform">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Volver
          </Link>
          <ThemeToggle />
        </header>

        <div className="mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-teal-600 text-white shadow-lg shadow-sky-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 18l-9.5-9.5-5 5L1 6" />
              <path d="M17 18h6v-6" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Descontador
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Poné un total y cada suma lo va bajando. Se guarda solo en este navegador.
          </p>
        </div>

        {/* Selector de contadores */}
        {state.counters.length > 0 && (
          <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
            {state.counters.map((counter) => {
              const isActive = !creating && active?.id === counter.id;
              return (
                <button
                  key={counter.id}
                  onClick={() => handleSelect(counter.id)}
                  className={`shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-colors border ${
                    isActive
                      ? "bg-sky-500/10 border-sky-300 dark:border-sky-500/40 text-sky-700 dark:text-sky-300"
                      : "bg-white dark:bg-gray-900/70 border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-700"
                  }`}
                >
                  {counter.label}
                  <span className="ml-2 tabular-nums opacity-60">
                    {formatAmount(counter.initial - counter.used)}
                  </span>
                </button>
              );
            })}
            <button
              onClick={() => {
                setCreating(true);
                setShowSettings(false);
              }}
              className="shrink-0 px-4 py-2 rounded-xl text-sm font-semibold border border-dashed border-gray-300 dark:border-gray-700 text-gray-500 dark:text-gray-500 hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
            >
              + Nuevo
            </button>
          </div>
        )}

        {showSetup ? (
          /* Alta de contador: sin total no hay nada que descontar */
          <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40 animate-fade-in">
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
              Nombre (opcional)
            </label>
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Ej: empanadas, cupones, presupuesto"
              className="w-full px-4 py-3 mb-5 rounded-xl text-base font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all"
            />

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              ¿De cuánto arrancás?
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                inputMode="decimal"
                value={newTotal}
                onChange={(e) => setNewTotal(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                placeholder="200"
                className="flex-1 min-w-0 px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all"
              />
              <button
                onClick={handleCreate}
                disabled={parsedNewTotal === null}
                className="px-6 py-3 rounded-xl bg-gradient-to-br from-sky-500 to-teal-600 text-white font-semibold shadow-lg hover:shadow-sky-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Empezar
              </button>
            </div>

            {creating && state.counters.length > 0 && (
              <button
                onClick={() => setCreating(false)}
                className="mt-4 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
              >
                Cancelar
              </button>
            )}
          </div>
        ) : (
          active && (
            <>
              {/* Card principal */}
              <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
                <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-sky-50 to-teal-50 dark:from-sky-500/10 dark:to-teal-500/10 border border-sky-200 dark:border-sky-500/30 text-center mb-6">
                  <p className="text-xs font-medium text-sky-700/70 dark:text-sky-300/70 uppercase tracking-wider mb-2">
                    {active.label}
                  </p>
                  <p
                    className={`text-6xl sm:text-7xl font-bold tabular-nums bg-gradient-to-br bg-clip-text text-transparent ${
                      remaining < 0
                        ? "from-rose-600 to-red-600 dark:from-rose-400 dark:to-red-400"
                        : "from-sky-600 to-teal-600 dark:from-sky-400 dark:to-teal-400"
                    }`}
                  >
                    {formatAmount(remaining)}
                  </p>

                  <div className="mt-5 h-2 w-full rounded-full bg-sky-200/60 dark:bg-sky-500/20 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-teal-500 transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-center gap-4 text-xs text-gray-600 dark:text-gray-400 tabular-nums">
                    <span>
                      Inicial{" "}
                      <strong className="text-gray-900 dark:text-gray-100">
                        {formatAmount(active.initial)}
                      </strong>
                    </span>
                    <span className="text-gray-300 dark:text-gray-700">·</span>
                    <span>
                      Descontado{" "}
                      <strong className="text-gray-900 dark:text-gray-100">
                        {formatAmount(active.used)}
                      </strong>
                    </span>
                  </div>

                  {remaining < 0 && (
                    <p className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
                      Te pasaste del total por {formatAmount(Math.abs(remaining))}.
                    </p>
                  )}
                </div>

                {/* Botón principal: sumar 1 = descontar 1 del restante.
                    Al lado, el -1 para arreglar al toque una suma de más. */}
                <div className="flex gap-3 mb-3">
                  <button
                    onClick={() => addMovimiento(1)}
                    className="flex-1 py-5 rounded-2xl bg-gradient-to-br from-sky-500 to-teal-600 text-white text-xl font-bold shadow-lg hover:shadow-sky-500/30 active:scale-[0.98] transition-all"
                  >
                    +1
                  </button>
                  <button
                    onClick={() => addMovimiento(-1)}
                    aria-label="Devolver 1"
                    className="w-20 shrink-0 py-5 rounded-2xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xl font-bold active:scale-[0.98] transition-all"
                  >
                    −1
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3 mb-5">
                  {QUICK_AMOUNTS.map((amount) => (
                    <button
                      key={amount}
                      onClick={() => addMovimiento(amount)}
                      className="py-3 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold text-sm transition-colors"
                    >
                      +{amount}
                    </button>
                  ))}
                </div>

                {/* Cantidad libre (acepta decimales: 12,5) */}
                <div className="flex gap-2 mb-5">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCustomSubmit(1)}
                    placeholder="Otra cantidad"
                    className="flex-1 min-w-0 px-4 py-3 rounded-xl text-base font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all"
                  />
                  <button
                    onClick={() => handleCustomSubmit(1)}
                    disabled={parsedCustomAmount === null}
                    className="px-4 py-3 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Descontar
                  </button>
                  <button
                    onClick={() => handleCustomSubmit(-1)}
                    disabled={parsedCustomAmount === null}
                    className="px-4 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Devolver
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <button
                    onClick={undoLast}
                    disabled={active.history.length === 0}
                    className="py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 dark:text-gray-300 font-semibold transition-colors text-sm"
                  >
                    Deshacer
                  </button>
                  <button
                    onClick={handleCopy}
                    className="py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold transition-colors text-sm"
                  >
                    {copyState === "ok" ? "¡Copiado!" : copyState === "error" ? "No se pudo" : "Copiar"}
                  </button>
                  <button
                    onClick={handleReset}
                    disabled={active.used === 0 && active.history.length === 0}
                    className={`py-3 rounded-xl font-semibold transition-colors text-sm disabled:opacity-40 disabled:cursor-not-allowed ${
                      confirmReset
                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        : "bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {confirmReset ? "¿Seguro?" : "Reiniciar"}
                  </button>
                  <button
                    onClick={() => setShowSettings((prev) => !prev)}
                    className="py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold transition-colors text-sm"
                  >
                    {showSettings ? "Cerrar" : "Ajustes"}
                  </button>
                  {/* En celular son 5 botones en 2 columnas: este va último y a lo ancho */}
                  <TelegramButton getText={() => buildSummary(active)} className="col-span-2 sm:col-span-1 px-2" />
                </div>

                <p className="mt-4 text-xs text-gray-500 dark:text-gray-500 text-center hidden sm:block">
                  Atajos: <kbd className="font-sans font-semibold">Espacio</kbd> o{" "}
                  <kbd className="font-sans font-semibold">↑</kbd> descuenta 1 ·{" "}
                  <kbd className="font-sans font-semibold">↓</kbd> devuelve 1 ·{" "}
                  <kbd className="font-sans font-semibold">Ctrl+Z</kbd> deshace
                </p>
              </div>

              {/* Ajustes: nombre, total y borrado */}
              {showSettings && (
                <div className="mt-6 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40 animate-fade-in">
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
                    Ajustes
                  </h2>

                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                    Nombre
                  </label>
                  <input
                    type="text"
                    value={active.label}
                    onChange={(e) => updateActive({ label: e.target.value })}
                    placeholder="Ej: empanadas, cupones, stock"
                    className="w-full px-4 py-3 mb-5 rounded-xl text-base font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all"
                  />

                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                    Total inicial
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={totalInputValue}
                      onChange={(e) => setTotalDraft(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSaveTotal()}
                      className="flex-1 min-w-0 px-4 py-3 rounded-xl text-base font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all"
                    />
                    <button
                      onClick={handleSaveTotal}
                      disabled={parsedTotalDraft === null || parsedTotalDraft === active.initial}
                      className="px-5 py-3 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      Guardar
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                    Cambiar el total no borra lo descontado: el restante se recalcula.
                  </p>

                  <button
                    onClick={handleDelete}
                    className={`mt-6 w-full py-3 rounded-xl font-semibold text-sm transition-colors ${
                      confirmDelete
                        ? "bg-rose-500 text-white"
                        : "bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20"
                    }`}
                  >
                    {confirmDelete ? "Tocá de nuevo para borrarlo" : "Eliminar este contador"}
                  </button>
                </div>
              )}

              {/* Historial */}
              {active.history.length > 0 && (
                <div className="mt-6 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40 animate-fade-in">
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
                    Movimientos ({active.history.length})
                  </h2>
                  <div className="max-h-80 overflow-y-auto">
                    <ul className="text-sm">
                      {active.history.map((movimiento) => (
                        <li
                          key={movimiento.id}
                          className="flex items-center justify-between py-2.5 border-b border-gray-100 dark:border-gray-800/50 last:border-0"
                        >
                          <span
                            className={`font-semibold tabular-nums ${
                              movimiento.amount > 0
                                ? "text-sky-600 dark:text-sky-400"
                                : "text-gray-500 dark:text-gray-400"
                            }`}
                          >
                            {movimiento.amount > 0 ? "−" : "+"}
                            {formatAmount(Math.abs(movimiento.amount))}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-500 tabular-nums">
                            {new Date(movimiento.at).toLocaleTimeString("es-AR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </>
          )
        )}

        <div className="mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
          Tip: el conteo queda guardado en este navegador aunque cierres la pestaña.
        </div>
      </main>
    </>
  );
}
