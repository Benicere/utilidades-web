@AGENTS.md

# Utilidades — guía para Claude

> **Para:** IA y mantenedor · **Clase:** VIVO · **Revisado:** 04/12/2026
> Este archivo **apunta, no copia**. Las reglas universales están en [engineering-principles](https://github.com/Benicere/engineering-principles)
> (principios + `30_web_landing.md`); acá va solo lo propio.

## Qué es

Colección de herramientas chicas del día a día, una por página, 100% estática en Vercel.
Va al portfolio público. Ver [README.md](README.md).

**Arquetipo:** 30 (web estática sin DB), en su versión liviana. No es la web de un cliente: es
una herramienta propia que se muestra.

## Leer antes de tocar

| Doc | Cuándo leerlo |
|---|---|
| [docs/RULES.md](docs/RULES.md) | antes de tocar o agregar una herramienta (plantilla, colores, lint de Next 16, checklist) |
| [docs/architecture.html](docs/architecture.html) | para ver rutas, componentes y flujo de datos de un vistazo |
| Este archivo, §Decisiones | antes de "arreglar" algo que parece raro |

## Stack y comandos

Next.js 16 (fijado sin `^`) + React 19 + Tailwind 4 + TypeScript. Comandos: `npx tsc --noEmit`,
`npm run lint`, `npm run build` (detalle en el README). Cada push a `main` es un deploy en Vercel.

## Excepciones a las reglas (declaradas)

| Regla | Qué no se cumple | Motivo |
|---|---|---|
| 9 · tests | No hay suite automática ni CI; hay checklist manual (RULES §7–8) | Herramientas chicas de cálculo en el navegador; el costo de montar tests no se pagó todavía. Pendiente: tests de las funciones puras más usadas (split, cuotas, precio por unidad) |
| 7 · validar con esquema | Los bordes (exchangerate-api, RDAP, Telegram, localStorage) se validan a mano (`revive`, chequeos de `status`), sin Zod | Sin dependencias (ver §Decisiones). Pendiente: `conversor-monedas` usa `data.rates` sin chequear la forma |
| 8 · sin `catch` vacíos | `catch {}` del script anti-flash de `layout.tsx`, `ThemeProvider` al guardar, `audio.close().catch(() => {})` del temporizador | Fallos de storage o audio sin nada útil que hacer: la app sigue en memoria. **No justificado**: `sendTelegram(...).catch(() => {})` del temporizador traga el error del aviso automático; queda como pendiente |
| 1.2 de RULES · un archivo por herramienta | `generador-nombres/dominio.ts` | La consulta RDAP (cola + caché) es la única parte con red; aparte se lee mejor |
| arquetipo 30 · Prettier | No hay Prettier | Formato a mano; el lint de Next alcanza por ahora |

No guarda datos personales de terceros: todo queda en el `localStorage` de cada navegador.

## Decisiones (el porqué)

Por qué el proyecto es como es. Si algo acá te parece mal, cambialo, pero leé primero el
motivo: varias se tomaron después de que la alternativa fallara.

### Una herramienta = un `page.tsx`
Cada utilidad es autónoma; no comparten lógica. El costo es duplicación (varios archivos parsean
números con coma decimal de forma parecida). El beneficio es que tocar una herramienta no puede
romper otra y cualquiera se lee de punta a punta sin saltar entre archivos. Con herramientas
chicas, ese trade-off conviene. Lo compartido va a `app/components/` solo cuando lo usan 2+
herramientas **y** tiene lógica real.

### Sin dependencias de UI
No hay librería de íconos, charts ni componentes. Los SVG son inline (feathericons, 24×24,
stroke 2) y la alarma del temporizador se genera con WebAudio. Motivo: el proyecto es estático y se
despliega solo; cada dependencia es superficie de ataque y algo que actualizar. En agosto 2026 un
`npm audit` sacó 7 vulnerabilidades, todas de dependencias transitivas de Next. Por eso tampoco hay
generador de QR: no se puede hacer bien sin una dependencia o sin una API externa.

### localStorage con `useSyncExternalStore`
El cómo está en RULES §4. El porqué: `useEffect` + `setState` está **prohibido por el lint** del
React Compiler de Next 16, renderiza de más y puede causar mismatch de hidratación.
`useSyncExternalStore` es lo que React provee para esto: el servidor renderiza el fallback, el
cliente lee el valor real al hidratar y se sincroniza entre pestañas gratis.

### Las acciones viven fuera del componente
En Descontador, funciones como `addMovimiento` son de módulo y leen el estado fresco con
`readState()`. Los atajos de teclado se suscriben una sola vez con `[]`; si las acciones fueran
closures del componente, capturarían estado viejo y el efecto se resuscribiría en cada render.

### Todo estático
Todas las rutas son `○ (Static)`. No hay Server Actions, middleware, `rewrites()`, Image
Optimization ni servidor custom. Conviene mantenerlo: los CVEs altos del release de seguridad de
julio 2026 requerían justamente esas features, y la app quedó sin exposición real.

### Telegram: el token vive en el navegador, nunca en el código
Las herramientas mandan resultados a Telegram con `TelegramButton` (`app/components/`). El navegador
le pega directo a `api.telegram.org`, que acepta CORS: no hace falta servidor. El token y el chat se
cargan en "Conectar Telegram" y quedan en `localStorage` (`telegram-config`). No van en el código ni
en `NEXT_PUBLIC_*`: la app es pública y cualquiera sacaría el token del bundle. La contra: hay que
conectarlo en cada navegador. El generador de contraseñas no tiene botón a propósito: los chats con
bots no tienen cifrado de punta a punta.

### Versión de Next fijada
`"next": "16.4.6"` sin `^`: en un upgrade de seguridad, `npm audit fix` resolvió a otra minor porque
el `^` lo permitía. Con versión exacta, subir es una decisión explícita.

### La documentación va en el repo (desde 04/12/2026)
En agosto 2026 se había decidido lo contrario: `*.md` y `*.html` ignorados y borrados del historial
con `git filter-branch`, así que en GitHub no había ni README. Se revirtió en la normalización de
proyectos: el repo va al portfolio y sin README no se entiende. Lo privado (si aparece) va en
`docs/private/`, que está en `.gitignore`.

## Cuando cambiás algo, actualizá

| Cambió | Actualizar |
|---|---|
| herramienta nueva o borrada | `tools` en `app/page.tsx`, tabla de colores (RULES §3.2), tabla del README y `docs/architecture.html` |
| componente compartido nuevo | README §Project structure y `docs/architecture.html` |
| una decisión de arriba | esta sección, con el motivo |
| README.md | README.es.md el mismo día (y la fecha de revisión) |

## Qué entra en este archivo y qué no

Entra: decisiones con su porqué, excepciones, punteros. **No entra**: cuántas herramientas o rutas
hay (se cuenta en `app/page.tsx` o en el build), bitácora (git log), datos personales.
