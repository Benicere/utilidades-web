# Reglas propias de Utilidades

> **Para:** IA y quien mantiene · **Clase:** REGLA · **Revisado:** 04/12/2026
> **Responde:** ¿Qué reglas de este proyecto (además de las de `standards`) no se rompen al tocar o agregar una herramienta?

Las reglas universales están en [engineering-principles](https://github.com/Benicere/engineering-principles) (principios + arquetipo 30). Acá va solo lo
propio de este proyecto. El **porqué** de las decisiones grandes está en [`CLAUDE.md`](../CLAUDE.md).
Los pasos para sumar una herramienta están en el README, §"How to add a tool"; este archivo
tiene la plantilla, los colores tomados y el checklist.

## Índice

1. [Principios](#1-principios)
2. [Estructura de carpetas](#2-estructura-de-carpetas)
3. [Plantilla de una herramienta nueva](#3-plantilla-de-una-herramienta-nueva)
4. [Persistencia en localStorage](#4-persistencia-en-localstorage)
5. [Reglas del lint de Next 16](#5-reglas-del-lint-de-next-16)
6. [Estilos y diseño](#6-estilos-y-diseño)
7. [Prueba manual](#7-prueba-manual)
8. [Checklist final](#8-checklist-final)

---

## 1. Principios

### 1.1 Nombres = intención
- Los archivos dicen qué hacen: `porcentaje/page.tsx` es una herramienta de porcentajes.
- Las funciones describen entrada → salida: `convertTemperature(value, from, to)`.
- Variables completas: `exchangeRates`, `selectedCategory`; no `rates`, `cat`, `x`.
- Las rutas reflejan lo que se ve: `/regla-de-3`, `/split-cuenta`.

### 1.2 Una herramienta = una responsabilidad
- Cada herramienta es un componente independiente en `app/<nombre>/page.tsx`.
- No comparte lógica con otras: si cambiás `porcentaje/page.tsx` y se rompe `regla-de-3/page.tsx`,
  se violó esta regla.
- Lo compartido va en `app/components/` solo cuando lo usan 2+ herramientas **y** tiene lógica real.

### 1.3 Cálculo puro separado de los efectos
- **Puro:** cálculos, transformaciones, formato (en `useMemo` o en funciones de módulo).
- **Efectos:** red, localStorage, DOM (en `useEffect` o en un store con `useSyncExternalStore`).

```tsx
// ✅ Puro
const result = useMemo(() => {
  const num = parseFloat(value);
  if (isNaN(num)) return null;
  return (num * rate) / 100;
}, [value, rate]);

// ❌ Red dentro de useMemo
const result = useMemo(() => {
  const data = fetch("/api/rates"); // MAL
  return data.result;
}, []);
```

### 1.4 Capas dentro de cada herramienta
```
Capa 4 (principal) ..... page.tsx — orquesta todo
Capa 3 (orquesta) ...... estado + handlers
Capa 2 (datos) ......... useEffect / store: fetch, localStorage, rAF
Capa 1 (puro) .......... useMemo + funciones helper
```
Flujo: el usuario escribe → la capa 4 actualiza el estado → la capa 1 calcula → se vuelve a pintar.

### 1.5 Notas para quien lee
- Cada `page.tsx` arranca con un comentario de 1–2 líneas que explica la herramienta.
- Funciones no obvias: `// Entra: X, sale: Y, por qué: Z`.
- Nada de docstrings largos.

### 1.6 Estructuras claras
- Tipos explícitos: `type Mode = "diferencia" | "sumar"`, no `mode: string`.
- Objetos con nombre, no tuplas anónimas: `{ perPerson: "10", tip: "2" }`, no `["10", "2"]`.
- Estado con nombre: `[total, setTotal]`, no `[state, setState]`.

### 1.7 Commits
Formato: `[TIPO] descripción breve`. Tipos: `[FEAT]`, `[FIX]`, `[REFACTOR]`, `[DOCS]`, `[STYLE]`.

```
[FEAT] agregar conversor de monedas con API exchangerate
[FIX] calculadora de fechas - contar días vividos correctamente
```

Los archivos se agregan por nombre (`git add app/<nombre>/page.tsx app/page.tsx`), nunca `git add .`.

### 1.8 Nunca directo sin probar
Antes de pushear a `main` (no hay staging; cada push es un deploy en Vercel): tipos, lint y build en
verde (comandos en el README). Nunca `git push --force`. Nunca `.env` en el repo.

---

## 2. Estructura de carpetas

```
app/
├── components/         # lo único compartido: tema, StatCard, useStoredState, Telegram
├── <herramienta>/
│   └── page.tsx        # la herramienta entera
├── page.tsx            # home: grilla + buscador
├── layout.tsx          # layout global + script anti-flash del tema
└── globals.css
docs/                   # RULES.md (este archivo), architecture.html
```

- **Una herramienta = un `page.tsx`.** No crear subcarpetas ni archivos extra dentro de
  `app/<herramienta>/` salvo que sea imprescindible.
- Excepción para probar Web Crypto por separado en `generador-contrasenas/password.ts`.
- Otra excepción es `generador-nombres/dominio.ts` (la consulta RDAP de dominios con cola y caché;
  separada porque es la única parte con red y se lee mejor aparte).

---

## 3. Plantilla de una herramienta nueva

```tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";

// [Descripción de 1-2 líneas de qué hace esta herramienta]

export default function MiHerramienta() {
  const [input, setInput] = useState("");

  const calculated = useMemo(() => {
    if (input === "") return null;
    const value = parseFloat(input);
    if (isNaN(value)) return null;
    return (value * 2).toString();
  }, [input]);

  return (
    <>
      <div className="fixed inset-0 bg-grid pointer-events-none opacity-50" />
      <div className="fixed inset-0 bg-gradient-to-b from-transparent via-transparent to-gray-50 dark:to-gray-950 pointer-events-none" />

      <main className="relative flex-1 px-6 py-10 max-w-2xl mx-auto w-full">
        <header className="flex items-center justify-between mb-10">
          <Link href="/" className="inline-flex items-center gap-2 text-sm ...">{/* volver */}</Link>
          <ThemeToggle />
        </header>

        <div className="mb-8 animate-fade-in">
          <h1 className="text-4xl font-bold ...">Mi Herramienta</h1>
          <p className="text-gray-600 dark:text-gray-400">Descripción corta.</p>
        </div>

        <div className="bg-white dark:bg-gray-900/70 rounded-3xl p-6 sm:p-8">
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} />
          {calculated !== null && (
            <div className="p-6 rounded-2xl bg-gradient-to-br ... text-center">
              <p className="text-5xl font-bold ...">{calculated}</p>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
```

### 3.1 Entrada en la grilla (`tools` en `app/page.tsx`)

```tsx
{
  href: "/mi-herramienta",
  title: "Mi Herramienta",
  description: "Descripción muy breve.",
  keywords: "sinonimos que alguien tipearia sin acentos",
  icon: (<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{/* feathericons */}</svg>),
  gradient: "from-[color1]-500 via-[color2]-500 to-[color3]-600",
  accent: "bg-[color1]-500/10 text-[color1]-600 dark:text-[color1]-400",
},
```

`keywords`: los sinónimos que alguien escribiría sin saber cómo se llama la herramienta, **sin
acentos** (el buscador normaliza con NFD antes de comparar).

### 3.2 Colores ya tomados

El `accent` es lo que más se nota (es el color del ícono). Elegí uno que **no** esté en la tabla:
que dos gradientes se parezcan importa poco; que dos íconos tengan el mismo color, mucho.

| Herramienta | accent | gradient |
|---|---|---|
| Regla de 3 | blue | `from-blue-500 via-indigo-500 to-purple-600` |
| Porcentaje | emerald | `from-emerald-500 via-teal-500 to-cyan-600` |
| Conversor Unidades | orange | `from-orange-500 via-amber-500 to-yellow-600` |
| Conversor Monedas | amber | `from-amber-500 via-orange-500 to-red-600` |
| Contador Palabras | pink | `from-pink-500 via-rose-500 to-red-600` |
| Generador de Contraseñas | purple | `from-purple-500 via-violet-500 to-indigo-600` |
| Fechas | cyan | `from-cyan-500 via-blue-500 to-indigo-600` |
| Split | lime | `from-lime-500 via-green-500 to-emerald-600` |
| Cronómetro | fuchsia | `from-fuchsia-500 via-pink-500 to-rose-600` |
| Descontador | sky | `from-sky-500 via-cyan-500 to-teal-600` |
| Equivalentizador | violet | `from-violet-500 via-fuchsia-500 to-purple-600` |
| Temporizador | orange-600 | `from-orange-500 via-red-500 to-rose-600` |
| Precio por Unidad | teal | `from-teal-500 via-emerald-500 to-green-600` |
| Cuotas | indigo | `from-indigo-500 via-blue-600 to-sky-600` |
| Sorteo | red | `from-red-500 via-orange-500 to-amber-600` |
| Zona Horaria | rose | `from-rose-500 via-fuchsia-500 to-indigo-600` |
| Generador de Nombres | yellow | `from-yellow-500 via-amber-500 to-orange-600` |

Al sumar una herramienta, sumá su fila acá en el mismo commit.

---

## 4. Persistencia en localStorage

Si la herramienta tiene que recordar algo, usá el hook compartido:

```tsx
import { useStoredState } from "../components/useStoredState";

const FALLBACK: string[] = [];                       // constante de MÓDULO
function revive(raw: unknown): string[] {            // función de MÓDULO
  return Array.isArray(raw) ? raw.filter((x) => typeof x === "string") : FALLBACK;
}

export default function MiHerramienta() {
  const [items, setItems] = useStoredState("mi-clave", FALLBACK, revive);
}
```

`fallback` y `revive` van **fuera** del componente: si cambian de identidad en cada render, el hook
se resuscribe de más. `revive` es la validación del dato guardado: lo que no tiene la forma esperada
cae al fallback.

**Por qué `useSyncExternalStore` y no `useEffect`:** el lint del React Compiler (Next 16) rechaza
`setState` sincrónico en un efecto (`react-hooks/set-state-in-effect`) y además genera un render de
más. `useSyncExternalStore` lee con `getSnapshot`, devuelve el fallback en el servidor con
`getServerSnapshot` (sin mismatch de hidratación) y sincroniza entre pestañas con el evento `storage`.

Si hacen falta validaciones o migraciones propias (como Descontador, que migra el formato viejo de un
solo contador), el store se escribe a mano en el archivo de la herramienta con el mismo patrón.

---

## 5. Reglas del lint de Next 16

El React Compiler es estricto. Los cuatro errores típicos:

### 5.1 `setState` sincrónico dentro de un efecto
```tsx
// ❌
useEffect(() => { setTheme(localStorage.getItem("theme")); }, []);

// ✅ leer con useSyncExternalStore, o setState dentro de un callback
useEffect(() => {
  const timer = setTimeout(() => setConfirm(false), 4000);
  return () => clearTimeout(timer);
}, [confirm]);
```
Un `setState` dentro de un `setTimeout` o de un listener sí está permitido; lo prohibido es la llamada
sincrónica en el cuerpo del efecto.

### 5.2 `setState` dentro de `useMemo`
Derivá el valor en render. Para "regenerar" algo bajo demanda, usá una semilla:
```tsx
const [seed, setSeed] = useState(0);
const password = useMemo(() => generate(length, options), [length, options, seed]);
const regenerar = () => setSeed((s) => s + 1);
```

### 5.3 Función que se referencia a sí misma antes de declararse
```tsx
// ❌
const tick = useCallback(() => { requestAnimationFrame(tick); }, []);

// ✅ función nombrada dentro del efecto
useEffect(() => {
  function tick() { rafRef.current = requestAnimationFrame(tick); }
  rafRef.current = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(rafRef.current);
}, [running]);
```

### 5.4 Memoización manual que no se puede preservar
Si `useMemo` envuelve un bloque largo con `return` tempranos, el compilador no lo puede optimizar.
Sacá el cálculo a una función pura de módulo y llamala directo en render.

### 5.5 Constantes derivadas
Si un valor se calcula desde una constante de módulo, subilo a módulo también
(`const currencyCodes = CURRENCIES.map((c) => c.code);`). Adentro del componente dispara
`react-hooks/exhaustive-deps` en cada efecto que lo use.

---

## 6. Estilos y diseño

- **Tema:** claro (`bg-white`, `text-gray-900`) y oscuro (`dark:bg-gray-950`, `dark:text-gray-100`);
  el prefijo `dark:` depende de la clase `html.dark`.
- **Espaciado:** cards principales `p-6 sm:p-8`; gaps `gap-4` o `gap-6`; márgenes entre secciones
  `mb-6`, `mb-8`.
- **Animaciones:** `animate-fade-in` (en `globals.css`), `group-hover:` con transiciones suaves,
  foco `focus:border-<color>-500 focus:ring-2 focus:ring-<color>-500/20`.
- **Base:** inputs `rounded-xl text-lg font-semibold`; botones `rounded-xl bg-gradient-to-br ...`;
  resultados `p-6 rounded-2xl bg-gradient-to-br ... text-center`.
- **Íconos:** SVG inline de feathericons (24×24, stroke 2). Sin librerías de UI (ver `CLAUDE.md`).
- Tailwind solo con clases, sin `@apply`.

---

## 7. Prueba manual

Corré `npm test` para el generador de contraseñas y completá los controles manuales.

1. Tema claro y tema oscuro: colores y contraste.
2. Celular (DevTools a 375 px) y compu.
3. Valores válidos, inválidos, negativos, vacíos; tecla Enter y borrado.
4. Si usa red: DevTools → Network, y qué muestra cuando la red falla.

---

## 8. Checklist final

Una herramienta está lista si todas dan SÍ:

- [ ] ¿El nombre de la carpeta y la ruta dicen qué hace?
- [ ] ¿Cada variable tiene un nombre que explica su propósito?
- [ ] ¿El cálculo es puro (`useMemo` o función de módulo), sin efectos?
- [ ] ¿La red y el storage están en efectos o en un store?
- [ ] ¿Tipos, lint y build en verde?
- [ ] ¿Probada en celular y en los dos temas?
- [ ] ¿Commit con `[TIPO]` y archivos agregados por nombre?
- [ ] ¿No rompió otras herramientas (build completo)?
- [ ] ¿Su color está en la tabla de §3.2 y sus `keywords` cargadas?
- [ ] ¿Otro dev la entiende leyéndola una sola vez?
