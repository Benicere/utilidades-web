"use client";

// Precio por unidad: comparás dos o más presentaciones (1,5 L a $2400 vs 900 ml a $1500)
// y te dice cuál rinde mejor llevando todo a un precio por litro / kilo / unidad.

import { useMemo, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";

type Categoria = "volumen" | "peso" | "unidad";

type Unidad = {
  id: string;
  label: string;
  factor: number; // cuánto vale 1 de esta unidad en la unidad base
};

type Opcion = {
  id: number;
  label: string;
  price: string;
  amount: string;
  unitId: string;
};

const CATEGORIAS: Record<Categoria, { label: string; base: string; units: Unidad[] }> = {
  volumen: {
    label: "Volumen",
    base: "L",
    units: [
      { id: "ml", label: "ml", factor: 0.001 },
      { id: "cc", label: "cc", factor: 0.001 },
      { id: "l", label: "L", factor: 1 },
    ],
  },
  peso: {
    label: "Peso",
    base: "kg",
    units: [
      { id: "g", label: "g", factor: 0.001 },
      { id: "kg", label: "kg", factor: 1 },
    ],
  },
  unidad: {
    label: "Unidades",
    base: "u",
    units: [{ id: "u", label: "u", factor: 1 }],
  },
};

// Entra: texto del input (acepta coma decimal), sale: número positivo o null
function parseNumber(text: string): number | null {
  const normalized = text.replace(",", ".").trim();
  if (normalized === "") return null;
  const value = Number(normalized);
  if (!isFinite(value) || value <= 0) return null;
  return value;
}

function formatMoney(value: number): string {
  return value.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

let nextId = 3;

export default function PrecioPorUnidad() {
  const [categoria, setCategoria] = useState<Categoria>("volumen");
  const [opciones, setOpciones] = useState<Opcion[]>([
    { id: 1, label: "", price: "", amount: "", unitId: "ml" },
    { id: 2, label: "", price: "", amount: "", unitId: "ml" },
  ]);

  const config = CATEGORIAS[categoria];

  // Lógica pura: precio por unidad base de cada opción
  const resultados = useMemo(() => {
    return opciones.map((opcion) => {
      const price = parseNumber(opcion.price);
      const amount = parseNumber(opcion.amount);
      const unidad = config.units.find((u) => u.id === opcion.unitId) ?? config.units[0];
      if (price === null || amount === null) return { id: opcion.id, unitPrice: null };
      return { id: opcion.id, unitPrice: price / (amount * unidad.factor) };
    });
  }, [opciones, config]);

  const mejorPrecio = useMemo(() => {
    const validos = resultados.filter((r) => r.unitPrice !== null).map((r) => r.unitPrice as number);
    if (validos.length === 0) return null;
    return Math.min(...validos);
  }, [resultados]);

  const comparablesCargados = resultados.filter((r) => r.unitPrice !== null).length;

  // Texto para Telegram: cada presentación con su precio por unidad base, la mejor marcada
  function buildMessage(): string {
    const lines = [`Precio por ${config.base}:`];
    opciones.forEach((opcion, index) => {
      const unitPrice = resultados.find((r) => r.id === opcion.id)?.unitPrice ?? null;
      if (unitPrice === null) return;
      const unidad = config.units.find((u) => u.id === opcion.unitId) ?? config.units[0];
      const nombre = opcion.label.trim() || `Opción ${index + 1}`;
      const detalle = `${opcion.amount} ${unidad.label} a $${opcion.price}`;
      const marca =
        comparablesCargados > 1 && mejorPrecio !== null
          ? unitPrice === mejorPrecio
            ? " ← mejor precio"
            : ` (+${((unitPrice / mejorPrecio - 1) * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%)`
          : "";
      lines.push(`- ${nombre} (${detalle}): $${formatMoney(unitPrice)}${marca}`);
    });
    return lines.join("\n");
  }

  // Handlers
  function updateOpcion(id: number, cambios: Partial<Opcion>) {
    setOpciones((prev) => prev.map((o) => (o.id === id ? { ...o, ...cambios } : o)));
  }

  function addOpcion() {
    setOpciones((prev) => [
      ...prev,
      { id: nextId++, label: "", price: "", amount: "", unitId: config.units[0].id },
    ]);
  }

  function removeOpcion(id: number) {
    setOpciones((prev) => (prev.length <= 2 ? prev : prev.filter((o) => o.id !== id)));
  }

  function handleCategoria(nueva: Categoria) {
    setCategoria(nueva);
    // Las unidades cambian de familia: reseteamos cada fila a la primera de la nueva
    const unitId = CATEGORIAS[nueva].units[0].id;
    setOpciones((prev) => prev.map((o) => ({ ...o, unitId })));
  }

  const inputClass =
    "w-full px-4 py-3 rounded-xl text-base font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all";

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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-500 to-green-600 text-white shadow-lg shadow-teal-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18M3 12h18M3 18h10" />
              <circle cx="18" cy="18" r="3" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Precio por Unidad
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Comparás presentaciones distintas y sabés cuál rinde más.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          {/* Categoría */}
          <div className="flex gap-2 mb-6">
            {(Object.keys(CATEGORIAS) as Categoria[]).map((key) => (
              <button
                key={key}
                onClick={() => handleCategoria(key)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  categoria === key
                    ? "bg-teal-500/10 text-teal-700 dark:text-teal-300"
                    : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                }`}
              >
                {CATEGORIAS[key].label}
              </button>
            ))}
          </div>

          {/* Opciones */}
          <div className="space-y-4">
            {opciones.map((opcion, index) => {
              const resultado = resultados.find((r) => r.id === opcion.id);
              const unitPrice = resultado?.unitPrice ?? null;
              const esMejor = unitPrice !== null && mejorPrecio !== null && unitPrice === mejorPrecio;
              const sobreprecio =
                unitPrice !== null && mejorPrecio !== null && mejorPrecio > 0
                  ? (unitPrice / mejorPrecio - 1) * 100
                  : null;

              return (
                <div
                  key={opcion.id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    esMejor && comparablesCargados > 1
                      ? "border-teal-300 dark:border-teal-500/40 bg-teal-50/50 dark:bg-teal-500/5"
                      : "border-gray-200 dark:border-gray-800"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <input
                      type="text"
                      value={opcion.label}
                      onChange={(e) => updateOpcion(opcion.id, { label: e.target.value })}
                      placeholder={`Opción ${index + 1}`}
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg text-sm font-semibold bg-transparent border border-transparent hover:border-gray-200 dark:hover:border-gray-700 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 text-gray-900 dark:text-gray-100 outline-none transition-all"
                    />
                    {opciones.length > 2 && (
                      <button
                        onClick={() => removeOpcion(opcion.id)}
                        aria-label="Eliminar opción"
                        className="shrink-0 p-2 rounded-lg text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                        Precio
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={opcion.price}
                        onChange={(e) => updateOpcion(opcion.id, { price: e.target.value })}
                        placeholder="2400"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                        Contenido
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={opcion.amount}
                          onChange={(e) => updateOpcion(opcion.id, { amount: e.target.value })}
                          placeholder="1500"
                          className={inputClass}
                        />
                        <select
                          value={opcion.unitId}
                          onChange={(e) => updateOpcion(opcion.id, { unitId: e.target.value })}
                          className="px-3 py-3 rounded-xl text-sm font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-teal-500 transition-all"
                        >
                          {config.units.map((unidad) => (
                            <option key={unidad.id} value={unidad.id}>
                              {unidad.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {unitPrice !== null && (
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-lg font-bold tabular-nums text-teal-600 dark:text-teal-400">
                        ${formatMoney(unitPrice)}
                        <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          {" "}
                          por {config.base}
                        </span>
                      </span>
                      {comparablesCargados > 1 &&
                        (esMejor ? (
                          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                            Mejor precio
                          </span>
                        ) : (
                          sobreprecio !== null && (
                            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                              {sobreprecio.toLocaleString("es-AR", { maximumFractionDigits: 1 })}% más caro
                            </span>
                          )
                        ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            onClick={addOpcion}
            className="mt-4 w-full py-3 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-600 font-semibold text-sm transition-colors"
          >
            + Agregar opción
          </button>

          {comparablesCargados > 0 && (
            <div className="mt-4 text-center">
              <TelegramButton variant="link" getText={buildMessage} />
            </div>
          )}
        </div>

        <div className="mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
          Tip: el precio por {config.base} es lo único comparable entre presentaciones distintas.
        </div>
      </main>
    </>
  );
}
