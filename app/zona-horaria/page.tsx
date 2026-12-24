"use client";

// Zona horaria: si acá son las 15:00, ¿qué hora es en Madrid? Elegís ciudades y las ves
// todas juntas, con la diferencia y si allá ya es otro día.

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";
import { useStoredState } from "../components/useStoredState";

type Zona = {
  id: string; // nombre IANA
  label: string;
};

const ZONAS: Zona[] = [
  { id: "America/Argentina/Buenos_Aires", label: "Buenos Aires" },
  { id: "America/Montevideo", label: "Montevideo" },
  { id: "America/Santiago", label: "Santiago de Chile" },
  { id: "America/Sao_Paulo", label: "San Pablo" },
  { id: "America/Bogota", label: "Bogotá" },
  { id: "America/Lima", label: "Lima" },
  { id: "America/Mexico_City", label: "Ciudad de México" },
  { id: "America/New_York", label: "Nueva York" },
  { id: "America/Chicago", label: "Chicago" },
  { id: "America/Denver", label: "Denver" },
  { id: "America/Los_Angeles", label: "Los Ángeles" },
  { id: "Europe/Madrid", label: "Madrid" },
  { id: "Europe/Lisbon", label: "Lisboa" },
  { id: "Europe/London", label: "Londres" },
  { id: "Europe/Paris", label: "París" },
  { id: "Europe/Berlin", label: "Berlín" },
  { id: "Europe/Rome", label: "Roma" },
  { id: "Europe/Moscow", label: "Moscú" },
  { id: "Africa/Johannesburg", label: "Johannesburgo" },
  { id: "Asia/Jerusalem", label: "Jerusalén" },
  { id: "Asia/Dubai", label: "Dubái" },
  { id: "Asia/Kolkata", label: "India" },
  { id: "Asia/Shanghai", label: "Shanghái" },
  { id: "Asia/Seoul", label: "Seúl" },
  { id: "Asia/Tokyo", label: "Tokio" },
  { id: "Australia/Sydney", label: "Sídney" },
  { id: "Pacific/Auckland", label: "Auckland" },
];

const STORAGE_KEY = "zona-horaria-ciudades";
const ZONAS_POR_DEFECTO = ["Europe/Madrid", "America/New_York", "America/Mexico_City"];

// Constante fuera del componente: useStoredState necesita identidad estable
function reviveZonas(raw: unknown): string[] {
  if (!Array.isArray(raw)) return ZONAS_POR_DEFECTO;
  const validas = raw.filter((id): id is string => typeof id === "string" && ZONAS.some((z) => z.id === id));
  return validas.length > 0 ? validas : ZONAS_POR_DEFECTO;
}

const pad = (n: number) => n.toString().padStart(2, "0");

// Entra: "18:27", sale: minutos desde medianoche (o null si no es válida)
function parseTime(text: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

// Entra: un instante y una zona, sale: qué hora y qué día es allá
function horaEnZona(instant: Date, timeZone: string) {
  const fecha = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant); // "2026-08-09", ordenable como string

  const hora = new Intl.DateTimeFormat("es-AR", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(instant);

  return { fecha, hora };
}

// La diferencia se muestra como "+5 h" o "-3:30 h"
function formatDiferencia(minutes: number): string {
  if (minutes === 0) return "misma hora";
  const signo = minutes > 0 ? "+" : "−";
  const abs = Math.abs(minutes);
  const horas = Math.floor(abs / 60);
  const resto = abs % 60;
  return resto === 0 ? `${signo}${horas} h` : `${signo}${horas}:${pad(resto)} h`;
}

// ─── Reloj ────────────────────────────────────────────────────────────────────
// El snapshot es el minuto actual, así no re-renderiza más de una vez por minuto.
// En el servidor es null: no existe un "ahora" que valga para todos.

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

export default function ZonaHoraria() {
  const [seleccionadas, setSeleccionadas] = useStoredState(STORAGE_KEY, ZONAS_POR_DEFECTO, reviveZonas);
  const currentMinuteStamp = useSyncExternalStore(subscribeClock, getClockSnapshot, getClockServerSnapshot);
  const [customTime, setCustomTime] = useState<string | null>(null); // null = hora actual, en vivo

  // Lógica pura
  const instant = useMemo(() => {
    if (currentMinuteStamp === null) return null;
    const base = new Date(currentMinuteStamp * 60000);
    if (customTime === null) return base;
    const minutes = parseTime(customTime);
    if (minutes === null) return base;
    const elegido = new Date(base);
    elegido.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    return elegido;
  }, [currentMinuteStamp, customTime]);

  const zonaLocal = useMemo(() => {
    if (instant === null) return null;
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }, [instant]);

  const horaLocal = instant === null ? "" : `${pad(instant.getHours())}:${pad(instant.getMinutes())}`;

  const filas = useMemo(() => {
    if (instant === null || zonaLocal === null) return [];
    const local = horaEnZona(instant, zonaLocal);
    const localMinutos = parseTime(local.hora) ?? 0;

    return seleccionadas.map((id) => {
      const zona = ZONAS.find((z) => z.id === id);
      const info = horaEnZona(instant, id);
      const diaDelta = Math.round(
        (Date.parse(`${info.fecha}T00:00:00Z`) - Date.parse(`${local.fecha}T00:00:00Z`)) / 86400000,
      );
      const diferencia = (parseTime(info.hora) ?? 0) - localMinutos + diaDelta * 1440;
      return {
        id,
        label: zona?.label ?? id,
        hora: info.hora,
        diaDelta,
        diferencia,
      };
    });
  }, [instant, zonaLocal, seleccionadas]);

  const disponibles = useMemo(
    () => ZONAS.filter((zona) => !seleccionadas.includes(zona.id)),
    [seleccionadas],
  );

  // Texto para Telegram: la hora de acá y la de cada ciudad, con la diferencia
  function buildMessage(): string {
    const lugar = zonaLocal === null ? "acá" : `en ${zonaLocal.split("/").pop()?.replace(/_/g, " ")}`;
    const lines = [`Si ${lugar} son las ${customTime ?? horaLocal}:`];
    for (const fila of filas) {
      const dia = fila.diaDelta > 0 ? ", mañana" : fila.diaDelta < 0 ? ", ayer" : "";
      lines.push(`- ${fila.label}: ${fila.hora} (${formatDiferencia(fila.diferencia)}${dia})`);
    }
    return lines.join("\n");
  }

  // Handlers
  function handleAgregar(id: string) {
    if (id === "" || seleccionadas.includes(id)) return;
    setSeleccionadas([...seleccionadas, id]);
  }

  function handleQuitar(id: string) {
    setSeleccionadas(seleccionadas.filter((zona) => zona !== id));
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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-indigo-600 text-white shadow-lg shadow-rose-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Zona Horaria
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Qué hora es allá cuando acá son las que vos digas.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
            Si acá son las
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="time"
              value={customTime ?? horaLocal}
              onChange={(e) => setCustomTime(e.target.value)}
              className="flex-1 min-w-0 px-4 py-3 rounded-xl text-lg font-semibold tabular-nums bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 transition-all"
            />
            <button
              onClick={() => setCustomTime(null)}
              disabled={customTime === null}
              className="px-4 py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Ahora
            </button>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-500">
            {zonaLocal === null
              ? "Tu zona horaria"
              : `Tu zona: ${zonaLocal.split("/").pop()?.replace(/_/g, " ")}${customTime === null ? " · en vivo" : ""}`}
          </p>

          {/* Ciudades */}
          <div className="mt-6 space-y-3">
            {filas.map((fila) => (
              <div
                key={fila.id}
                className="flex items-center gap-3 p-4 rounded-2xl border border-gray-200 dark:border-gray-800"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {fila.label}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-500">
                    {formatDiferencia(fila.diferencia)}
                    {fila.diaDelta > 0 && " · mañana"}
                    {fila.diaDelta < 0 && " · ayer"}
                  </p>
                </div>
                <span className="text-2xl font-bold tabular-nums bg-gradient-to-br from-rose-600 to-indigo-600 dark:from-rose-400 dark:to-indigo-400 bg-clip-text text-transparent">
                  {fila.hora}
                </span>
                <button
                  onClick={() => handleQuitar(fila.id)}
                  aria-label={`Quitar ${fila.label}`}
                  className="shrink-0 p-2 rounded-lg text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}

            {filas.length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-500 text-center py-4">
                Agregá una ciudad para empezar.
              </p>
            )}
          </div>

          {filas.length > 0 && (
            <div className="mt-4 text-center">
              <TelegramButton variant="link" getText={buildMessage} />
            </div>
          )}

          {disponibles.length > 0 && (
            <select
              value=""
              onChange={(e) => handleAgregar(e.target.value)}
              className="mt-4 w-full px-4 py-3 rounded-xl text-sm font-semibold bg-gray-50 dark:bg-gray-800/60 border border-dashed border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400 outline-none focus:border-rose-500 transition-all"
            >
              <option value="">+ Agregar ciudad</option>
              {disponibles.map((zona) => (
                <option key={zona.id} value={zona.id}>
                  {zona.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
          Los horarios de verano se aplican solos: cada ciudad usa su regla del día de hoy.
        </div>
      </main>
    </>
  );
}
