"use client";

// Conversor de Unidades: longitud, peso, volumen, temperatura
// Buscador: escribe "kg a gr" y sugiere la conversión automáticamente

import { useMemo, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";

type Category = "longitud" | "peso" | "temperatura" | "volumen";

const conversiones: Record<Category, Record<string, number>> = {
  longitud: {
    milímetro: 1,
    centímetro: 10,
    metro: 1000,
    kilómetro: 1000000,
    pulgada: 25.4,
    pie: 304.8,
    yarda: 914.4,
    milla: 1609344,
  },
  peso: {
    miligramo: 1,
    gramo: 1000,
    kilogramo: 1000000,
    tonelada: 1000000000,
    onza: 28349.5,
    libra: 453592,
  },
  volumen: {
    mililitro: 1,
    litro: 1000,
    "galón (US)": 3785.41,
    "taza (US)": 236.588,
    "cucharada": 14.787,
    "cucharilla": 4.929,
  },
  temperatura: {
    celsius: 0,
    fahrenheit: 0,
    kelvin: 0,
  },
};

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

function convertTemperature(value: number, from: string, to: string): number {
  let celsius = value;
  if (from === "fahrenheit") celsius = ((value - 32) * 5) / 9;
  if (from === "kelvin") celsius = value - 273.15;

  if (to === "fahrenheit") return (celsius * 9) / 5 + 32;
  if (to === "kelvin") return celsius + 273.15;
  return celsius;
}

// Obtener todas las unidades disponibles con sus categorías
function getAllUnits(): Array<{ unit: string; category: Category; shortName: string }> {
  const allUnits: Array<{ unit: string; category: Category; shortName: string }> = [];

  Object.entries(conversiones).forEach(([cat, units]) => {
    Object.keys(units).forEach((unit) => {
      const shortName = unit.toLowerCase().substring(0, 3);
      allUnits.push({
        unit,
        category: cat as Category,
        shortName,
      });
    });
  });

  return allUnits;
}

export default function ConvertorUnidades() {
  const [category, setCategory] = useState<Category>("longitud");
  const [fromUnit, setFromUnit] = useState("metro");
  const [toUnit, setToUnit] = useState("kilómetro");
  const [value, setValue] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<
    Array<{ from: string; to: string; category: Category }>
  >([]);

  const categories: { id: Category; label: string }[] = [
    { id: "longitud", label: "Longitud" },
    { id: "peso", label: "Peso" },
    { id: "volumen", label: "Volumen" },
    { id: "temperatura", label: "Temperatura" },
  ];

  const units = Object.keys(conversiones[category]);

  // Lógica pura: calcular conversión
  const result = useMemo(() => {
    if (value === "" || isNaN(parseFloat(value))) return null;

    const num = parseFloat(value);
    if (category === "temperatura") {
      return formatNumber(convertTemperature(num, fromUnit, toUnit));
    }

    const conversionMap = conversiones[category];
    const fromBase = conversionMap[fromUnit];
    const toBase = conversionMap[toUnit];
    if (!fromBase || !toBase) return null;

    return formatNumber((num * fromBase) / toBase);
  }, [value, category, fromUnit, toUnit]);

  // Buscador: "kg a gr" o "litro a" → sugiere conversión
  // Busca en ambas direcciones: "litro a" encuentra "mililitro → litro" y "litro → galón"
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);

    if (query.length < 2) {
      setSuggestions([]);
      return;
    }

    const parts = query.toLowerCase().split(/\s*a\s+/);
    if (parts.length !== 2) {
      setSuggestions([]);
      return;
    }

    const [fromSearch, toSearch] = parts;
    const allUnits = getAllUnits();

    // Busca unidades que contengan fromSearch (como origen)
    const fromMatches = allUnits.filter(
      (u) =>
        u.unit.toLowerCase().includes(fromSearch) ||
        u.shortName.includes(fromSearch)
    );

    // Busca unidades que contengan toSearch (como destino)
    const toMatches = allUnits.filter(
      (u) =>
        u.unit.toLowerCase().includes(toSearch) ||
        u.shortName.includes(toSearch)
    );

    const suggestions: Array<{ from: string; to: string; category: Category }> = [];

    // Opción 1: fromSearch → toSearch (búsqueda directa)
    fromMatches.forEach((fromUnit) => {
      toMatches.forEach((toUnit) => {
        if (fromUnit.category === toUnit.category && fromUnit.unit !== toUnit.unit) {
          suggestions.push({
            from: fromUnit.unit,
            to: toUnit.unit,
            category: fromUnit.category,
          });
        }
      });
    });

    // Opción 2: Si toSearch está vacío, sugiere cualquier conversión desde fromSearch
    if (toSearch.trim() === "" && fromMatches.length > 0) {
      fromMatches.forEach((fromUnit) => {
        const otherUnits = allUnits.filter(
          (u) => u.category === fromUnit.category && u.unit !== fromUnit.unit
        );
        otherUnits.forEach((toUnit) => {
          suggestions.push({
            from: fromUnit.unit,
            to: toUnit.unit,
            category: fromUnit.category,
          });
        });
      });
    }

    // Elimina duplicados y limita a 8 sugerencias
    const unique = Array.from(
      new Map(
        suggestions.map((s) => [`${s.from}-${s.to}`, s])
      ).values()
    );

    setSuggestions(unique.slice(0, 8));
  };

  const applySuggestion = (from: string, to: string, cat: Category) => {
    setCategory(cat);
    setFromUnit(from);
    setToUnit(to);
    setSearchQuery("");
    setSuggestions([]);
  };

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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12h18M9 3v18M15 3v18" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Conversor de Unidades
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Longitud, peso, temperatura, volumen.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          {/* Buscador rápido */}
          <div className="mb-6 relative">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Búsqueda rápida
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder='Ej: "kg a gr" o "metro a km"'
              className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all"
            />
            {suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl max-h-40 overflow-y-auto z-10 shadow-lg">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => applySuggestion(s.from, s.to, s.category)}
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm text-gray-900 dark:text-gray-100 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                  >
                    <span className="font-semibold">{s.from}</span> → <span className="font-semibold">{s.to}</span>
                    <span className="text-xs text-gray-500 ml-2">({s.category})</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mb-6">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Categoría</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 bg-gray-100 dark:bg-gray-800/50 rounded-xl">
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setCategory(c.id);
                    const units = Object.keys(conversiones[c.id]);
                    setFromUnit(units[0]);
                    setToUnit(units[1] || units[0]);
                    setSearchQuery("");
                    setSuggestions([]);
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all ${
                    category === c.id
                      ? "bg-white dark:bg-gray-900 text-orange-600 dark:text-orange-400 shadow-sm"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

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
              className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                De
              </label>
              <select
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all"
              >
                {units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                A
              </label>
              <select
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all"
              >
                {units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {result !== null && (
            <div className="p-6 rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-500/10 dark:to-amber-500/10 border border-orange-200 dark:border-orange-500/30 text-center animate-fade-in">
              <p className="text-sm font-medium text-orange-700 dark:text-orange-300 mb-2">
                Resultado
              </p>
              <p className="text-4xl font-bold bg-gradient-to-br from-orange-600 to-amber-600 dark:from-orange-400 dark:to-amber-400 bg-clip-text text-transparent tracking-tight">
                {result}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                {toUnit}
              </p>
              <TelegramButton
                variant="link"
                className="mt-4"
                getText={() => `${value} ${fromUnit} = ${result} ${toUnit}`}
              />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
