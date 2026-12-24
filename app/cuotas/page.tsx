"use client";

// Cuotas vs contado: cuánto interés te están cobrando realmente en un plan de cuotas
// y, si tenés dónde poner la plata, cuál de las dos formas de pago conviene.

import { useMemo, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";

// Entra: texto del input (acepta coma decimal), sale: número positivo o null
function parseNumber(text: string): number | null {
  const normalized = text.replace(",", ".").trim();
  if (normalized === "") return null;
  const value = Number(normalized);
  if (!isFinite(value) || value <= 0) return null;
  return value;
}

function formatMoney(value: number): string {
  return value.toLocaleString("es-AR", { maximumFractionDigits: 0 });
}

function formatPercent(value: number): string {
  return value.toLocaleString("es-AR", { maximumFractionDigits: 2 });
}

// Valor de hoy de n cuotas de `payment` descontadas a la tasa mensual `rate`
// (primera cuota al mes siguiente de la compra)
function presentValue(payment: number, months: number, rate: number): number {
  if (rate < 1e-9) return payment * months;
  return (payment * (1 - Math.pow(1 + rate, -months))) / rate;
}

// Tasa mensual implícita: la que hace que las cuotas valgan hoy exactamente el precio de contado.
// Se busca por bisección porque no se puede despejar a mano.
function implicitRate(cashPrice: number, payment: number, months: number): number | null {
  if (payment * months <= cashPrice) return 0; // sin interés (o directamente con descuento)
  let low = 0;
  let high = 5; // 500% mensual: techo de sobra
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    if (presentValue(payment, months, mid) > cashPrice) low = mid;
    else high = mid;
  }
  const rate = (low + high) / 2;
  return isFinite(rate) ? rate : null;
}

export default function Cuotas() {
  const [cashPrice, setCashPrice] = useState("");
  const [months, setMonths] = useState("6");
  const [payment, setPayment] = useState("");
  const [referenceRate, setReferenceRate] = useState("");

  // Lógica pura
  const parsedCash = useMemo(() => parseNumber(cashPrice), [cashPrice]);
  const parsedMonths = useMemo(() => {
    const value = parseNumber(months);
    if (value === null) return null;
    return Math.round(value);
  }, [months]);
  const parsedPayment = useMemo(() => parseNumber(payment), [payment]);
  const parsedReference = useMemo(() => {
    const value = referenceRate.replace(",", ".").trim();
    if (value === "") return null;
    const number = Number(value);
    if (!isFinite(number) || number < 0) return null;
    return number / 100; // el input viene en % mensual
  }, [referenceRate]);

  const analisis = useMemo(() => {
    if (parsedCash === null || parsedMonths === null || parsedPayment === null) return null;

    const totalFinanciado = parsedPayment * parsedMonths;
    const sobreprecio = totalFinanciado - parsedCash;
    const sobreprecioPct = (sobreprecio / parsedCash) * 100;
    const tem = implicitRate(parsedCash, parsedPayment, parsedMonths);
    const tea = tem === null ? null : (Math.pow(1 + tem, 12) - 1) * 100;

    return { totalFinanciado, sobreprecio, sobreprecioPct, tem, tea };
  }, [parsedCash, parsedMonths, parsedPayment]);

  // Veredicto: cuánto valen hoy esas cuotas si la plata te rinde `parsedReference` por mes
  const veredicto = useMemo(() => {
    if (analisis === null || parsedReference === null) return null;
    if (parsedCash === null || parsedMonths === null || parsedPayment === null) return null;

    const valorHoy = presentValue(parsedPayment, parsedMonths, parsedReference);
    const diferencia = parsedCash - valorHoy;
    return { valorHoy, diferencia, convieneCuotas: diferencia > 0 };
  }, [analisis, parsedReference, parsedCash, parsedMonths, parsedPayment]);

  // Texto para Telegram: los datos, el interés real y, si hay tasa cargada, el veredicto
  function buildMessage(): string {
    if (analisis === null || parsedCash === null || parsedMonths === null || parsedPayment === null) return "";
    const lines = [
      `Contado: $${formatMoney(parsedCash)}`,
      `${parsedMonths} cuotas de $${formatMoney(parsedPayment)} = $${formatMoney(analisis.totalFinanciado)}`,
    ];
    if (analisis.sobreprecio > 0) {
      lines.push(`$${formatMoney(analisis.sobreprecio)} más que de contado (+${formatPercent(analisis.sobreprecioPct)}%)`);
    } else if (analisis.sobreprecio < 0) {
      lines.push(`$${formatMoney(-analisis.sobreprecio)} menos que de contado`);
    }
    if (analisis.tem !== null && analisis.tea !== null) {
      lines.push(`Interés implícito: ${formatPercent(analisis.tem * 100)}% mensual (${formatPercent(analisis.tea)}% anual)`);
    }
    if (veredicto !== null && parsedReference !== null) {
      lines.push(
        "",
        `Con la plata al ${formatPercent(parsedReference * 100)}% mensual: ${veredicto.convieneCuotas ? "conviene en cuotas" : "conviene de contado"}`,
        `Las cuotas valen hoy $${formatMoney(veredicto.valorHoy)} (${veredicto.convieneCuotas ? "ahorrás" : "perdés"} $${formatMoney(Math.abs(veredicto.diferencia))})`,
      );
    }
    return lines.join("\n");
  }

  const inputClass =
    "w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all";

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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-600 text-white shadow-lg shadow-indigo-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <path d="M2 10h20M6 15h4" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Cuotas vs Contado
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Qué interés te cobran de verdad y cuál de las dos formas conviene.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <div className="mb-5">
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
              Precio de contado
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={cashPrice}
              onChange={(e) => setCashPrice(e.target.value)}
              placeholder="270000"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-5">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                Cantidad de cuotas
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={months}
                onChange={(e) => setMonths(e.target.value)}
                placeholder="6"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                Valor de cada cuota
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={payment}
                onChange={(e) => setPayment(e.target.value)}
                placeholder="50000"
                className={inputClass}
              />
            </div>
          </div>

          {analisis === null ? (
            <p className="text-sm text-gray-500 dark:text-gray-500 text-center py-4">
              Completá los tres datos para ver el análisis.
            </p>
          ) : (
            <>
              <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-50 to-sky-50 dark:from-indigo-500/10 dark:to-sky-500/10 border border-indigo-200 dark:border-indigo-500/30 text-center mb-5">
                <p className="text-xs font-medium text-indigo-700/70 dark:text-indigo-300/70 uppercase tracking-wider mb-2">
                  Pagando en cuotas
                </p>
                <p className="text-5xl font-bold tabular-nums bg-gradient-to-br from-indigo-600 to-sky-600 dark:from-indigo-400 dark:to-sky-400 bg-clip-text text-transparent">
                  ${formatMoney(analisis.totalFinanciado)}
                </p>
                <p
                  className={`mt-2 text-sm font-semibold ${
                    analisis.sobreprecio > 0
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {analisis.sobreprecio > 0
                    ? `$${formatMoney(analisis.sobreprecio)} más que de contado (+${formatPercent(analisis.sobreprecioPct)}%)`
                    : analisis.sobreprecio < 0
                      ? `$${formatMoney(-analisis.sobreprecio)} menos que de contado`
                      : "Mismo precio que de contado"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-gray-200 dark:border-gray-800">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                    Interés mensual implícito
                  </p>
                  <p className="text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
                    {analisis.tem === null ? "—" : `${formatPercent(analisis.tem * 100)}%`}
                  </p>
                </div>
                <div className="p-4 rounded-2xl border border-gray-200 dark:border-gray-800">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                    Equivalente anual
                  </p>
                  <p className="text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
                    {analisis.tea === null ? "—" : `${formatPercent(analisis.tea)}%`}
                  </p>
                </div>
              </div>

              <div className="mt-4 text-center">
                <TelegramButton variant="link" getText={buildMessage} />
              </div>
            </>
          )}
        </div>

        {/* Comparación contra lo que te rinde la plata */}
        {analisis !== null && (
          <div className="mt-6 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40 animate-fade-in">
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
              ¿Cuánto te rinde la plata por mes? (plazo fijo, inflación, lo que uses)
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="decimal"
                value={referenceRate}
                onChange={(e) => setReferenceRate(e.target.value)}
                placeholder="3"
                className={inputClass}
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-semibold">
                % mensual
              </span>
            </div>

            {veredicto === null ? (
              <p className="mt-4 text-xs text-gray-500 dark:text-gray-500">
                Cargá una tasa y te digo cuál de las dos formas de pago conviene.
              </p>
            ) : (
              <div
                className={`mt-5 p-6 rounded-2xl text-center border ${
                  veredicto.convieneCuotas
                    ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30"
                    : "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30"
                }`}
              >
                <p
                  className={`text-2xl font-bold mb-2 ${
                    veredicto.convieneCuotas
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-amber-700 dark:text-amber-400"
                  }`}
                >
                  {veredicto.convieneCuotas ? "Conviene en cuotas" : "Conviene de contado"}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Esas cuotas valen hoy{" "}
                  <strong className="text-gray-900 dark:text-gray-100 tabular-nums">
                    ${formatMoney(veredicto.valorHoy)}
                  </strong>
                  , o sea {veredicto.convieneCuotas ? "ahorrás" : "perdés"}{" "}
                  <strong className="text-gray-900 dark:text-gray-100 tabular-nums">
                    ${formatMoney(Math.abs(veredicto.diferencia))}
                  </strong>{" "}
                  respecto de pagar todo junto.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
          Se asume que la primera cuota se paga al mes siguiente de la compra.
        </div>
      </main>
    </>
  );
}
