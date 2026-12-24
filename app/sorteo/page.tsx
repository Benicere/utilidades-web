"use client";

// Sorteo: pegás una lista de nombres y elige al azar, mezcla el orden o arma equipos.
// La lista queda guardada en el navegador; los resultados son de cada tirada.

import { useMemo, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";
import { useStoredState } from "../components/useStoredState";

type Modo = "elegir" | "mezclar" | "equipos";

type Resultado =
  | { tipo: "lista"; titulo: string; items: string[] }
  | { tipo: "equipos"; grupos: string[][] };

const STORAGE_KEY = "sorteo-participantes";
const FALLBACK_PARTICIPANTES = "";

// Constante fuera del componente: useStoredState necesita identidad estable
function reviveParticipantes(raw: unknown): string {
  return typeof raw === "string" ? raw : FALLBACK_PARTICIPANTES;
}

// Mezcla una copia con Fisher-Yates (sesgo cero, a diferencia de sort(() => Math.random() - 0.5))
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Acepta un nombre por línea o separados por coma
function parseParticipantes(text: string): string[] {
  return text
    .split(/[\n,]/)
    .map((nombre) => nombre.trim())
    .filter((nombre) => nombre !== "");
}

export default function Sorteo() {
  const [participantes, setParticipantes] = useStoredState(
    STORAGE_KEY,
    FALLBACK_PARTICIPANTES,
    reviveParticipantes,
  );
  const [modo, setModo] = useState<Modo>("elegir");
  const [cantidad, setCantidad] = useState("1");
  const [porEquipo, setPorEquipo] = useState("2");
  const [resultado, setResultado] = useState<Resultado | null>(null);

  const [minimo, setMinimo] = useState("1");
  const [maximo, setMaximo] = useState("100");
  const [numeroAlAzar, setNumeroAlAzar] = useState<number | null>(null);

  // Lógica pura
  const nombres = useMemo(() => parseParticipantes(participantes), [participantes]);

  const cantidadElegidos = useMemo(() => {
    const value = parseInt(cantidad, 10);
    if (isNaN(value) || value < 1) return 1;
    return Math.min(value, nombres.length);
  }, [cantidad, nombres.length]);

  const tamanoEquipo = useMemo(() => {
    const value = parseInt(porEquipo, 10);
    if (isNaN(value) || value < 1) return 1;
    return value;
  }, [porEquipo]);

  // Handlers
  function handleSortear() {
    if (nombres.length === 0) return;

    if (modo === "elegir") {
      const elegidos = shuffle(nombres).slice(0, cantidadElegidos);
      setResultado({
        tipo: "lista",
        titulo: elegidos.length === 1 ? "El elegido" : `Los ${elegidos.length} elegidos`,
        items: elegidos,
      });
      return;
    }

    if (modo === "mezclar") {
      setResultado({ tipo: "lista", titulo: "Orden al azar", items: shuffle(nombres) });
      return;
    }

    const mezclados = shuffle(nombres);
    const grupos: string[][] = [];
    for (let i = 0; i < mezclados.length; i += tamanoEquipo) {
      grupos.push(mezclados.slice(i, i + tamanoEquipo));
    }
    setResultado({ tipo: "equipos", grupos });
  }

  // Saca a los elegidos de la lista para que no vuelvan a salir
  function handleQuitarElegidos() {
    if (resultado === null || resultado.tipo !== "lista") return;
    const elegidos = new Set(resultado.items);
    setParticipantes(nombres.filter((nombre) => !elegidos.has(nombre)).join("\n"));
    setResultado(null);
  }

  function handleNumeroAlAzar() {
    const min = parseInt(minimo, 10);
    const max = parseInt(maximo, 10);
    if (isNaN(min) || isNaN(max) || max < min) return;
    setNumeroAlAzar(min + Math.floor(Math.random() * (max - min + 1)));
  }

  // Texto para Telegram: la tirada tal cual se ve
  function buildResultadoMessage(): string {
    if (resultado === null) return "";
    if (resultado.tipo === "lista") {
      return [`${resultado.titulo}:`, ...resultado.items.map((nombre, index) => `${index + 1}. ${nombre}`)].join("\n");
    }
    return resultado.grupos.map((grupo, index) => `Equipo ${index + 1}: ${grupo.join(", ")}`).join("\n");
  }

  const inputClass =
    "w-full px-4 py-3 rounded-xl text-base font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all";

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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500 to-amber-600 text-white shadow-lg shadow-red-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" />
              <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" />
              <circle cx="12" cy="12" r="1.2" fill="currentColor" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Sorteo
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Elegí al azar, mezclá el orden o armá equipos.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
            Participantes ({nombres.length}) — uno por línea o separados por coma
          </label>
          <textarea
            value={participantes}
            onChange={(e) => setParticipantes(e.target.value)}
            rows={6}
            placeholder={"Ana\nBruno\nCami\nDani"}
            className="w-full px-4 py-3 rounded-xl text-base bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all resize-y"
          />

          {/* Modo */}
          <div className="grid grid-cols-3 gap-2 mt-5 mb-5">
            {(
              [
                { id: "elegir", label: "Elegir" },
                { id: "mezclar", label: "Mezclar" },
                { id: "equipos", label: "Equipos" },
              ] as const
            ).map((opcion) => (
              <button
                key={opcion.id}
                onClick={() => {
                  setModo(opcion.id);
                  setResultado(null);
                }}
                className={`py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  modo === opcion.id
                    ? "bg-red-500/10 text-red-700 dark:text-red-300"
                    : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                }`}
              >
                {opcion.label}
              </button>
            ))}
          </div>

          {modo === "elegir" && (
            <div className="mb-5">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                ¿Cuántos elijo?
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                className={inputClass}
              />
            </div>
          )}

          {modo === "equipos" && (
            <div className="mb-5">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                Integrantes por equipo
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={porEquipo}
                onChange={(e) => setPorEquipo(e.target.value)}
                className={inputClass}
              />
            </div>
          )}

          <button
            onClick={handleSortear}
            disabled={nombres.length === 0}
            className="w-full py-4 rounded-2xl bg-gradient-to-br from-red-500 to-amber-600 text-white text-lg font-bold shadow-lg hover:shadow-red-500/30 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 transition-all"
          >
            Sortear
          </button>
        </div>

        {/* Resultado */}
        {resultado !== null && (
          <div className="mt-6 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40 animate-fade-in">
            {resultado.tipo === "lista" ? (
              <>
                <p className="text-xs font-medium text-red-700/70 dark:text-red-300/70 uppercase tracking-wider mb-4">
                  {resultado.titulo}
                </p>
                <ol className="space-y-2">
                  {resultado.items.map((nombre, index) => (
                    <li
                      key={`${nombre}-${index}`}
                      className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-br from-red-50 to-amber-50 dark:from-red-500/10 dark:to-amber-500/10 border border-red-200 dark:border-red-500/30"
                    >
                      <span className="shrink-0 w-7 h-7 rounded-lg bg-red-500/10 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-center tabular-nums">
                        {index + 1}
                      </span>
                      <span className="font-semibold text-gray-900 dark:text-gray-100 break-words">
                        {nombre}
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button
                    onClick={handleQuitarElegidos}
                    className="w-full py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold transition-colors text-sm"
                  >
                    Sacarlos de la lista
                  </button>
                  <TelegramButton getText={buildResultadoMessage} />
                </div>
              </>
            ) : (
              <>
                <p className="text-xs font-medium text-red-700/70 dark:text-red-300/70 uppercase tracking-wider mb-4">
                  {resultado.grupos.length} equipos
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {resultado.grupos.map((grupo, index) => (
                    <div
                      key={index}
                      className="p-4 rounded-2xl border border-gray-200 dark:border-gray-800"
                    >
                      <p className="text-sm font-bold text-red-600 dark:text-red-400 mb-2">
                        Equipo {index + 1}
                      </p>
                      <ul className="space-y-1">
                        {grupo.map((nombre, i) => (
                          <li
                            key={`${nombre}-${i}`}
                            className="text-sm text-gray-700 dark:text-gray-300 break-words"
                          >
                            {nombre}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <TelegramButton className="mt-4 w-full" getText={buildResultadoMessage} />
              </>
            )}
          </div>
        )}

        {/* Número al azar */}
        <div className="mt-6 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
            Número al azar
          </h2>
          <div className="flex gap-3 items-end">
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                Desde
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={minimo}
                onChange={(e) => setMinimo(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                Hasta
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={maximo}
                onChange={(e) => setMaximo(e.target.value)}
                className={inputClass}
              />
            </div>
            <button
              onClick={handleNumeroAlAzar}
              className="px-5 py-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300 font-semibold text-sm transition-colors"
            >
              Tirar
            </button>
          </div>

          {numeroAlAzar !== null && (
            <>
              <p className="mt-5 text-center text-6xl font-bold tabular-nums bg-gradient-to-br from-red-600 to-amber-600 dark:from-red-400 dark:to-amber-400 bg-clip-text text-transparent animate-fade-in">
                {numeroAlAzar}
              </p>
              <div className="mt-3 text-center">
                <TelegramButton
                  variant="link"
                  getText={() => `Número al azar entre ${minimo} y ${maximo}: ${numeroAlAzar}`}
                />
              </div>
            </>
          )}
        </div>

        <div className="mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
          Tip: la lista de participantes queda guardada en este navegador.
        </div>
      </main>
    </>
  );
}
