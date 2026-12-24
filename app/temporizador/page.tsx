"use client";

// Temporizador: cuenta regresiva con alarma. Presets rápidos (pomodoro, cocina)
// y avisa aunque estés en otra pestaña (sonido + tiempo en el título), y por Telegram si está conectado.

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramDialog } from "../components/TelegramButton";
import { sendTelegram, useTelegramConfig, type TelegramConfig } from "../components/telegram";
import { useStoredState } from "../components/useStoredState";

type Preset = {
  label: string;
  minutes: number;
};

const PRESETS: Preset[] = [
  { label: "1 min", minutes: 1 },
  { label: "3 min", minutes: 3 },
  { label: "5 min", minutes: 5 },
  { label: "10 min", minutes: 10 },
  { label: "Pomodoro", minutes: 25 },
  { label: "Descanso", minutes: 5 },
];

const pad = (n: number) => n.toString().padStart(2, "0");

// Aviso por Telegram al terminar: prendido por defecto (sólo actúa si hay bot conectado)
const AVISO_KEY = "temporizador-aviso-telegram";
const AVISO_FALLBACK = true;

function reviveAviso(raw: unknown): boolean {
  return typeof raw === "boolean" ? raw : AVISO_FALLBACK;
}

// Entra: ms configurados, sale: "25 min", "1 h 30 min", "45 s"
function describeDuration(ms: number): string {
  const totalSeconds = Math.round(ms / 1000);
  const parts: string[] = [];
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) parts.push(`${hours} h`);
  if (minutes > 0) parts.push(`${minutes} min`);
  if (seconds > 0) parts.push(`${seconds} s`);
  return parts.join(" ") || "0 s";
}

// Entra: ms restantes, sale: las partes ya formateadas para mostrar
function formatRemaining(ms: number): { main: string; cs: string } {
  const clamped = Math.max(0, ms);
  const totalCs = Math.ceil(clamped / 10);
  const cs = totalCs % 100;
  const totalSeconds = Math.floor(clamped / 1000);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);

  const main =
    hours > 0
      ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(minutes)}:${pad(seconds)}`;
  return { main, cs: pad(cs) };
}

// Entra: texto de un input de tiempo, sale: número >= 0 (los vacíos valen 0)
function parseUnit(text: string): number {
  const value = parseInt(text, 10);
  if (isNaN(value) || value < 0) return 0;
  return value;
}

// Tres beeps con WebAudio: no hace falta embeber un archivo de sonido
function playAlarm(): AudioContext | null {
  try {
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;

    const ctx = new AudioCtor();
    for (let i = 0; i < 3; i++) {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + i * 0.5;

      oscillator.frequency.value = 880;
      oscillator.type = "sine";
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.3, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);

      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.45);
    }
    return ctx;
  } catch {
    return null; // sin permiso de audio: el aviso visual igual funciona
  }
}

export default function Temporizador() {
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("5");
  const [seconds, setSeconds] = useState("0");
  const [remaining, setRemaining] = useState<number | null>(null); // null = sin arrancar
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [telegramConfig] = useTelegramConfig();
  const [avisarTelegram, setAvisarTelegram] = useStoredState(AVISO_KEY, AVISO_FALLBACK, reviveAviso);
  const [telegramDialogOpen, setTelegramDialogOpen] = useState(false);

  // Refs para el loop: no causan re-render
  const deadlineRef = useRef<number>(0); // performance.now() del final
  const rafRef = useRef<number | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  // El loop se arma una vez por arranque: lee de acá lo último en vez de quedarse con valores viejos
  const avisoRef = useRef<{ config: TelegramConfig | null; avisar: boolean; duracion: string }>({
    config: null,
    avisar: false,
    duracion: "",
  });

  // Lógica pura
  const configuredMs = useMemo(() => {
    return (parseUnit(hours) * 3600 + parseUnit(minutes) * 60 + parseUnit(seconds)) * 1000;
  }, [hours, minutes, seconds]);

  useEffect(() => {
    avisoRef.current = { config: telegramConfig, avisar: avisarTelegram, duracion: describeDuration(configuredMs) };
  });

  const displayMs = remaining ?? configuredMs;
  const { main, cs } = useMemo(() => formatRemaining(displayMs), [displayMs]);

  const progressPercent = useMemo(() => {
    if (remaining === null || configuredMs <= 0) return 0;
    return Math.min(100, Math.max(0, (1 - remaining / configuredMs) * 100));
  }, [remaining, configuredMs]);

  // Loop de la cuenta regresiva: se reagenda solo hasta llegar a cero
  useEffect(() => {
    if (!running) return;

    function tick() {
      const left = deadlineRef.current - performance.now();
      if (left <= 0) {
        setRemaining(0);
        setRunning(false);
        setFinished(true);
        audioRef.current = playAlarm();
        const aviso = avisoRef.current;
        if (aviso.avisar && aviso.config !== null) {
          // Si falla (sin conexión), la alarma y el título igual avisan
          sendTelegram(aviso.config, `⏰ Terminó el temporizador de ${aviso.duracion}.`).catch(() => {});
        }
        return;
      }
      setRemaining(left);
      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [running]);

  // El título de la pestaña hace de aviso cuando estás mirando otra cosa
  useEffect(() => {
    if (finished) {
      document.title = "¡Listo! · Temporizador";
    } else if (running && remaining !== null) {
      document.title = `${formatRemaining(remaining).main} · Temporizador`;
    } else {
      document.title = "Temporizador · Utilidades";
    }
    return () => {
      document.title = "Utilidades";
    };
  }, [running, finished, remaining]);

  // Handlers
  function handleStartPause() {
    if (running) {
      setRemaining(deadlineRef.current - performance.now()); // congelar lo que queda
      setRunning(false);
      return;
    }

    const base = remaining ?? configuredMs;
    if (base <= 0) return;
    deadlineRef.current = performance.now() + base;
    setFinished(false);
    setRunning(true);
  }

  function handleReset() {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    audioRef.current?.close().catch(() => {});
    audioRef.current = null;
    setRemaining(null);
    setRunning(false);
    setFinished(false);
  }

  function handlePreset(preset: Preset) {
    handleReset();
    setHours("0");
    setMinutes(preset.minutes.toString());
    setSeconds("0");
  }

  const puedeArrancar = (remaining ?? configuredMs) > 0;

  const inputClass =
    "w-full px-3 py-3 rounded-xl text-2xl font-bold text-center tabular-nums bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all disabled:opacity-60";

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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-lg shadow-orange-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 13V9M9 2h6" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Temporizador
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Cuenta regresiva con alarma. Ponés el tiempo y te avisa.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <div
            className={`p-8 rounded-2xl border text-center mb-6 transition-colors ${
              finished
                ? "bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-500/10 dark:to-teal-500/10 border-emerald-300 dark:border-emerald-500/40"
                : "bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-500/10 dark:to-red-500/10 border-orange-200 dark:border-orange-500/30"
            }`}
          >
            <p
              className={`text-xs font-medium uppercase tracking-wider mb-2 ${
                finished
                  ? "text-emerald-700/70 dark:text-emerald-300/70"
                  : "text-orange-700/70 dark:text-orange-300/70"
              }`}
            >
              {finished ? "¡Se terminó!" : running ? "Corriendo" : "Listo para arrancar"}
            </p>
            <div className="flex items-baseline justify-center gap-1 font-mono tabular-nums tracking-tight">
              <span
                className={`text-6xl sm:text-7xl font-bold bg-gradient-to-br bg-clip-text text-transparent ${
                  finished
                    ? "from-emerald-600 to-teal-600 dark:from-emerald-400 dark:to-teal-400"
                    : "from-orange-600 to-red-600 dark:from-orange-400 dark:to-red-400"
                }`}
              >
                {main}
              </span>
              <span className="text-3xl sm:text-4xl font-bold text-orange-500/70 dark:text-orange-400/70">
                .{cs}
              </span>
            </div>

            {remaining !== null && (
              <div className="mt-5 h-2 w-full rounded-full bg-orange-200/60 dark:bg-orange-500/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-500 to-red-500 transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            )}
          </div>

          {/* Tiempo a contar */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            {(
              [
                { label: "Horas", value: hours, setter: setHours },
                { label: "Minutos", value: minutes, setter: setMinutes },
                { label: "Segundos", value: seconds, setter: setSeconds },
              ] as const
            ).map((campo) => (
              <div key={campo.label}>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 text-center">
                  {campo.label}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={campo.value}
                  onChange={(e) => campo.setter(e.target.value)}
                  disabled={running || remaining !== null}
                  className={inputClass}
                />
              </div>
            ))}
          </div>

          {/* Presets */}
          <div className="grid grid-cols-3 gap-2 mb-5">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => handlePreset(preset)}
                className="py-2.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-700 dark:text-orange-300 font-semibold text-sm transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleReset}
              disabled={remaining === null && !running}
              className="py-4 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 dark:text-gray-300 font-semibold transition-colors"
            >
              Reiniciar
            </button>
            <button
              onClick={handleStartPause}
              disabled={!puedeArrancar}
              className={`py-4 rounded-xl text-white font-bold shadow-lg active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 transition-all ${
                running
                  ? "bg-gradient-to-br from-amber-500 to-orange-600 hover:shadow-amber-500/30"
                  : "bg-gradient-to-br from-orange-500 to-red-600 hover:shadow-orange-500/30"
              }`}
            >
              {running ? "Pausar" : remaining !== null ? "Reanudar" : "Iniciar"}
            </button>
          </div>

          {/* Aviso por Telegram: llega al celu aunque no estés mirando la compu */}
          <div className="mt-5 text-center">
            {telegramConfig === null ? (
              <button
                type="button"
                onClick={() => setTelegramDialogOpen(true)}
                className="text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline"
              >
                Conectá Telegram y te aviso ahí cuando termine
              </button>
            ) : (
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={avisarTelegram}
                  onChange={(e) => setAvisarTelegram(e.target.checked)}
                  className="w-4 h-4 rounded accent-sky-600"
                />
                Avisarme por Telegram cuando termine
              </label>
            )}
          </div>
          {telegramDialogOpen && <TelegramDialog onClose={() => setTelegramDialogOpen(false)} />}
        </div>

        <div className="mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
          Tip: mientras corre, el tiempo se ve en el título de la pestaña.
        </div>
      </main>
    </>
  );
}
