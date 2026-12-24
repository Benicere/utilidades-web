"use client";

// Regla de 3: despeja el 4to valor (A→B y C→X)
// Cálculo reactivo: resultado aparece automáticamente al completar los 3 valores

import { useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";

type Field = "a" | "b" | "c" | "x";

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "";
  if (Number.isInteger(n)) return n.toString();
  return n.toFixed(6).replace(/\.?0+$/, "");
}

// Entra: los 3 valores cargados y cuál falta; sale: el 4to despejado o el error.
// Puro: sin state ni efectos, se puede llamar directo en render.
function despejar(
  values: Record<Field, string>,
  missing: Field,
): { result: string | null; error: string | null } {
  const fields: Field[] = ["a", "b", "c", "x"];
  const nums: Record<Field, number> = { a: NaN, b: NaN, c: NaN, x: NaN };

  for (const f of fields) {
    if (f === missing) continue;
    const raw = values[f].trim();
    if (raw === "") return { result: null, error: null };
    const n = parseFloat(raw);
    if (isNaN(n)) return { result: null, error: null };
    nums[f] = n;
  }

  let res: number;
  switch (missing) {
    case "x":
      if (nums.a === 0) return { result: null, error: "A no puede ser 0." };
      res = (nums.b * nums.c) / nums.a;
      break;
    case "c":
      if (nums.b === 0) return { result: null, error: "B no puede ser 0." };
      res = (nums.a * nums.x) / nums.b;
      break;
    case "b":
      if (nums.c === 0) return { result: null, error: "C no puede ser 0." };
      res = (nums.a * nums.x) / nums.c;
      break;
    case "a":
      if (nums.x === 0) return { result: null, error: "X no puede ser 0." };
      res = (nums.b * nums.c) / nums.x;
      break;
  }

  return { result: formatNumber(res!), error: null };
}

export default function ReglaDe3() {
  const [values, setValues] = useState({ a: "", b: "", c: "", x: "" });
  const [missing, setMissing] = useState<Field>("x");

  function handleChange(field: Field, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  function handleMissingChange(field: Field) {
    setMissing(field);
    setValues({ a: "", b: "", c: "", x: "" });
  }

  function reset() {
    setValues({ a: "", b: "", c: "", x: "" });
  }

  const { result, error } = despejar(values, missing);

  const fieldOrder: Field[] = ["a", "b", "c", "x"];
  const fieldMeta: Record<Field, { label: string; hint: string }> = {
    a: { label: "A", hint: "Primer referencia" },
    b: { label: "B", hint: "Corresponde a A" },
    c: { label: "C", hint: "Segunda referencia" },
    x: { label: "X", hint: "Corresponde a C" },
  };

  const displayValue = (f: Field) => (missing === f ? (result ?? "") : values[f]);

  // Texto para Telegram: la proporción completa y cuál se despejó
  const buildMessage = () =>
    `${displayValue("a")} → ${displayValue("b")}
${displayValue("c")} → ${displayValue("x")}
${missing.toUpperCase()} = ${result}`;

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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M8 12h8M12 8v8" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Regla de 3
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base leading-relaxed">
            Despejá el 4to valor.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <div className="mb-6">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              ¿Qué valor querés encontrar?
            </p>
            <div className="grid grid-cols-4 gap-2 p-1 bg-gray-100 dark:bg-gray-800/50 rounded-xl">
              {fieldOrder.map((f) => (
                <button
                  key={f}
                  onClick={() => handleMissingChange(f)}
                  className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${
                    missing === f
                      ? "bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 shadow-sm"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                  }`}
                >
                  {f.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="relative bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800/50 dark:to-gray-900/50 rounded-2xl p-5 mb-6 border border-gray-200/60 dark:border-gray-800/60">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 font-mono text-base">
              <ProportionCell field="a" missing={missing} value={displayValue("a")} hasResult={!!result} />
              <div className="text-gray-400 dark:text-gray-600 text-2xl">→</div>
              <ProportionCell field="b" missing={missing} value={displayValue("b")} hasResult={!!result} />
            </div>
            <div className="h-px bg-gradient-to-r from-transparent via-gray-300 dark:via-gray-700 to-transparent my-3" />
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 font-mono text-base">
              <ProportionCell field="c" missing={missing} value={displayValue("c")} hasResult={!!result} />
              <div className="text-gray-400 dark:text-gray-600 text-2xl">→</div>
              <ProportionCell field="x" missing={missing} value={displayValue("x")} hasResult={!!result} />
            </div>
          </div>

          {result !== null && (
            <div className="-mt-3 mb-6 text-center">
              <TelegramButton variant="link" getText={buildMessage} />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            {fieldOrder.map((f) => {
              const isMissing = missing === f;
              const showResult = isMissing && result !== null;
              return (
                <div key={f}>
                  <label className="flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    <span className="flex items-center gap-2">
                      {fieldMeta[f].label}
                      <span className="text-xs font-normal text-gray-500 dark:text-gray-500">
                        {fieldMeta[f].hint}
                      </span>
                    </span>
                    {isMissing && (
                      <span className={`text-xs font-medium transition-colors ${
                        showResult
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}>
                        {showResult ? "resultado" : "a calcular"}
                      </span>
                    )}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={isMissing ? (result ?? "") : values[f]}
                    onChange={(e) => handleChange(f, e.target.value)}
                    disabled={isMissing}
                    placeholder={isMissing ? "?" : "0"}
                    className={`w-full px-4 py-3 rounded-xl text-lg font-semibold transition-all outline-none ${
                      isMissing
                        ? showResult
                          ? "bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300/60 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-400 cursor-not-allowed"
                          : "bg-amber-50 dark:bg-amber-500/5 border border-amber-300/60 dark:border-amber-500/30 text-amber-700 dark:text-amber-400 placeholder-amber-400/60 cursor-not-allowed"
                        : "bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-blue-500 focus:bg-white dark:focus:bg-gray-800 focus:ring-2 focus:ring-blue-500/20"
                    }`}
                  />
                </div>
              );
            })}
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
        </div>

        <div className="mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
          Tip: el resultado aparece automáticamente al completar los 3 valores.
        </div>
      </main>
    </>
  );
}

function ProportionCell({
  field,
  missing,
  value,
  hasResult,
}: {
  field: Field;
  missing: Field;
  value: string;
  hasResult: boolean;
}) {
  const isMissing = missing === field;
  const isResolved = isMissing && hasResult;

  const labelColor = isResolved
    ? "text-emerald-600 dark:text-emerald-400"
    : isMissing
      ? "text-amber-600 dark:text-amber-400"
      : "text-gray-500";

  const valueColor = isResolved
    ? "text-emerald-600 dark:text-emerald-400"
    : isMissing
      ? "text-amber-600 dark:text-amber-400"
      : "text-gray-900 dark:text-gray-100";

  return (
    <div className="text-center">
      <div className={`text-xs mb-1 ${labelColor}`}>{field.toUpperCase()}</div>
      <div className={`text-2xl font-bold ${valueColor} truncate`}>
        {value || (isMissing ? "?" : "—")}
      </div>
    </div>
  );
}
