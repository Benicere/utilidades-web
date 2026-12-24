"use client";

// Mandar texto a un chat de Telegram con un bot propio, directo a la Bot API (sin servidor en el medio:
// api.telegram.org acepta pedidos desde el navegador).
//
// El token y el chat se guardan SÓLO en el localStorage de este navegador. La app es estática y su
// código es público: un token escrito en el código lo podría usar cualquiera que abra la página.

import { useStoredState } from "./useStoredState";

export type TelegramConfig = {
  token: string;
  chatId: string;
};

const STORAGE_KEY = "telegram-config";
const CONFIG_FALLBACK: TelegramConfig | null = null;
const MAX_LENGTH = 4000; // Telegram corta en 4096 por mensaje; dejamos margen

// Constante fuera de cualquier componente: useStoredState necesita identidad estable
function reviveConfig(raw: unknown): TelegramConfig | null {
  if (typeof raw !== "object" || raw === null) return null;
  const candidate = raw as Partial<TelegramConfig>;
  if (typeof candidate.token !== "string" || typeof candidate.chatId !== "string") return null;
  if (candidate.token === "" || candidate.chatId === "") return null;
  return { token: candidate.token, chatId: candidate.chatId };
}

export function useTelegramConfig() {
  return useStoredState(STORAGE_KEY, CONFIG_FALLBACK, reviveConfig);
}

// Entra: texto de cualquier largo, sale: pedazos que entran en un mensaje, cortados en saltos de línea
export function splitMessage(text: string): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const line of text.split("\n")) {
    let rest = line;
    // Una línea sola más larga que el tope se corta a lo bruto
    while (rest.length > MAX_LENGTH) {
      if (current !== "") chunks.push(current);
      current = "";
      chunks.push(rest.slice(0, MAX_LENGTH));
      rest = rest.slice(MAX_LENGTH);
    }
    const candidate = current === "" ? rest : `${current}\n${rest}`;
    if (candidate.length > MAX_LENGTH) {
      chunks.push(current);
      current = rest;
    } else {
      current = candidate;
    }
  }
  if (current.trim() !== "") chunks.push(current);
  return chunks;
}

// Traduce lo que contesta Telegram a algo que se entienda
function describeError(status: number, description: string | undefined): string {
  const detail = (description ?? "").toLowerCase();
  if (status === 401 || status === 404) return "El token del bot no es válido.";
  if (detail.includes("chat not found")) {
    return "No encuentro ese chat. Revisá el Chat ID y que le hayas escrito al bot alguna vez.";
  }
  if (detail.includes("blocked")) return "El bot está bloqueado en ese chat.";
  if (status === 429) return "Telegram pidió esperar un poco. Probá en unos segundos.";
  return description ? `Telegram dijo: ${description}` : `Telegram respondió ${status}.`;
}

// Entra: la conexión y el texto, sale: nada si llegó, o un Error con el motivo en castellano
export async function sendTelegram(config: TelegramConfig, text: string): Promise<void> {
  const chunks = splitMessage(text);
  if (chunks.length === 0) throw new Error("No hay nada para mandar.");

  for (const chunk of chunks) {
    let response: Response;
    try {
      response = await fetch(`https://api.telegram.org/bot${config.token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: config.chatId,
          text: chunk,
          link_preview_options: { is_disabled: true }, // los dominios no se vuelven tarjetas
        }),
      });
    } catch {
      throw new Error("Sin conexión con Telegram.");
    }
    const data = (await response.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
    if (!response.ok || data?.ok !== true) throw new Error(describeError(response.status, data?.description));
  }
}
