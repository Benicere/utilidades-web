"use client";

// Home: Grid de todas las herramientas disponibles, con buscador
// Cada herramienta es una tarjeta con ícono, gradiente, descripción y palabras clave

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "./components/ThemeToggle";
import { TelegramConnect } from "./components/TelegramButton";

const tools = [
  {
    href: "/regla-de-3",
    title: "Regla de 3",
    description: "Despejá el 4to valor.",
    keywords: "proporcion proporcional despejar x incognita",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M8 12h8M12 8v8" />
      </svg>
    ),
    gradient: "from-blue-500 via-indigo-500 to-purple-600",
    accent: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    href: "/porcentaje",
    title: "Porcentaje",
    description: "Calcula %, descuentos y aumentos.",
    keywords: "descuento aumento iva rebaja off",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="7" cy="6" r="1.5" />
        <circle cx="17" cy="18" r="1.5" />
        <path d="M16 8l-8 8" />
      </svg>
    ),
    gradient: "from-emerald-500 via-teal-500 to-cyan-600",
    accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    href: "/conversor-unidades",
    title: "Conversor de Unidades",
    description: "Longitud, peso, temperatura, volumen.",
    keywords: "metros kilos litros celsius fahrenheit millas pulgadas",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 12h18M9 3v18M15 3v18" />
      </svg>
    ),
    gradient: "from-orange-500 via-amber-500 to-yellow-600",
    accent: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
  },
  {
    href: "/conversor-monedas",
    title: "Conversor de Monedas",
    description: "Tipos de cambio en tiempo real.",
    keywords: "dolar euro real peso cambio divisas plata",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8" />
        <path d="M8 12h8M12 8v8" />
      </svg>
    ),
    gradient: "from-amber-500 via-orange-500 to-red-600",
    accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    href: "/contador-palabras",
    title: "Contador de Palabras",
    description: "Caracteres, palabras, líneas.",
    keywords: "texto caracteres lineas parrafos escribir",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    ),
    gradient: "from-pink-500 via-rose-500 to-red-600",
    accent: "bg-pink-500/10 text-pink-600 dark:text-pink-400",
  },
  {
    href: "/generador-contrasenas",
    title: "Generador de Contraseñas",
    description: "Seguras y personalizables.",
    keywords: "password clave seguridad random aleatorio",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
    gradient: "from-purple-500 via-violet-500 to-indigo-600",
    accent: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  },
  {
    href: "/calculadora-fechas",
    title: "Calculadora de Fechas",
    description: "Días entre fechas, sumas y restas.",
    keywords: "dias edad cumpleanos vencimiento calendario",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    ),
    gradient: "from-cyan-500 via-blue-500 to-indigo-600",
    accent: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  },
  {
    href: "/split-cuenta",
    title: "Split de Cuenta",
    description: "Divide gastos entre amigos.",
    keywords: "dividir cuenta propina restaurante amigos gastos pendientes deudas descuento sumar montos",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M6 9a3 3 0 1 0 6 0 3 3 0 0 0-6 0M18 9a3 3 0 1 0 6 0 3 3 0 0 0-6 0" />
      </svg>
    ),
    gradient: "from-lime-500 via-green-500 to-emerald-600",
    accent: "bg-lime-500/10 text-lime-600 dark:text-lime-400",
  },
  {
    href: "/cronometro",
    title: "Cronómetro",
    description: "Tiempo, pausa, vueltas.",
    keywords: "tiempo vueltas laps medir correr",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2 2M9 2h6M12 5V2" />
      </svg>
    ),
    gradient: "from-fuchsia-500 via-pink-500 to-rose-600",
    accent: "bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400",
  },
  {
    href: "/descontador",
    title: "Descontador",
    description: "Sumás y el total baja. Se guarda solo.",
    keywords: "contador stock cupos entradas restar inventario",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M23 18l-9.5-9.5-5 5L1 6" />
        <path d="M17 18h6v-6" />
      </svg>
    ),
    gradient: "from-sky-500 via-cyan-500 to-teal-600",
    accent: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  {
    href: "/equivalentizador-horarios",
    title: "Equivalentizador de Horarios",
    description: "Anclá una hora y mirá tu día corrido.",
    keywords: "horarios equivalencia turno noche desfasaje reloj",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="12" r="7" />
        <path d="M9 8.5V12l2.5 1.5" />
        <path d="M18 9l3 3-3 3" />
      </svg>
    ),
    gradient: "from-violet-500 via-fuchsia-500 to-purple-600",
    accent: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  {
    href: "/temporizador",
    title: "Temporizador",
    description: "Cuenta regresiva con alarma.",
    keywords: "cuenta regresiva alarma pomodoro cocina timer minutos aviso",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 13V9M9 2h6" />
      </svg>
    ),
    gradient: "from-orange-500 via-red-500 to-rose-600",
    accent: "bg-orange-600/10 text-orange-700 dark:text-orange-300",
  },
  {
    href: "/precio-por-unidad",
    title: "Precio por Unidad",
    description: "Cuál presentación rinde más.",
    keywords: "supermercado gondola litro kilo comparar conviene barato",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18M3 12h18M3 18h10" />
        <circle cx="18" cy="18" r="3" />
      </svg>
    ),
    gradient: "from-teal-500 via-emerald-500 to-green-600",
    accent: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
  },
  {
    href: "/cuotas",
    title: "Cuotas vs Contado",
    description: "Qué interés te cobran de verdad.",
    keywords: "credito financiacion interes tarjeta pagos plazo",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20M6 15h4" />
      </svg>
    ),
    gradient: "from-indigo-500 via-blue-600 to-sky-600",
    accent: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  },
  {
    href: "/sorteo",
    title: "Sorteo",
    description: "Elegí al azar, mezclá o armá equipos.",
    keywords: "random azar rifa equipos grupos desempate dado numero",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" />
        <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" />
        <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      </svg>
    ),
    gradient: "from-red-500 via-orange-500 to-amber-600",
    accent: "bg-red-500/10 text-red-600 dark:text-red-400",
  },
  {
    href: "/zona-horaria",
    title: "Zona Horaria",
    description: "Qué hora es en la otra punta del mundo.",
    keywords: "husos paises ciudades reunion viaje gmt utc madrid",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18" />
      </svg>
    ),
    gradient: "from-rose-500 via-fuchsia-500 to-indigo-600",
    accent: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  {
    href: "/generador-nombres",
    title: "Generador de Nombres",
    description: "Personas, personajes, empresas, conceptos y más.",
    keywords: "random aleatorio azar nombre apellido apodo usuario username nick personaje fantasia rol empresa marca startup emprendimiento concepto significado palabra ingles english latin romano internacional neutro",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
        <path d="M7 7h.01" />
      </svg>
    ),
    gradient: "from-yellow-500 via-amber-500 to-orange-600",
    accent: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
  },
];

// Saca acentos y mayúsculas para que "cronometro" encuentre "Cronómetro"
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, ""); // saca los acentos ya separados por NFD
}

export default function Home() {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  // Atajo "/" para saltar al buscador
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const escribiendo =
        target !== null && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
      if (escribiendo || event.key !== "/") return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Lógica pura: filtra por título, descripción y palabras clave
  const filtered = useMemo(() => {
    const needle = normalize(query.trim());
    if (needle === "") return tools;
    return tools.filter((tool) =>
      normalize(`${tool.title} ${tool.description} ${tool.keywords}`).includes(needle),
    );
  }, [query]);

  const buscando = query.trim() !== "";

  return (
    <>
      <div className="fixed inset-0 bg-grid pointer-events-none opacity-50" />
      <div className="fixed inset-0 bg-gradient-to-b from-transparent via-transparent to-gray-50 dark:to-gray-950 pointer-events-none" />

      <main className="relative flex-1 px-6 py-12 max-w-6xl mx-auto w-full">
        <header className="flex items-center justify-between mb-16">
          <h1 className="text-xl font-bold tracking-tight">Utilidades</h1>
          <div className="flex items-center gap-2">
            <TelegramConnect />
            <ThemeToggle />
          </div>
        </header>

        <section className="mb-10 max-w-2xl animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-medium mb-4">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            {buscando
              ? `${filtered.length} de ${tools.length} herramientas`
              : `${tools.length} herramientas disponibles`}
          </div>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4 bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Tu caja de herramientas
          </h2>
          <p className="text-gray-600 dark:text-gray-400 text-lg leading-relaxed">
            Una colección creciente de utilidades simples para resolver cosas del día a día sin vueltas.
          </p>
        </section>

        {/* Buscador */}
        <section className="mb-10 max-w-2xl">
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.3-4.3" />
              </svg>
            </span>
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setQuery("")}
              placeholder="Buscar herramienta..."
              className="w-full pl-12 pr-24 py-4 rounded-2xl text-base font-medium bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
            {buscando ? (
              <button
                onClick={() => setQuery("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            ) : (
              <kbd className="absolute right-4 top-1/2 -translate-y-1/2 hidden sm:block px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-400 text-xs font-sans font-semibold">
                /
              </kbd>
            )}
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((tool, i) => (
            <Link
              key={tool.href}
              href={tool.href}
              style={{ animationDelay: `${Math.min(i, 8) * 80}ms` }}
              className="group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 p-6 transition-all duration-300 hover:border-gray-300 dark:hover:border-gray-700 hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-1 animate-fade-in"
            >
              <div className={`absolute -top-16 -right-16 h-32 w-32 rounded-full bg-gradient-to-br ${tool.gradient} opacity-0 group-hover:opacity-20 blur-2xl transition-opacity duration-500`} />

              <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl ${tool.accent} mb-5 transition-transform group-hover:scale-110 group-hover:rotate-3`}>
                {tool.icon}
              </div>

              <h3 className="text-lg font-semibold mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {tool.title}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                {tool.description}
              </p>

              <div className="mt-4 flex items-center gap-1 text-sm font-medium text-blue-600 dark:text-blue-400 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all">
                Abrir
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </div>
            </Link>
          ))}

          {!buscando && (
            <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-800 p-6 flex flex-col items-center justify-center text-center min-h-[180px]">
              <div className="h-10 w-10 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-3 text-gray-400">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-500">Más herramientas pronto</p>
            </div>
          )}
        </section>

        {buscando && filtered.length === 0 && (
          <div className="py-16 text-center animate-fade-in">
            <p className="text-gray-600 dark:text-gray-400 mb-2">
              No hay ninguna herramienta que coincida con{" "}
              <strong className="text-gray-900 dark:text-gray-100">
                &quot;{query.trim()}&quot;
              </strong>
              .
            </p>
            <button
              onClick={() => setQuery("")}
              className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Ver todas
            </button>
          </div>
        )}

        <footer className="mt-20 pt-8 border-t border-gray-200 dark:border-gray-800 text-center text-xs text-gray-500 dark:text-gray-500">
          Hecho con Next.js · Tailwind
        </footer>
      </main>
    </>
  );
}
