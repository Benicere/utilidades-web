"use client";

// Porcentaje: calcula %, descuentos, aumentos y qué porcentaje es X de Y
// Cálculo reactivo con 4 modos diferentes

import { useMemo, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";

type Mode = "cuanto-es" | "que-porcentaje" | "aumento" | "descuento";

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "";
  if (Number.isInteger(n)) return n.toString();
  return n.toFixed(6).replace(/\.?0+$/, "");
}

export default function Porcentaje() {
  const [mode, setMode] = useState<Mode>("cuanto-es");
  const [values, setValues] = useState({ base: "", pct: "", valor: "", aumento: "", result: "" });

  function handleChange(field: keyof typeof values, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  function reset() {
    setValues({ base: "", pct: "", valor: "", aumento: "", result: "" });
  }

  const { result, error } = useMemo(() => {
    const base = parseFloat(values.base);
    const pct = parseFloat(values.pct);
    const valor = parseFloat(values.valor);
    const aumento = parseFloat(values.aumento);

    switch (mode) {
      case "cuanto-es":
        if (isNaN(base) || isNaN(pct) || values.base === "" || values.pct === "") {
          return { result: null, error: null };
        }
        return { result: formatNumber((base * pct) / 100), error: null };

      case "que-porcentaje":
        if (isNaN(base) || isNaN(valor) || values.base === "" || values.valor === "") {
          return { result: null, error: null };
        }
        if (base === 0) return { result: null, error: "Base no puede ser 0." };
        return { result: formatNumber((valor / base) * 100), error: null };

      case "aumento":
        if (isNaN(base) || isNaN(aumento) || values.base === "" || values.aumento === "") {
          return { result: null, error: null };
        }
        return { result: formatNumber(base + (base * aumento) / 100), error: null };

      case "descuento":
        if (isNaN(base) || isNaN(aumento) || values.base === "" || values.aumento === "") {
          return { result: null, error: null };
        }
        return { result: formatNumber(base - (base * aumento) / 100), error: null };
    }
  }, [values, mode]);

  // Texto para Telegram: la cuenta entera, así se entiende sin abrir la página
  function buildMessage(): string {
    if (result === null) return "";
    switch (mode) {
      case "cuanto-es":
        return `${values.pct}% de ${values.base} = ${result}`;
      case "que-porcentaje":
        return `${values.valor} es el ${result}% de ${values.base}`;
      case "aumento":
        return `${values.base} + ${values.aumento}% = ${result}`;
      case "descuento":
        return `${values.base} − ${values.aumento}% = ${result}`;
    }
  }

  const modes = [
    { id: "cuanto-es", label: "¿Cuánto es el X%?" },
    { id: "que-porcentaje", label: "¿Qué % es X de Y?" },
    { id: "aumento", label: "Aumento %" },
    { id: "descuento", label: "Descuento %" },
  ] as const;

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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="7" cy="6" r="1.5" />
              <circle cx="17" cy="18" r="1.5" />
              <path d="M16 8l-8 8" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Porcentaje
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Calcula %, descuentos y aumentos.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <div className="mb-6">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">¿Qué querés calcular?</p>
            <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-gray-800/50 rounded-xl">
              {modes.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setMode(m.id);
                    reset();
                  }}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                    mode === m.id
                      ? "bg-white dark:bg-gray-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 mb-6">
            {mode === "cuanto-es" && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Valor base
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={values.base}
                    onChange={(e) => handleChange("base", e.target.value)}
                    placeholder="0"
                    className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Porcentaje (%)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={values.pct}
                    onChange={(e) => handleChange("pct", e.target.value)}
                    placeholder="0"
                    className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                  />
                </div>
              </>
            )}

            {mode === "que-porcentaje" && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Total (100%)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={values.base}
                    onChange={(e) => handleChange("base", e.target.value)}
                    placeholder="0"
                    className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Valor
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={values.valor}
                    onChange={(e) => handleChange("valor", e.target.value)}
                    placeholder="0"
                    className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                  />
                </div>
              </>
            )}

            {(mode === "aumento" || mode === "descuento") && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Valor original
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={values.base}
                    onChange={(e) => handleChange("base", e.target.value)}
                    placeholder="0"
                    className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {mode === "aumento" ? "Aumento" : "Descuento"} (%)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={values.aumento}
                    onChange={(e) => handleChange("aumento", e.target.value)}
                    placeholder="0"
                    className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                  />
                </div>
              </>
            )}
          </div>

          <button
            onClick={reset}
            className="w-full py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold transition-colors text-sm"
          >
            Limpiar
          </button>

          {error && (
            <div className="mt-5 p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-400 text-sm flex items-start gap-3 animate-fade-in">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              {error}
            </div>
          )}

          {result !== null && !error && (
            <div className="mt-5 p-6 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-500/10 dark:to-teal-500/10 border border-emerald-200 dark:border-emerald-500/30 text-center animate-fade-in">
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300 mb-2">
                Resultado
              </p>
              <p className="text-5xl font-bold bg-gradient-to-br from-emerald-600 to-teal-600 dark:from-emerald-400 dark:to-teal-400 bg-clip-text text-transparent tracking-tight">
                {result}
              </p>
              <TelegramButton variant="link" className="mt-4" getText={buildMessage} />
            </div>
          )}
        </div>

        <div className="mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
          Tip: cambia de modo con los botones de arriba.
        </div>
      </main>
    </>
  );
}
