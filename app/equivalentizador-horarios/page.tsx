"use client";

// Equivalentizador de horarios: anclás una hora real (18:27) a la hora en que arranca tu día (06:00)
// y muestra, hora por hora, qué hora "de tu día" es cada hora del reloj.

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";

type Ajustes = {
  realAnchor: string; // hora del reloj, formato "HH:MM"
  dayStart: string; // en qué hora de tu día se convierte
};

const STORAGE_KEY = "equivalentizador-horarios";
const MINUTES_PER_DAY = 24 * 60;
const DEFAULT_AJUSTES: Ajustes = { realAnchor: "18:27", dayStart: "06:00" };

// ─── Helpers puros ────────────────────────────────────────────────────────────

const pad = (n: number) => n.toString().padStart(2, "0");

// Entra: "18:27", sale: minutos desde medianoche (o null si no es una hora válida)
function parseTime(text: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function formatHHMM(minutes: number): string {
  const normalized = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${pad(Math.floor(normalized / 60))}:${pad(normalized % 60)}`;
}

function format12h(minutes: number): string {
  const normalized = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours24 = Math.floor(normalized / 60);
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${pad(normalized % 60)} ${hours24 < 12 ? "am" : "pm"}`;
}

// ─── Memoria local (el ancla se recuerda entre visitas) ───────────────────────
// localStorage es externo a React: se lee con useSyncExternalStore y se cachea
// el objeto parseado para devolver siempre la misma referencia si nada cambió.

let cachedRaw: string | null = null;
let cachedAjustes: Ajustes = DEFAULT_AJUSTES;
let storageWorks = true;
const listeners = new Set<() => void>();

function readAjustes(): Ajustes {
  if (!storageWorks) return cachedAjustes;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedAjustes = DEFAULT_AJUSTES;
      if (raw) {
        const saved = JSON.parse(raw) as Partial<Ajustes>;
        cachedAjustes = {
          realAnchor: typeof saved.realAnchor === "string" ? saved.realAnchor : DEFAULT_AJUSTES.realAnchor,
          dayStart: typeof saved.dayStart === "string" ? saved.dayStart : DEFAULT_AJUSTES.dayStart,
        };
      }
    }
  } catch {
    storageWorks = false; // storage corrupto o bloqueado: seguimos en memoria
  }
  return cachedAjustes;
}

function writeAjustes(next: Ajustes) {
  cachedAjustes = next;
  try {
    cachedRaw = JSON.stringify(next);
    localStorage.setItem(STORAGE_KEY, cachedRaw);
  } catch {
    storageWorks = false;
  }
  listeners.forEach((notify) => notify());
}

function subscribeAjustes(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getAjustesServerSnapshot(): Ajustes {
  return DEFAULT_AJUSTES;
}

// ─── Reloj ────────────────────────────────────────────────────────────────────
// El snapshot es el minuto actual: cambia como mucho una vez por minuto, así que
// no dispara renders de más. En el servidor devuelve null (no hay "ahora" que valga).

function subscribeClock(onStoreChange: () => void) {
  const timer = setInterval(onStoreChange, 15000);
  return () => clearInterval(timer);
}

function getClockSnapshot(): number | null {
  return Math.floor(Date.now() / 60000);
}

function getClockServerSnapshot(): number | null {
  return null;
}

export default function EquivalentizadorHorarios() {
  const ajustes = useSyncExternalStore(subscribeAjustes, readAjustes, getAjustesServerSnapshot);
  const currentMinuteStamp = useSyncExternalStore(subscribeClock, getClockSnapshot, getClockServerSnapshot);
  const [showAll, setShowAll] = useState(false);

  // Lógica pura
  const anchorMinutes = useMemo(() => parseTime(ajustes.realAnchor), [ajustes.realAnchor]);
  const dayStartMinutes = useMemo(() => parseTime(ajustes.dayStart), [ajustes.dayStart]);

  // Cuánto hay que sumarle a la hora real para obtener la hora de tu día
  const offset = useMemo(() => {
    if (anchorMinutes === null || dayStartMinutes === null) return null;
    return ((dayStartMinutes - anchorMinutes) % MINUTES_PER_DAY + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  }, [anchorMinutes, dayStartMinutes]);

  const nowMinutes = useMemo(() => {
    if (currentMinuteStamp === null) return null;
    const now = new Date(currentMinuteStamp * 60000);
    return now.getHours() * 60 + now.getMinutes();
  }, [currentMinuteStamp]);

  // Una fila por hora, arrancando en el ancla: 18:27 → 06:00, 19:27 → 07:00, ...
  const rows = useMemo(() => {
    if (anchorMinutes === null || dayStartMinutes === null) return [];
    return Array.from({ length: 24 }, (_, index) => ({
      index,
      real: (anchorMinutes + index * 60) % MINUTES_PER_DAY,
      personal: (dayStartMinutes + index * 60) % MINUTES_PER_DAY,
    }));
  }, [anchorMinutes, dayStartMinutes]);

  // Fila donde cae el momento actual (para resaltarla)
  const currentRowIndex = useMemo(() => {
    if (nowMinutes === null || anchorMinutes === null) return null;
    return Math.floor((((nowMinutes - anchorMinutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY / 60);
  }, [nowMinutes, anchorMinutes]);

  const visibleRows = showAll ? rows : rows.slice(0, 12);

  // Texto para Telegram: las 24 equivalencias, para tenerlas a mano en el celu
  function buildMessage(): string {
    const lines = ["Reloj real → tu día"];
    for (const row of rows) lines.push(`${formatHHMM(row.real)} → ${formatHHMM(row.personal)}`);
    return lines.join("\n");
  }

  // Handlers
  function handleAnchorChange(value: string) {
    writeAjustes({ ...ajustes, realAnchor: value });
  }

  function handleDayStartChange(value: string) {
    writeAjustes({ ...ajustes, dayStart: value });
  }

  function handleUseNow() {
    const now = new Date();
    handleAnchorChange(`${pad(now.getHours())}:${pad(now.getMinutes())}`);
  }

  const inputClass =
    "px-4 py-3 rounded-xl text-lg font-semibold tabular-nums bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all";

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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-lg shadow-violet-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="12" r="7" />
              <path d="M9 8.5V12l2.5 1.5" />
              <path d="M18 9l3 3-3 3" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Equivalentizador de Horarios
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Anclá una hora del reloj al inicio de tu día y mirá la equivalencia hora por hora.
          </p>
        </div>

        {/* Ancla */}
        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                Cuando el reloj marca
              </label>
              <div className="flex gap-2">
                <input
                  type="time"
                  value={ajustes.realAnchor}
                  onChange={(e) => handleAnchorChange(e.target.value)}
                  className={`flex-1 min-w-0 ${inputClass}`}
                />
                <button
                  onClick={handleUseNow}
                  className="px-4 py-3 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 font-semibold text-sm transition-colors"
                >
                  Ahora
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                para vos son las
              </label>
              <input
                type="time"
                value={ajustes.dayStart}
                onChange={(e) => handleDayStartChange(e.target.value)}
                className={`w-full ${inputClass}`}
              />
            </div>
          </div>

          {offset === null ? (
            <p className="mt-6 text-sm text-gray-500 dark:text-gray-500 text-center">
              Completá las dos horas para ver las equivalencias.
            </p>
          ) : (
            <div className="mt-6 p-6 rounded-2xl bg-gradient-to-br from-violet-50 to-fuchsia-50 dark:from-violet-500/10 dark:to-fuchsia-500/10 border border-violet-200 dark:border-violet-500/30 text-center">
              <p className="text-xs font-medium text-violet-700/70 dark:text-violet-300/70 uppercase tracking-wider mb-2">
                {nowMinutes === null ? "Ahora" : `Ahora son las ${formatHHMM(nowMinutes)} reales`}
              </p>
              <p className="text-5xl sm:text-6xl font-bold tabular-nums bg-gradient-to-br from-violet-600 to-fuchsia-600 dark:from-violet-400 dark:to-fuchsia-400 bg-clip-text text-transparent">
                {nowMinutes === null ? "--:--" : formatHHMM(nowMinutes + offset)}
              </p>
              {nowMinutes !== null && (
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                  {format12h(nowMinutes + offset)} en tu día
                </p>
              )}
            </div>
          )}
        </div>

        {/* Tabla de equivalencias */}
        {rows.length > 0 && (
          <div className="mt-6 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40 animate-fade-in">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-500 uppercase tracking-wider">
                  <th className="text-left py-2 font-medium">Reloj real</th>
                  <th className="text-right py-2 font-medium">Tu día</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => {
                  const isNow = row.index === currentRowIndex;
                  return (
                    <tr
                      key={row.index}
                      className={`border-b border-gray-100 dark:border-gray-800/50 last:border-0 ${
                        isNow ? "bg-violet-500/5" : ""
                      }`}
                    >
                      <td className="py-3 tabular-nums font-semibold text-gray-700 dark:text-gray-300">
                        {formatHHMM(row.real)}
                        {isNow && (
                          <span className="ml-2 text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                            ahora
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <span className="tabular-nums font-bold text-violet-600 dark:text-violet-400">
                          {formatHHMM(row.personal)}
                        </span>
                        <span className="ml-2 text-xs text-gray-500 dark:text-gray-500">
                          {format12h(row.personal)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                onClick={() => setShowAll((prev) => !prev)}
                className="w-full py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold transition-colors text-sm"
              >
                {showAll ? "Ver menos" : "Ver las 24 horas"}
              </button>
              <TelegramButton getText={buildMessage} />
            </div>
          </div>
        )}

        {offset !== null && (
          <div className="mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
            Tu día va corrido {formatHHMM(offset)} respecto del reloj. El ancla queda guardada en este navegador.
          </div>
        )}
      </main>
    </>
  );
}
