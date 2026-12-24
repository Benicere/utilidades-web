"use client";

// Generador de Contraseñas: crea contraseñas personalizables y seguras
// Opciones: minúsculas, mayúsculas, números, símbolos; longitud 8-64 caracteres

import { useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { generatePassword } from "./password";

export default function GeneradorContrasenas() {
  const [length, setLength] = useState(16);
  const [options, setOptions] = useState({
    lowercase: true,
    uppercase: true,
    numbers: true,
    symbols: true,
  });
  const [password, setPassword] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  function generate(size = length, groups = options) {
    setCopied(false);
    setError("");
    try {
      setPassword(generatePassword(size, groups));
    } catch {
      setPassword("");
      setError("No se pudo generar una contraseña segura en este navegador.");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Seleccioná la contraseña y copiala manualmente.");
    }
  }

  const toggle = (key: keyof typeof options) => {
    const newOptions = { ...options, [key]: !options[key] };
    const hasAtLeastOne = Object.values(newOptions).some((v) => v);
    if (hasAtLeastOne) {
      setOptions(newOptions);
      if (password) generate(length, newOptions);
    }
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
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-lg shadow-purple-500/30 mb-4">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Generador de Contraseñas
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base">
            Seguras y personalizables.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Longitud: {length}
            </label>
            <input
              type="range"
              min="8"
              max="64"
              value={length}
              onChange={(e) => {
                const size = e.target.valueAsNumber;
                setLength(size);
                if (password) generate(size);
              }}
              className="w-full h-2 rounded-lg bg-gray-200 dark:bg-gray-700 appearance-none cursor-pointer accent-purple-600"
            />
          </div>

          <div className="mb-6 space-y-2">
            {Object.entries(options).map(([key, value]) => (
              <label key={key} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={value}
                  onChange={() => toggle(key as keyof typeof options)}
                  className="w-4 h-4 rounded accent-purple-600"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {key === "lowercase" && "Minúsculas (a-z)"}
                  {key === "uppercase" && "Mayúsculas (A-Z)"}
                  {key === "numbers" && "Números (0-9)"}
                  {key === "symbols" && "Símbolos (!@#$...)"}
                </span>
              </label>
            ))}
          </div>

          {error && <p role="alert">{error}</p>}
          {password && (
            <div className="mb-6 p-6 rounded-2xl bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-500/10 dark:to-indigo-500/10 border border-purple-200 dark:border-purple-500/30 text-center">
              <p className="text-xs font-medium text-purple-700 dark:text-purple-300 mb-3">
                Tu contraseña
              </p>
              <p className="font-mono text-2xl font-bold text-gray-900 dark:text-gray-100 break-all mb-4">
                {password}
              </p>
              <button
                onClick={copy}
                className={`w-full py-2 rounded-lg font-semibold text-sm transition-all ${
                  copied
                    ? "bg-emerald-600 text-white"
                    : "bg-purple-600 hover:bg-purple-500 text-white"
                }`}
              >
                {copied ? "¡Copiado!" : "Copiar"}
              </button>
            </div>
          )}

          <button
            onClick={() => generate()}
            className="w-full py-3.5 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold transition-all shadow-lg shadow-purple-500/30 hover:shadow-purple-500/40 hover:-translate-y-0.5 active:translate-y-0"
          >
            Generar
          </button>
        </div>

        <div className="mt-6 text-xs text-gray-500 dark:text-gray-500 text-center">
          Tocá Generar para crear tu contraseña en este dispositivo. Al cambiar las opciones se genera otra.
        </div>
      </main>
    </>
  );
}
