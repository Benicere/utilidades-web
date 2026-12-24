# Utilidades · 17 herramientas en el navegador

[Abrí las herramientas](https://utilidades-theta.vercel.app) · [English](README.md) · [![CI](https://github.com/Benicere/utilidades-web/actions/workflows/ci.yml/badge.svg)](https://github.com/Benicere/utilidades-web/actions/workflows/ci.yml)

¿Qué paquete conviene por kilo? ¿Cuánto le toca pagar a cada uno después de cenar?
Apretá **/** en el inicio y escribí **precio** o **cuenta** para ir a la calculadora.
Next.js genera una página estática para cada herramienta.

[![Buscador y primeras seis herramientas del catálogo](docs/tools.png)](https://utilidades-theta.vercel.app)

## Herramientas

El inicio las lista todas, con un buscador (atajo `/`) que busca en nombre, descripción y palabras
clave, ignorando acentos. La fuente de verdad es el array `tools` de [`app/page.tsx`](app/page.tsx).

| Grupo | Herramientas |
|---|---|
| Cálculo | Regla de 3 · Porcentaje · Precio por unidad · Cuotas vs contado · Split de cuenta |
| Conversión | Conversor de unidades · Conversor de monedas (cotización en vivo) |
| Tiempo | Cronómetro · Temporizador con alarma · Calculadora de fechas · Equivalentizador de horarios · Zona horaria |
| Varios | Descontador · Contador de palabras · Generador de contraseñas · Sorteo · Generador de nombres (con disponibilidad de dominios) |

La mayoría puede mandar su resultado a un chat de Telegram (ver [Cómo funciona](#cómo-funciona)).

## Inicio rápido

Requiere Node.js 22.18 o más.

```bash
npm ci
npm run dev        # http://localhost:3000
```

## Chequeos

El [generador de contraseñas](app/generador-contrasenas/password.ts) usa Web Crypto cuando
tocás Generar. Descarta los bytes que favorecerían algunos caracteres y avisa si falla la fuente
de aleatoriedad. Los tests cubren esos casos, los alfabetos y los límites de longitud.
El resto de la interfaz tiene un [checklist manual](docs/RULES.md).

```bash
npm test
npx tsc --noEmit   # tipos
npm run lint       # cero errores, cero avisos
npm run build      # todas las rutas tienen que seguir estáticas (○)
```

## Cómo funciona

- **Una herramienta = un `page.tsx`.** No comparten nada salvo `app/components/` (tema, tarjeta de
  número, hook de storage, botón de Telegram). Tocar una no puede romper otra.
- **Persistencia** en `localStorage`, leída con `useSyncExternalStore`: sin mismatch de hidratación,
  se sincroniza entre pestañas y pasa el lint del React Compiler de Next 16.
- **Red:** solo el conversor de monedas (exchangerate-api.com), el generador de nombres (consultas
  RDAP de dominios) y el botón opcional de Telegram (`api.telegram.org`, llamado desde el navegador).
- **Telegram:** el token del bot y el chat los carga quien usa la app y quedan en el `localStorage`
  de su navegador. Nunca van en el código ni en una variable de entorno, porque el bundle es público.
- **Tema:** selector claro/oscuro en el encabezado, recordado en `localStorage`; un script inline lo
  aplica antes del primer pintado.

Mapa visual de rutas, componentes y flujo de datos: [docs/architecture.html](docs/architecture.html)
(abrilo en el navegador). Decisiones de diseño y sus motivos: [CLAUDE.md](CLAUDE.md).

## Cómo agregar una herramienta

1. Creá `app/<nombre>/page.tsx` a partir de la plantilla de [docs/RULES.md](docs/RULES.md) §3.
2. Agregá la entrada al array `tools` de `app/page.tsx`, con `keywords` (sinónimos, sin acentos) y un
   color de acento libre (tabla en [docs/RULES.md](docs/RULES.md) §3.2; sumá tu fila).
3. Probala con `npm run dev` en tema claro y oscuro, y en tamaño de celular.
4. Corré los chequeos y commiteá los archivos por nombre: `git commit -m "[FEAT] agregar <nombre>"`.

## Estructura

| Ruta | Qué vive ahí |
|---|---|
| `app/<herramienta>/page.tsx` | Una herramienta, de punta a punta |
| `app/components/` | Lo único compartido: tema, `StatCard`, `useStoredState`, Telegram |
| `app/page.tsx` | Inicio: grilla + buscador |
| `app/layout.tsx` | Layout global y el script anti-flash del tema |
| `docs/` | Reglas del proyecto y el mapa de arquitectura |

## Stack

Next.js 16 (App Router, Turbopack, versión fijada sin `^`) · React 19 · Tailwind CSS 4 · TypeScript.
Sin dependencias de UI: los íconos son SVG inline y la alarma del temporizador se sintetiza con WebAudio.

## Documentación

| Doc | Responde |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Por qué el proyecto está armado así (decisiones y motivos) |
| [docs/RULES.md](docs/RULES.md) | Reglas propias, plantilla, colores tomados, checklist |
| [docs/architecture.html](docs/architecture.html) | Mapa visual de rutas, componentes y flujo de datos |

## Licencia

[MIT](LICENSE)
