"use client";

// Botón "mandar a Telegram" que comparten las herramientas, más la ventana para conectar el bot.
// Si todavía no hay bot conectado, el botón abre la ventana y manda apenas queda conectado.

import { useEffect, useRef, useState } from "react";
import { sendTelegram, useTelegramConfig, type TelegramConfig } from "./telegram";

type EstadoEnvio = "idle" | "sending" | "ok" | "error";

const TEST_MESSAGE = "Utilidades conectada: los resultados que mandes te van a llegar a este chat.";

function SendIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  );
}

// ─── Ventana de conexión ──────────────────────────────────────────────────────

export function TelegramDialog({
  onClose,
  onConnected,
}: {
  onClose: () => void;
  onConnected?: (config: TelegramConfig) => void;
}) {
  const [config, setConfig] = useTelegramConfig();
  const [token, setToken] = useState(config?.token ?? "");
  const [chatId, setChatId] = useState(config?.chatId ?? "");
  const [probando, setProbando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // <dialog> nativo: showModal() da foco atrapado, fondo y Esc sin escribir nada de eso a mano
  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  async function handleConnect() {
    const candidate: TelegramConfig = { token: token.trim(), chatId: chatId.trim() };
    if (candidate.token === "" || candidate.chatId === "") {
      setError("Completá los dos datos.");
      return;
    }
    setProbando(true);
    setError(null);
    try {
      await sendTelegram(candidate, TEST_MESSAGE); // probar antes de guardar: si falla, no queda a medias
      setConfig(candidate);
      onConnected?.(candidate);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo conectar.");
    } finally {
      setProbando(false);
    }
  }

  function handleDisconnect() {
    setConfig(null);
    onClose();
  }

  const inputClass =
    "w-full px-4 py-3 rounded-xl text-sm font-mono bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all";

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="telegram-dialog-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl p-0 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-800 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          handleConnect();
        }}
        className="p-6 sm:p-8"
      >
        <div className="flex items-center gap-3 mb-2">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <SendIcon size={18} />
          </span>
          <h2 id="telegram-dialog-title" className="text-lg font-bold">
            {config === null ? "Conectar Telegram" : "Telegram conectado"}
          </h2>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-5">
          Los resultados te llegan a un chat de Telegram por medio de tu bot. Estos datos quedan
          guardados sólo en este navegador.
        </p>

        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="telegram-token">
          Token del bot
        </label>
        <input
          id="telegram-token"
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="123456789:AAH..."
          className={`${inputClass} mb-4`}
        />

        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="telegram-chat">
          Chat ID
        </label>
        <input
          id="telegram-chat"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          value={chatId}
          onChange={(e) => setChatId(e.target.value)}
          placeholder="123456789"
          className={inputClass}
        />
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          El token te lo da @BotFather. El Chat ID es el de tu chat con el bot (tenés que haberle
          escrito al menos una vez). Al conectar te llega un mensaje de prueba.
        </p>

        {error !== null && (
          <p role="alert" className="mt-4 p-3 rounded-xl bg-rose-500/10 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {config !== null && (
            <button
              type="button"
              onClick={handleDisconnect}
              className="mr-auto text-sm font-semibold text-gray-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
            >
              Desconectar
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className={`${config === null ? "ml-auto" : ""} px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold text-sm transition-colors`}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={probando}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm shadow-lg shadow-sky-500/30 disabled:opacity-60 disabled:cursor-wait transition-colors"
          >
            {probando ? "Probando…" : config === null ? "Conectar y probar" : "Guardar y probar"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

// ─── Botón de envío ───────────────────────────────────────────────────────────

type TelegramButtonProps = {
  getText: () => string; // se arma al tocar: no hace falta recalcular el mensaje en cada render
  disabled?: boolean;
  label?: string;
  variant?: "button" | "link"; // "link": texto chico, para ir al lado de un "Copiar todos"
  className?: string;
};

export function TelegramButton({
  getText,
  disabled = false,
  label = "Telegram",
  variant = "button",
  className = "",
}: TelegramButtonProps) {
  const [config] = useTelegramConfig();
  const [estado, setEstado] = useState<EstadoEnvio>("idle");
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  async function enviar(destino: TelegramConfig) {
    setEstado("sending");
    try {
      await sendTelegram(destino, getText());
      setEstado("ok");
      setError(null);
    } catch (e) {
      setEstado("error");
      setError(e instanceof Error ? e.message : "No se pudo mandar.");
    }
    setTimeout(() => setEstado("idle"), 2500);
  }

  function handleClick() {
    if (estado === "sending") return;
    if (config === null) {
      setDialogOpen(true); // sin bot todavía: conectar y mandar de una
      return;
    }
    enviar(config);
  }

  const texto =
    estado === "sending" ? "Mandando…" : estado === "ok" ? "¡Enviado!" : estado === "error" ? "No se pudo" : label;

  const colores =
    estado === "ok"
      ? "text-emerald-700 dark:text-emerald-300"
      : estado === "error"
        ? "text-rose-700 dark:text-rose-300"
        : "text-sky-700 dark:text-sky-300";

  const base =
    variant === "link"
      ? `inline-flex items-center gap-1.5 text-xs font-semibold hover:underline ${colores}`
      : `inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-colors ${colores} ${
          estado === "ok"
            ? "bg-emerald-500/10"
            : estado === "error"
              ? "bg-rose-500/10"
              : "bg-sky-500/10 hover:bg-sky-500/20"
        }`;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        title={error ?? (config === null ? "Conectar Telegram y mandar" : "Mandar a tu chat de Telegram")}
        className={`${base} disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
      >
        <SendIcon size={variant === "link" ? 13 : 16} />
        <span aria-live="polite">{texto}</span>
      </button>
      {dialogOpen && <TelegramDialog onClose={() => setDialogOpen(false)} onConnected={enviar} />}
    </>
  );
}

// ─── Acceso en la portada: muestra si hay bot conectado y abre la ventana ─────

export function TelegramConnect() {
  const [config] = useTelegramConfig();
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setDialogOpen(true)}
        aria-label={config === null ? "Conectar Telegram" : "Telegram conectado"}
        title={config === null ? "Conectar Telegram" : "Telegram conectado"}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-700 shadow-sm transition-all hover:border-gray-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-gray-700"
      >
        <SendIcon size={18} />
        {config !== null && (
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-gray-900" />
        )}
      </button>
      {dialogOpen && <TelegramDialog onClose={() => setDialogOpen(false)} />}
    </>
  );
}
