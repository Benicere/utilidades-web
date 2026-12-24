"use client";

// Conversor de Monedas: tipos de cambio en tiempo real con 22 divisas
// Buscador por código o nombre, resultado con separadores de miles

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";

// Monedas disponibles (códigos ISO + nombre para búsqueda)
const CURRENCIES = [
  { code: "USD", name: "Dólar Estadounidense" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "Libra Esterlina" },
  { code: "JPY", name: "Yen Japonés" },
  { code: "AUD", name: "Dólar Australiano" },
  { code: "CAD", name: "Dólar Canadiense" },
  { code: "CHF", name: "Franco Suizo" },
  { code: "CNY", name: "Yuan Chino" },
  { code: "INR", name: "Rupia India" },
  { code: "MXN", name: "Peso Mexicano" },
  { code: "BRL", name: "Real Brasileño" },
  { code: "ARS", name: "Peso Argentino" },
  { code: "ZAR", name: "Rand Sudafricano" },
  { code: "SEK", name: "Corona Sueca" },
  { code: "NOK", name: "Corona Noruega" },
  { code: "DKK", name: "Corona Danesa" },
  { code: "NZD", name: "Dólar Neozelandés" },
  { code: "SGD", name: "Dólar de Singapur" },
  { code: "HKD", name: "Dólar de Hong Kong" },
  { code: "KRW", name: "Won Coreano" },
  { code: "RUB", name: "Rublo Ruso" },
  { code: "TRY", name: "Lira Turca" },
];

// Entra: número, sale: número formateado con separadores de miles
function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "";
  if (Math.abs(n) < 0.0001) return "0";
  const isInteger = Number.isInteger(n);
  const str = isInteger ? n.toString() : n.toFixed(6).replace(/\.?0+$/, "");
  if (str === "-0") return "0";
  const parts = str.split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return parts.join(",");
}

const currencyCodes = CURRENCIES.map((c) => c.code);

export default function ConvertorMonedas() {
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("EUR");
  const [value, setValue] = useState("");
  const [exchangeRates, setExchangeRates] = useState<Record<string, number> | null>(null);
  const [loadingRates, setLoadingRates] = useState(true);
  const [searchFrom, setSearchFrom] = useState("");
  const [searchTo, setSearchTo] = useState("");

  // Side effect: fetch tipos de cambio al montar
  useEffect(() => {
    fetch("https://api.exchangerate-api.com/v4/latest/USD")
      .then((res) => res.json())
      .then((data) => {
        const rates: Record<string, number> = { USD: 1 };
        currencyCodes.forEach((code) => {
          if (data.rates[code]) {
            rates[code] = data.rates[code];
          }
        });
        setExchangeRates(rates);
        setLoadingRates(false);
      })
      .catch(() => {
        setLoadingRates(false);
      });
  }, []);

  // Lógica pura: calcular conversión
  const result = useMemo(() => {
    if (value === "" || isNaN(parseFloat(value)) || !exchangeRates) return null;

    const num = parseFloat(value);
    const fromRate = exchangeRates[fromCurrency];
    const toRate = exchangeRates[toCurrency];
    if (!fromRate || !toRate) return null;

    return formatNumber((num * toRate) / fromRate);
  }, [value, fromCurrency, toCurrency, exchangeRates]);

  // Filtrar monedas por búsqueda
  const filteredCurrenciesFrom = useMemo(() => {
    return CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(searchFrom.toLowerCase()) ||
        c.name.toLowerCase().includes(searchFrom.toLowerCase())
    );
  }, [searchFrom]);

  const filteredCurrenciesTo = useMemo(() => {
    return CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(searchTo.toLowerCase()) ||
        c.name.toLowerCase().includes(searchTo.toLowerCase())
    );
  }, [searchTo]);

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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="8" />
              <path d="M8 12h8M12 8v8" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Conversor de Monedas
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Tipos de cambio en tiempo real, 22 divisas.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          {loadingRates && (
            <p className="text-xs text-gray-500 dark:text-gray-500 mb-4">Cargando tipos de cambio...</p>
          )}

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Valor
            </label>
            <input
              type="number"
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="0"
              className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            {/* Selector "De" */}
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                De
              </label>
              <input
                type="text"
                value={searchFrom}
                onChange={(e) => setSearchFrom(e.target.value)}
                placeholder="USD, Euro, etc."
                className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
              />
              {searchFrom && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl max-h-40 overflow-y-auto z-10 shadow-lg">
                  {filteredCurrenciesFrom.length > 0 ? (
                    filteredCurrenciesFrom.map((c) => (
                      <button
                        key={c.code}
                        onClick={() => {
                          setFromCurrency(c.code);
                          setSearchFrom("");
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm text-gray-900 dark:text-gray-100 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                      >
                        <span className="font-semibold">{c.code}</span> — {c.name}
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-2 text-xs text-gray-500">No encontrado</div>
                  )}
                </div>
              )}
              <div className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                Seleccionado: <span className="font-semibold">{fromCurrency}</span>
              </div>
            </div>

            {/* Selector "A" */}
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                A
              </label>
              <input
                type="text"
                value={searchTo}
                onChange={(e) => setSearchTo(e.target.value)}
                placeholder="USD, Euro, etc."
                className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
              />
              {searchTo && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl max-h-40 overflow-y-auto z-10 shadow-lg">
                  {filteredCurrenciesTo.length > 0 ? (
                    filteredCurrenciesTo.map((c) => (
                      <button
                        key={c.code}
                        onClick={() => {
                          setToCurrency(c.code);
                          setSearchTo("");
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm text-gray-900 dark:text-gray-100 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                      >
                        <span className="font-semibold">{c.code}</span> — {c.name}
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-2 text-xs text-gray-500">No encontrado</div>
                  )}
                </div>
              )}
              <div className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                Seleccionado: <span className="font-semibold">{toCurrency}</span>
              </div>
            </div>
          </div>

          {result !== null && (
            <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-500/10 dark:to-orange-500/10 border border-amber-200 dark:border-amber-500/30 text-center animate-fade-in">
              <p className="text-sm font-medium text-amber-700 dark:text-amber-300 mb-2">
                Resultado
              </p>
              <p className="text-4xl font-bold bg-gradient-to-br from-amber-600 to-orange-600 dark:from-amber-400 dark:to-orange-400 bg-clip-text text-transparent tracking-tight">
                {result}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                {toCurrency}
              </p>
              <TelegramButton
                variant="link"
                className="mt-4"
                getText={() => `${value} ${fromCurrency} = ${result} ${toCurrency}`}
              />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
