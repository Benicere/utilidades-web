"use client";

// Cronómetro: cuenta hacia arriba con precisión de centésimas
// Start/pause/reset + vueltas (laps). Usa performance.now() + rAF para evitar drift.

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";

type Lap = {
  index: number;
  total: number;
  split: number;
};

function formatTime(ms: number): { main: string; cs: string } {
  const totalCs = Math.floor(ms / 10);
  const cs = totalCs % 100;
  const totalSeconds = Math.floor(totalCs / 100);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);

  const pad = (n: number) => n.toString().padStart(2, "0");
  const main =
    hours > 0
      ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(minutes)}:${pad(seconds)}`;
  return { main, cs: pad(cs) };
}

// Qué vuelta se pinta de verde: la más corta (correr) o la más larga (aguantar)
type MejorVuelta = "corta" | "larga";

export default function Cronometro() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<Lap[]>([]);
  const [mejorVuelta, setMejorVuelta] = useState<MejorVuelta>("corta");

  // Refs para el loop de rAF — no causan re-render
  const startRef = useRef<number>(0); // performance.now() del último start/resume
  const accumulatedRef = useRef<number>(0); // ms acumulados antes del último start
  const rafRef = useRef<number | null>(null);

  // El loop de rAF se arma dentro del efecto: una funcion nombrada puede
  // reagendarse a si misma sin que nadie la lea antes de estar declarada.
  useEffect(() => {
    if (!running) return;
    startRef.current = performance.now();

    function tick() {
      setElapsed(accumulatedRef.current + (performance.now() - startRef.current));
      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [running]);

  function handleStartPause() {
    if (running) {
      // Pause: congelar tiempo acumulado
      accumulatedRef.current += performance.now() - startRef.current;
      setRunning(false);
    } else {
      setRunning(true);
    }
  }

  function handleReset() {
    accumulatedRef.current = 0;
    setElapsed(0);
    setLaps([]);
    setRunning(false);
  }

  function handleLap() {
    setLaps((prev) => {
      const lastTotal = prev.length > 0 ? prev[0].total : 0;
      const lap: Lap = {
        index: prev.length + 1,
        total: elapsed,
        split: elapsed - lastTotal,
      };
      return [lap, ...prev];
    });
  }

  // Tiempo de la vuelta en curso: el display grande vuelve a cero en cada vuelta
  const lastLapTotal = laps.length > 0 ? laps[0].total : 0;
  const currentLap = elapsed - lastLapTotal;

  const { main, cs } = useMemo(() => formatTime(currentLap), [currentLap]);
  const total = useMemo(() => formatTime(elapsed), [elapsed]);

  // Vuelta más corta y más larga (sólo cuando hay >=2). Cuál es la "buena"
  // depende del criterio: corriendo conviene la corta, aguantando la larga.
  const { goodIndex, badIndex } = useMemo(() => {
    if (laps.length < 2) return { goodIndex: null, badIndex: null };
    let min = laps[0];
    let max = laps[0];
    for (const lap of laps) {
      if (lap.split < min.split) min = lap;
      if (lap.split > max.split) max = lap;
    }
    return mejorVuelta === "corta"
      ? { goodIndex: min.index, badIndex: max.index }
      : { goodIndex: max.index, badIndex: min.index };
  }, [laps, mejorVuelta]);

  // Texto para Telegram: el total y cada vuelta en orden (en pantalla van al revés)
  function buildMessage(): string {
    const lines = [`Cronómetro: ${total.main}.${total.cs}`];
    for (const lap of [...laps].reverse()) {
      const split = formatTime(lap.split);
      const acumulado = formatTime(lap.total);
      lines.push(`Vuelta ${lap.index}: ${split.main}.${split.cs} (total ${acumulado.main}.${acumulado.cs})`);
    }
    return lines.join("\n");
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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-rose-600 text-white shadow-lg shadow-fuchsia-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2 2M9 2h6M12 5V2" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Cronómetro
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Tiempo arriba, vueltas, precisión de centésimas.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <div className="p-8 rounded-2xl bg-gradient-to-br from-fuchsia-50 to-rose-50 dark:from-fuchsia-500/10 dark:to-rose-500/10 border border-fuchsia-200 dark:border-fuchsia-500/30 text-center mb-6">
            <p className="text-xs font-medium text-fuchsia-700/70 dark:text-fuchsia-300/70 uppercase tracking-wider mb-2">
              {laps.length > 0 ? `Vuelta ${laps.length + 1}` : "Vuelta 1"}
            </p>
            <div className="flex items-baseline justify-center gap-1 font-mono tabular-nums tracking-tight">
              <span className="text-6xl sm:text-7xl font-bold bg-gradient-to-br from-fuchsia-600 to-rose-600 dark:from-fuchsia-400 dark:to-rose-400 bg-clip-text text-transparent">
                {main}
              </span>
              <span className="text-3xl sm:text-4xl font-bold text-fuchsia-500/70 dark:text-fuchsia-400/70">
                .{cs}
              </span>
            </div>
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 font-mono tabular-nums">
              Acumulado total {total.main}.{total.cs}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-2">
            <button
              onClick={handleReset}
              disabled={elapsed === 0 && !running}
              className="py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 dark:text-gray-300 font-semibold transition-colors text-sm"
            >
              Reset
            </button>
            <button
              onClick={handleStartPause}
              className={`py-3 rounded-xl text-white font-semibold transition-all text-sm shadow-lg ${
                running
                  ? "bg-gradient-to-br from-amber-500 to-orange-600 hover:shadow-amber-500/30"
                  : "bg-gradient-to-br from-fuchsia-500 to-rose-600 hover:shadow-fuchsia-500/30"
              }`}
            >
              {running ? "Pausar" : elapsed === 0 ? "Iniciar" : "Reanudar"}
            </button>
            <button
              onClick={handleLap}
              disabled={!running}
              className="py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 dark:text-gray-300 font-semibold transition-colors text-sm"
            >
              Vuelta
            </button>
          </div>

          {elapsed > 0 && (
            <div className="mt-4 text-center">
              <TelegramButton variant="link" getText={buildMessage} />
            </div>
          )}
        </div>

        {laps.length > 0 && (
          <div className="mt-6 bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40 animate-fade-in">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                Vueltas ({laps.length})
              </h2>
              <button
                onClick={() => setMejorVuelta((prev) => (prev === "corta" ? "larga" : "corta"))}
                className="shrink-0 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 transition-colors"
              >
                Mejor = {mejorVuelta === "corta" ? "la más corta" : "la más larga"}
              </button>
            </div>

            <div className="text-xs text-gray-500 dark:text-gray-500 flex items-center gap-3 mb-4">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {mejorVuelta === "corta" ? "más corta" : "más larga"} (mejor)
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                {mejorVuelta === "corta" ? "más larga" : "más corta"} (peor)
              </span>
            </div>
            <div className="max-h-80 overflow-y-auto">
              <table className="w-full text-sm font-mono tabular-nums">
                <thead className="text-xs text-gray-500 dark:text-gray-500 uppercase tracking-wider">
                  <tr className="border-b border-gray-200 dark:border-gray-800">
                    <th className="text-left py-2 font-medium">#</th>
                    <th className="text-right py-2 font-medium">Parcial</th>
                    <th className="text-right py-2 font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {laps.map((lap) => {
                    const isGood = lap.index === goodIndex;
                    const isBad = lap.index === badIndex;
                    const split = formatTime(lap.split);
                    const total = formatTime(lap.total);
                    return (
                      <tr
                        key={lap.index}
                        className={`border-b border-gray-100 dark:border-gray-800/50 last:border-0 ${
                          isGood
                            ? "text-emerald-600 dark:text-emerald-400"
                            : isBad
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        <td className="py-2.5 font-sans font-medium">
                          Vuelta {lap.index}
                        </td>
                        <td className="text-right py-2.5">
                          {split.main}.{split.cs}
                        </td>
                        <td className="text-right py-2.5 text-gray-500 dark:text-gray-500">
                          {total.main}.{total.cs}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
          Tip: usá &quot;Vuelta&quot; para registrar tiempos parciales mientras corre.
        </div>
      </main>
    </>
  );
}
