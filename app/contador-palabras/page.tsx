"use client";

// Contador de Palabras: caracteres, palabras, líneas, párrafos
// Actualización reactiva mientras escribes

import { useMemo, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { TelegramButton } from "../components/TelegramButton";
import { StatCard } from "../components/StatCard";

export default function ContadorPalabras() {
  const [text, setText] = useState("");

  const stats = useMemo(() => {
    const chars = text.length;
    const charsNoSpace = text.replace(/\s/g, "").length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text ? text.split("\n").length : 0;
    const paragraphs = text
      .split(/\n\n+/)
      .filter((p) => p.trim())
      .length;

    return { chars, charsNoSpace, words, lines, paragraphs };
  }, [text]);

  return (
    <>
      <div className="fixed inset-0 bg-grid pointer-events-none opacity-50" />
      <div className="fixed inset-0 bg-gradient-to-b from-transparent via-transparent to-gray-50 dark:to-gray-950 pointer-events-none" />

      <main className="relative flex-1 px-6 py-10 max-w-4xl mx-auto w-full">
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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-lg shadow-pink-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Contador de Palabras
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Caracteres, palabras, líneas.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 shadow-xl shadow-gray-200/40 dark:shadow-black/40 h-full min-h-96">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Pegá tu texto aquí..."
                className="w-full h-full resize-none rounded-xl px-4 py-3 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 outline-none transition-all font-mono text-sm"
              />
            </div>
          </div>

          <div className="space-y-4">
            <StatCard label="Caracteres" value={stats.chars} />
            <StatCard label="Sin espacios" value={stats.charsNoSpace} />
            <StatCard label="Palabras" value={stats.words} />
            <StatCard label="Líneas" value={stats.lines} />
            <StatCard label="Párrafos" value={stats.paragraphs} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Manda el texto tal cual: sirve de portapapeles entre la compu y el celu */}
          <TelegramButton
            label="Mandar el texto a Telegram"
            disabled={text.trim() === ""}
            getText={() => text}
          />
          <button
            onClick={() => setText("")}
            className="w-full py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold transition-colors"
          >
            Limpiar
          </button>
        </div>
      </main>
    </>
  );
}

