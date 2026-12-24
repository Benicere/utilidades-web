# Utilidades · 17 browser tools

[Open the toolbox](https://utilidades-theta.vercel.app) · [Español](README.es.md) · [![CI](https://github.com/Benicere/utilidades-web/actions/workflows/ci.yml/badge.svg)](https://github.com/Benicere/utilidades-web/actions/workflows/ci.yml)

Which pack is cheaper per kilo? How much does everyone owe after dinner?
Press **/** on the home page and type **precio** or **cuenta** to jump to a calculator.
The interface is in Spanish. Next.js prerenders each tool as a static page.

[![Search and the first six tools in the catalog](docs/tools.png)](https://utilidades-theta.vercel.app)

## Tools

The home page lists them all, with a search box (shortcut `/`) that matches name, description and
keywords, ignoring accents. Source of truth: the `tools` array in [`app/page.tsx`](app/page.tsx).

| Group | Tools |
|---|---|
| Math | Rule of three · Percentage · Price per unit · Installments vs cash · Bill splitter |
| Conversion | Unit converter · Currency converter (live rates) |
| Time | Stopwatch · Timer with alarm · Date calculator · Schedule shifter · Time zones |
| Misc | Countdown counter · Word counter · Password generator · Random draw · Name generator (with domain availability) |

Most tools can also send their result to a Telegram chat (see [How it works](#how-it-works)).

## Quick start

Requires Node.js 22.18+.

```bash
npm ci
npm run dev        # http://localhost:3000
```

## Checks

The [password generator](app/generador-contrasenas/password.ts) calls Web Crypto on demand,
discards bytes that would bias character selection and reports a failure if randomness is unavailable.
Tests cover those cases, alphabet choices and length bounds. The remaining UI has a
[manual checklist](docs/RULES.md).

```bash
npm test
npx tsc --noEmit   # types
npm run lint       # zero errors, zero warnings
npm run build      # every route must stay static (○)
```

## How it works

- **One tool = one `page.tsx`.** Tools share nothing except `app/components/` (theme, stat card,
  storage hook, Telegram button). Touching one tool cannot break another.
- **Persistence** uses `localStorage` read through `useSyncExternalStore`: no hydration mismatch,
  syncs across tabs, and passes the React Compiler lint in Next 16.
- **Network:** only the currency converter (exchangerate-api.com), the name generator (RDAP domain
  lookups) and the optional Telegram button (`api.telegram.org`, called from the browser).
- **Telegram:** the bot token and chat id are entered by the user and stay in their browser's
  `localStorage`. They are never in the code or in an environment variable, because the bundle is public.
- **Theme:** light/dark toggle in the header, remembered in `localStorage`; an inline script applies
  it before first paint.

Visual map of routes, components and data flow: [docs/architecture.html](docs/architecture.html)
(Spanish; open it in a browser). Design decisions and their reasons: [CLAUDE.md](CLAUDE.md) (Spanish).

## How to add a tool

1. Create `app/<tool-name>/page.tsx` from the template in [docs/RULES.md](docs/RULES.md) §3.
2. Add an entry to the `tools` array in `app/page.tsx`, with `keywords` (synonyms, no accents) and an
   accent color not already taken (table in [docs/RULES.md](docs/RULES.md) §3.2; add your row).
3. Try it with `npm run dev` in light and dark mode, on a phone-sized viewport.
4. Run the checks above, then commit the files by name: `git commit -m "[FEAT] agregar <name>"`.

## Project structure

| Path | What lives there |
|---|---|
| `app/<tool>/page.tsx` | One tool, end to end |
| `app/components/` | The only shared code: theme, `StatCard`, `useStoredState`, Telegram |
| `app/page.tsx` | Home: tool grid + search |
| `app/layout.tsx` | Global layout and the anti-flash theme script |
| `docs/` | Project rules and the architecture map |

## Stack

Next.js 16 (App Router, Turbopack, version pinned without `^`) · React 19 · Tailwind CSS 4 ·
TypeScript. No UI dependencies: icons are inline SVG and the timer alarm is synthesized with WebAudio.

## Documentation

| Doc | Answers |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Why the project is built this way (decisions and their reasons) |
| [docs/RULES.md](docs/RULES.md) | Project rules, tool template, taken colors, checklist |
| [docs/architecture.html](docs/architecture.html) | Visual map of routes, components and data flow |

## License

[MIT](LICENSE)
