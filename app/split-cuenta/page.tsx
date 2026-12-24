"use client";

// Split de Cuenta: divide gastos entre amigos, con propina opcional.
// Panel al costado: se cargan los consumos uno por uno y la suma va al total de la cuenta.
// Segunda tarjeta: lista de pendientes con nombre y monto, descuento por item
// y descuento general, más el mensaje listo para pegar en WhatsApp.

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { useStoredState } from "../components/useStoredState";
import { TelegramButton } from "../components/TelegramButton";

type Pendiente = {
  id: string;
  name: string;
  amount: number;
  discount: number; // % que se descuenta sólo de este item
};

type Consumo = {
  id: string;
  amount: number;
};

const STORAGE_KEY = "split-cuenta-pendientes";
const PENDIENTES_FALLBACK: Pendiente[] = [];

// Los consumos se guardan: en el celu el navegador descarta la pestaña al ir a otra app
// y perder una suma a medio cargar en el restaurante es lo peor que puede pasar acá.
const CONSUMOS_KEY = "split-cuenta-consumos";
const CONSUMOS_FALLBACK: Consumo[] = [];

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (Number.isInteger(n)) return n.toString();
  return n.toFixed(2);
}

// Redondea a 2 decimales para que los descuentos no dejen colas tipo 0.30000000000000004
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
  if (!Number.isFinite(value) || value <= 0) return null;
  return round2(value);
}

// Entra: texto del input, sale: porcentaje entre 0 y 100 (0 si está vacío o es basura)
function parsePercent(text: string): number {
  const normalized = text.replace(",", ".").trim();
  if (normalized === "") return 0;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(value, 100);
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// Valida lo que vuelve de localStorage: un item roto se descarta, no tumba la lista
function revivePendientes(raw: unknown): Pendiente[] {
  if (!Array.isArray(raw)) return PENDIENTES_FALLBACK;
  const items: Pendiente[] = [];
  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) continue;
    const candidate = entry as Partial<Pendiente>;
    if (typeof candidate.amount !== "number" || !Number.isFinite(candidate.amount)) continue;
    items.push({
      id: typeof candidate.id === "string" ? candidate.id : newId(),
      name: typeof candidate.name === "string" ? candidate.name : "Pendiente",
      amount: candidate.amount,
      discount: typeof candidate.discount === "number" ? candidate.discount : 0,
    });
  }
  return items;
}

function reviveConsumos(raw: unknown): Consumo[] {
  if (!Array.isArray(raw)) return CONSUMOS_FALLBACK;
  const items: Consumo[] = [];
  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) continue;
    const candidate = entry as Partial<Consumo>;
    if (typeof candidate.amount !== "number" || !Number.isFinite(candidate.amount)) continue;
    items.push({
      id: typeof candidate.id === "string" ? candidate.id : newId(),
      amount: candidate.amount,
    });
  }
  return items;
}

// El descuento propio del item se aplica primero; el general va después sobre la suma,
// así los dos pueden convivir sin descontar dos veces sobre lo mismo.
function finalAmount(item: Pendiente): number {
  return round2(item.amount * (1 - item.discount / 100));
}

// Resumen de la cuenta para mandar: de dónde sale el total, la propina si hay y cuánto paga cada uno
function buildCuentaMessage(total: number, tipPercent: number, people: number, consumos: Consumo[]): string {
  const tipAmount = round2((total * tipPercent) / 100);
  const lines: string[] = [];
  if (consumos.length > 0) {
    lines.push(`Consumos: ${consumos.map((item) => `$${formatAmount(item.amount)}`).join(" + ")}`);
  }
  lines.push(`Cuenta: $${formatAmount(total)}`);
  if (tipPercent > 0) {
    lines.push(`Propina ${formatNumber(tipPercent)}%: $${formatAmount(tipAmount)}`);
    lines.push(`Total: $${formatAmount(total + tipAmount)}`);
  }
  lines.push(`Entre ${people}: $${formatAmount(round2((total + tipAmount) / people))} cada uno`);
  return lines.join("\n");
}

// Mensaje listo para pegar: "Faltan" y abajo nombre + monto ya descontado.
// Sin total al final: la idea es mandar sólo quién debe cuánto.
function buildPendientesMessage(items: Pendiente[], globalDiscount: number): string {
  const lines = ["Faltan"];
  for (const item of items) {
    const value = round2(finalAmount(item) * (1 - globalDiscount / 100));
    lines.push(`- ${item.name}: $${formatAmount(value)}`);
  }
  return lines.join("\n");
}

export default function SplitCuenta() {
  const [total, setTotal] = useState("");
  const [people, setPeople] = useState("2");
  const [tip, setTip] = useState("");

  const [pendientes, setPendientes] = useStoredState(
    STORAGE_KEY,
    PENDIENTES_FALLBACK,
    revivePendientes,
  );
  const [newName, setNewName] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newDiscount, setNewDiscount] = useState("");
  const [globalDiscountText, setGlobalDiscountText] = useState("");
  const [copyState, setCopyState] = useState<"idle" | "ok" | "error">("idle");

  const [consumos, setConsumos] = useStoredState(CONSUMOS_KEY, CONSUMOS_FALLBACK, reviveConsumos);
  const [newConsumo, setNewConsumo] = useState("");
  const consumoInputRef = useRef<HTMLInputElement>(null);

  // Con consumos cargados, el total de la cuenta es su suma (y el input queda de sólo lectura).
  // Lo escrito a mano se conserva y vuelve al vaciar la suma.
  const sumaConsumos = round2(consumos.reduce((sum, item) => sum + item.amount, 0));
  const usaConsumos = consumos.length > 0;
  const totalText = usaConsumos ? String(sumaConsumos) : total;

  const result = useMemo(() => {
    const t = parseFloat(totalText);
    const p = parseInt(people);
    const tipPct = parseFloat(tip) || 0;

    if (isNaN(t) || isNaN(p) || p <= 0 || totalText === "") {
      return null;
    }

    const tipAmount = (t * tipPct) / 100;
    const totalWithTip = t + tipAmount;
    const perPerson = totalWithTip / p;

    return {
      perPerson: formatNumber(perPerson),
      perPersonAmount: round2(perPerson), // monto por defecto de cada pendiente
      tipAmount: formatNumber(tipAmount),
      totalWithTip: formatNumber(totalWithTip),
    };
  }, [totalText, people, tip]);

  const globalDiscount = parsePercent(globalDiscountText);

  const resumen = useMemo(() => {
    const bruto = pendientes.reduce((sum, item) => sum + item.amount, 0);
    const conDescuentoPorItem = pendientes.reduce((sum, item) => sum + finalAmount(item), 0);
    const final = round2(conDescuentoPorItem * (1 - globalDiscount / 100));
    return {
      bruto: round2(bruto),
      ahorroPorItem: round2(bruto - conDescuentoPorItem),
      ahorroGeneral: round2(conDescuentoPorItem - final),
      final,
    };
  }, [pendientes, globalDiscount]);

  function handleAddConsumo() {
    const amount = parseAmount(newConsumo);
    if (amount === null) return;
    setConsumos([...consumos, { id: newId(), amount }]);
    setNewConsumo("");
    consumoInputRef.current?.focus(); // si se tocó el botón, seguir cargando sin volver a tocar el input
  }

  function handleRemoveConsumo(id: string) {
    setConsumos(consumos.filter((item) => item.id !== id));
  }

  // Sin cantidad escrita, cada pendiente debe lo que le toca de la cuenta de arriba
  const montoPorDefecto = result && result.perPersonAmount > 0 ? result.perPersonAmount : null;
  const montoNuevo = newAmount.trim() === "" ? montoPorDefecto : parseAmount(newAmount);

  function handleAdd() {
    if (montoNuevo === null) return;
    // "Juani, Pedro, Ana" agrega tres pendientes con el mismo monto
    const names = newName.split(",").map((name) => name.trim()).filter((name) => name !== "");
    if (names.length === 0) names.push(`Pendiente ${pendientes.length + 1}`);
    const discount = parsePercent(newDiscount);
    const items: Pendiente[] = names.map((name) => ({ id: newId(), name, amount: montoNuevo, discount }));
    setPendientes([...pendientes, ...items]);
    setNewName("");
    setNewAmount("");
    setNewDiscount("");
  }

  function handleRemove(id: string) {
    setPendientes(pendientes.filter((item) => item.id !== id));
  }

  function handleClear() {
    setPendientes(PENDIENTES_FALLBACK);
  }

  async function handleCopy() {
    if (pendientes.length === 0) return;
    try {
      await navigator.clipboard.writeText(buildPendientesMessage(pendientes, globalDiscount));
      setCopyState("ok");
    } catch {
      setCopyState("error"); // sin permiso de portapapeles (o contexto no seguro)
    }
    setTimeout(() => setCopyState("idle"), 2000);
  }

  return (
    <>
      <div className="fixed inset-0 bg-grid pointer-events-none opacity-50" />
      <div className="fixed inset-0 bg-gradient-to-b from-transparent via-transparent to-gray-50 dark:to-gray-950 pointer-events-none" />

      {/* Celular: una columna (flex) y el orden lo dan las clases order-*.
          Desde lg: tarjetas a la izquierda y "Sumar la cuenta" fijo a la derecha */}
      <main className="relative flex-1 px-6 py-10 max-w-2xl lg:max-w-5xl mx-auto w-full flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-8 lg:items-start lg:content-start">
        <header className="flex items-center justify-between mb-10 lg:col-span-2">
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

        <div className="mb-8 animate-fade-in lg:col-span-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-lime-500 to-green-600 text-white shadow-lg shadow-lime-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M6 9a3 3 0 1 0 6 0 3 3 0 0 0-6 0M18 9a3 3 0 1 0 6 0 3 3 0 0 0-6 0" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Split de Cuenta
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Divide gastos entre amigos.
          </p>
        </div>

        {/* Columna izquierda. En celular es "contents": sus hijos se ordenan junto al panel */}
        <div className="contents lg:block lg:col-start-1 lg:row-start-3 lg:min-w-0">
        <div className="order-1 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <div className="space-y-4 mb-6">
            <div>
              <label
                htmlFor="total-cuenta"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
              >
                Total de la cuenta
              </label>
              {/* La key cambia con cada suma: el input se vuelve a montar y el destello se repite */}
              <input
                key={usaConsumos ? `suma-${consumos.length}-${sumaConsumos}` : "manual"}
                id="total-cuenta"
                type="number"
                inputMode="decimal"
                value={totalText}
                onChange={(e) => setTotal(e.target.value)}
                readOnly={usaConsumos}
                placeholder="0"
                className={`w-full px-4 py-3 rounded-xl text-lg font-semibold border text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all ${
                  usaConsumos
                    ? "bg-lime-50 dark:bg-lime-500/10 border-lime-300 dark:border-lime-500/40 cursor-default animate-flash"
                    : "bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700"
                }`}
              />
              {usaConsumos && (
                <p className="mt-1.5 text-xs text-lime-700 dark:text-lime-300">
                  Suma de {consumos.length} {consumos.length === 1 ? "consumo" : "consumos"}.
                  Para escribirlo a mano, vaciá la suma.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Cantidad de personas
                </label>
                <input
                  type="number"
                  value={people}
                  onChange={(e) => setPeople(e.target.value)}
                  min="1"
                  className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Propina (%)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  value={tip}
                  onChange={(e) => setTip(e.target.value)}
                  placeholder="0"
                  className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {result && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700">
                <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Total con propina
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ${result.totalWithTip}
                </p>
              </div>

              {parseFloat(tip) > 0 && (
                <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700">
                  <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    Propina ({tip}%)
                  </p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    ${result.tipAmount}
                  </p>
                </div>
              )}

              <div className="p-6 rounded-2xl bg-gradient-to-br from-lime-50 to-green-50 dark:from-lime-500/10 dark:to-green-500/10 border border-lime-200 dark:border-lime-500/30 text-center">
                <p className="text-sm font-medium text-lime-700 dark:text-lime-300 mb-2">
                  Por persona
                </p>
                <p className="text-5xl font-bold bg-gradient-to-br from-lime-600 to-green-600 dark:from-lime-400 dark:to-green-400 bg-clip-text text-transparent tracking-tight">
                  ${result.perPerson}
                </p>
              </div>

              <TelegramButton
                label="Mandar la cuenta a Telegram"
                className="w-full"
                getText={() =>
                  buildCuentaMessage(parseFloat(totalText), parseFloat(tip) || 0, parseInt(people), consumos)
                }
              />
            </div>
          )}
        </div>

        {/* ─── Pendientes: sumar montos con nombre y aplicar descuentos ─── */}
        <div className="order-3 mt-6 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">
              Pendientes
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Quién te debe y cuánto. Sin cantidad, a cada uno le toca lo que paga cada
              persona de la cuenta de arriba. Podés descontar un % a cada uno y otro % al total.
            </p>
          </div>

          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Nombres
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
                placeholder="Ej: Juani, Pedro, Ana"
                className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Cantidad
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
                  placeholder={montoPorDefecto === null ? "0" : formatAmount(montoPorDefecto)}
                  className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Descuento de este item (%)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={newDiscount}
                  onChange={(e) => setNewDiscount(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
                  placeholder="0"
                  className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all"
                />
              </div>
            </div>

            {montoPorDefecto !== null && newAmount.trim() === "" && (
              <p className="-mt-2 text-xs text-lime-700 dark:text-lime-300">
                Sin cantidad, cada uno debe ${formatAmount(montoPorDefecto)} (lo que paga cada
                persona). Separá varios nombres con coma.
              </p>
            )}

            <button
              onClick={handleAdd}
              disabled={montoNuevo === null}
              className="w-full py-3 rounded-xl bg-gradient-to-br from-lime-500 to-green-600 text-white font-semibold shadow-lg shadow-lime-500/30 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none transition-all"
            >
              Agregar
            </button>
          </div>

          {pendientes.length > 0 && (
            <>
              <div className="space-y-2 mb-6">
                {pendientes.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {item.name}
                      </p>
                      {item.discount > 0 && (
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          ${formatAmount(item.amount)} − {formatNumber(item.discount)}%
                        </p>
                      )}
                    </div>
                    <p className="text-lg font-bold tabular-nums text-gray-900 dark:text-gray-100">
                      ${formatAmount(finalAmount(item))}
                    </p>
                    <button
                      onClick={() => handleRemove(item.id)}
                      aria-label={`Quitar ${item.name}`}
                      className="shrink-0 p-2 rounded-lg text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Descuento general (%)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={globalDiscountText}
                  onChange={(e) => setGlobalDiscountText(e.target.value)}
                  placeholder="0"
                  className="w-full px-4 py-3 rounded-xl text-lg font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all"
                />
                <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                  Se aplica sobre la suma, después del descuento de cada item.
                </p>
              </div>

              <div className="space-y-3 mb-6">
                {(resumen.ahorroPorItem > 0 || resumen.ahorroGeneral > 0) && (
                  <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Sin descuentos
                    </p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      ${formatAmount(resumen.bruto)}
                    </p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Descontado: ${formatAmount(resumen.ahorroPorItem + resumen.ahorroGeneral)}
                    </p>
                  </div>
                )}

                <div className="p-6 rounded-2xl bg-gradient-to-br from-lime-50 to-green-50 dark:from-lime-500/10 dark:to-green-500/10 border border-lime-200 dark:border-lime-500/30 text-center">
                  <p className="text-sm font-medium text-lime-700 dark:text-lime-300 mb-2">
                    Total pendiente
                  </p>
                  <p className="text-4xl sm:text-5xl font-bold tabular-nums break-all bg-gradient-to-br from-lime-600 to-green-600 dark:from-lime-400 dark:to-green-400 bg-clip-text text-transparent tracking-tight">
                    ${formatAmount(resumen.final)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleCopy}
                  className="py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold transition-colors text-sm"
                >
                  {copyState === "ok" ? "¡Copiado!" : copyState === "error" ? "No se pudo" : "Copiar mensaje"}
                </button>
                <TelegramButton
                  getText={() => buildPendientesMessage(pendientes, globalDiscount)}
                />
                <button
                  onClick={handleClear}
                  className="col-span-2 py-2.5 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-rose-600 dark:hover:text-rose-400 font-semibold transition-colors text-sm"
                >
                  Vaciar lista
                </button>
              </div>
            </>
          )}
        </div>
        </div>

        {/* ─── Sumar la cuenta: consumos uno por uno, la suma va al total ─── */}
        <aside className="order-2 mt-6 lg:mt-0 lg:col-start-2 lg:row-start-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
            Sumar la cuenta
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
            Cargá cada consumo y la suma pasa sola al total de la cuenta.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddConsumo();
            }}
            className="flex gap-2"
          >
            <input
              ref={consumoInputRef}
              type="text"
              inputMode="decimal"
              value={newConsumo}
              onChange={(e) => setNewConsumo(e.target.value)}
              placeholder="Monto"
              aria-label="Monto del consumo"
              className="min-w-0 flex-1 px-4 py-3 rounded-xl text-base font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all"
            />
            <button
              type="submit"
              disabled={parseAmount(newConsumo) === null}
              className="shrink-0 px-4 rounded-xl bg-gradient-to-br from-lime-500 to-green-600 text-white font-semibold shadow-lg shadow-lime-500/30 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none transition-all"
            >
              Sumar
            </button>
          </form>

          {consumos.length === 0 ? (
            <p className="mt-4 text-xs text-gray-400 dark:text-gray-500">
              Todavía no sumaste nada. Enter también suma.
            </p>
          ) : (
            <>
              <ol className="mt-4 space-y-1.5">
                {consumos.map((item, index) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 pl-3 pr-1 py-1.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700"
                  >
                    <span className="w-5 text-xs tabular-nums text-gray-400 dark:text-gray-500">
                      {index + 1}
                    </span>
                    <span className="flex-1 text-right font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                      ${formatAmount(item.amount)}
                    </span>
                    <button
                      onClick={() => handleRemoveConsumo(item.id)}
                      aria-label={`Quitar el consumo ${index + 1}`}
                      className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ol>

              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-lime-700 dark:text-lime-300 mb-0.5">
                    Suma
                  </p>
                  <p className="text-2xl font-bold tabular-nums tracking-tight bg-gradient-to-br from-lime-600 to-green-600 dark:from-lime-400 dark:to-green-400 bg-clip-text text-transparent break-all">
                    ${formatAmount(sumaConsumos)}
                  </p>
                </div>
                <button
                  onClick={() => setConsumos(CONSUMOS_FALLBACK)}
                  className="shrink-0 px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold transition-colors text-sm"
                >
                  Vaciar
                </button>
              </div>
            </>
          )}
        </aside>
      </main>
    </>
  );
}
