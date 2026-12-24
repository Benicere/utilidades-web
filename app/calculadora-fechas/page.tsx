"use client";

// Calculadora de Fechas: diferencia entre fechas, sumar/restar días
// Cuenta días vividos (02/05 a 31/05 = 30 días), flujo Enter optimizado

import { useMemo, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";

type Mode = "diferencia" | "sumar" | "restar";

// "2026-05-02" → "02/05/2026"
function formatFecha(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function daysBetween(date1: Date, date2: Date): number {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  d1.setHours(0, 0, 0, 0);
  d2.setHours(0, 0, 0, 0);
  const time = Math.abs(d2.getTime() - d1.getTime());
  return Math.floor(time / (1000 * 60 * 60 * 24)) + 1;
}

export default function CalculadoraFechas() {
  const [mode, setMode] = useState<Mode>("diferencia");
  const [date1, setDate1] = useState("");
  const [date2, setDate2] = useState("");
  const [days, setDays] = useState("");

  const modes = [
    { id: "diferencia" as const, label: "Diferencia entre fechas" },
    { id: "sumar" as const, label: "Sumar días" },
    { id: "restar" as const, label: "Restar días" },
  ];

  const result = useMemo(() => {
    if (mode === "diferencia") {
      if (!date1 || !date2) return null;
      const d1 = new Date(date1);
      const d2 = new Date(date2);
      return daysBetween(d1, d2);
    }

    if (mode === "sumar" || mode === "restar") {
      if (!date1 || !days || isNaN(parseInt(days))) return null;
      const d = new Date(date1);
      const daysNum = parseInt(days);
      if (mode === "sumar") {
        d.setDate(d.getDate() + daysNum);
      } else {
        d.setDate(d.getDate() - daysNum);
      }
      return d.toISOString().split("T")[0];
    }

    return null;
  }, [mode, date1, date2, days]);

  // Texto para Telegram: la cuenta completa, no sólo el número
  function buildMessage(): string {
    if (result === null) return "";
    if (typeof result === "number") {
      return `Del ${formatFecha(date1)} al ${formatFecha(date2)}: ${result} ${result === 1 ? "día" : "días"} (contando los dos)`;
    }
    const signo = mode === "sumar" ? "+" : "−";
    return `${formatFecha(date1)} ${signo} ${days} días = ${formatFecha(result)}`;
  }

  return (
    <>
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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white shadow-lg shadow-cyan-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Calculadora de Fechas
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Días entre fechas, sumas y restas.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <div className="mb-6">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">¿Qué querés calcular?</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 bg-gray-100 dark:bg-gray-800/50 rounded-xl">
              {modes.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setMode(m.id);
                    setDate1("");
                    setDate2("");
                    setDays("");
                  }}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                    mode === m.id
                      ? "bg-white dark:bg-gray-900 text-cyan-600 dark:text-cyan-400 shadow-sm"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 mb-6">
            {(mode === "diferencia" || mode === "sumar" || mode === "restar") && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Fecha
                </label>
                <input
                  type="date"
                  value={date1}
                  onChange={(e) => setDate1(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      if (mode === "diferencia") {
                        document.getElementById("date2-input")?.focus();
                      } else {
                        document.getElementById("days-input")?.focus();
                      }
                    }
                  }}
                  className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all"
                />
              </div>
            )}

            {mode === "diferencia" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Hasta
                </label>
                <input
                  id="date2-input"
                  type="date"
                  value={date2}
                  onChange={(e) => setDate2(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.currentTarget.blur();
                    }
                  }}
                  className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all"
                />
              </div>
            )}

            {(mode === "sumar" || mode === "restar") && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Días
                </label>
                <input
                  id="days-input"
                  type="number"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder="0"
                  className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all"
                />
              </div>
            )}
          </div>

          {result !== null && (
            <div className="p-6 rounded-2xl bg-gradient-to-br from-cyan-50 to-indigo-50 dark:from-cyan-500/10 dark:to-indigo-500/10 border border-cyan-200 dark:border-cyan-500/30 text-center animate-fade-in">
              <p className="text-sm font-medium text-cyan-700 dark:text-cyan-300 mb-2">
                Resultado
              </p>
              <p className="text-5xl font-bold bg-gradient-to-br from-cyan-600 to-indigo-600 dark:from-cyan-400 dark:to-indigo-400 bg-clip-text text-transparent tracking-tight">
                {typeof result === "string" ? result : `${result} ${result === 1 ? "día" : "días"}`}
              </p>
              <TelegramButton variant="link" className="mt-4" getText={buildMessage} />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
