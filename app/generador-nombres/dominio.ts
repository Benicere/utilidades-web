// Verificación de dominios contra RDAP, el reemplazo oficial de WHOIS. Cada terminación
// tiene su registro: responde 404 si nadie registró el dominio y 200 si está tomado.
// Sólo usamos los que mandan Access-Control-Allow-Origin: *, así se consultan directo
// desde el navegador: sin servidor propio, la app sigue siendo estática.

export type EstadoDominio = "verificando" | "libre" | "ocupado" | "error";

// Servidores sacados de https://data.iana.org/rdap/dns.json, probados con CORS el 12/10/2026.
// Afuera: .com.ar (NIC Argentina no respondió), .tech (da 404 hasta en dominios tomados)
// y .io/.co/.me/.es (no tienen RDAP).
const RDAP_POR_TERMINACION: Record<string, string> = {
  com: "https://rdap.verisign.com/com/v1/domain/",
  net: "https://rdap.verisign.com/net/v1/domain/",
  org: "https://rdap.publicinterestregistry.org/rdap/domain/",
  app: "https://pubapi.registry.google/rdap/domain/",
  dev: "https://pubapi.registry.google/rdap/domain/",
  ai: "https://rdap.identitydigital.services/rdap/domain/",
  studio: "https://rdap.identitydigital.services/rdap/domain/",
  xyz: "https://rdap.centralnic.com/xyz/domain/",
};

export const TERMINACIONES = Object.keys(RDAP_POR_TERMINACION);

// Prefijos y sufijos típicos para cuando el .com pelado está tomado
const PREFIJOS_COM = ["get", "try"];
const SUFIJOS_COM = ["hq", "labs", "app", "studio", "group"];

const SIGLAS_LEGALES = /\s+(S\.A\.|S\.R\.L\.)$/;
const MAXIMO_EN_PARALELO = 4; // para no ganarnos un 429 de los registros
const TIMEOUT_MS = 10000;
const LARGO_MAXIMO = 63; // una etiqueta DNS va de 1 a 63 caracteres

// "Consultora Faro S.R.L." -> "consultorafaro", "Mångata" -> "mangata",
// "zorro_veloz42" -> "zorroveloz42". Vacío si no queda nada usable.
export function aBase(nombre: string): string {
  return nombre
    .replace(SIGLAS_LEGALES, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, LARGO_MAXIMO);
}

export function aDominio(nombre: string): string | null {
  const base = aBase(nombre);
  return base === "" ? null : `${base}.com`;
}

export type GrupoDominios = { titulo: string; dominios: string[] };

// Entra: la base ("quinarion"), sale: el nombre en todas las terminaciones
// y variantes en .com (getquinarion.com, quinarionlabs.com...)
export function variantesDominio(base: string): GrupoDominios[] {
  const variantesCom = [
    ...PREFIJOS_COM.map((prefijo) => prefijo + base),
    ...SUFIJOS_COM.map((sufijo) => base + sufijo),
  ].filter((variante) => variante.length <= LARGO_MAXIMO && variante !== base);
  return [
    { titulo: "El nombre tal cual", dominios: TERMINACIONES.map((t) => `${base}.${t}`) },
    { titulo: "Variantes en .com", dominios: variantesCom.map((v) => `${v}.com`) },
  ];
}

// Cola simple: como mucho MAXIMO_EN_PARALELO consultas a la vez.
// Quien termina le pasa su lugar directo al primero que espera.
let enCurso = 0;
const enEspera: (() => void)[] = [];

async function conTurno<T>(tarea: () => Promise<T>): Promise<T> {
  if (enCurso < MAXIMO_EN_PARALELO) enCurso++;
  else await new Promise<void>((resolve) => enEspera.push(resolve));
  try {
    return await tarea();
  } finally {
    const siguiente = enEspera.shift();
    if (siguiente) siguiente();
    else enCurso--;
  }
}

async function consultarRdap(dominio: string): Promise<EstadoDominio> {
  const servidor = RDAP_POR_TERMINACION[dominio.slice(dominio.lastIndexOf(".") + 1)];
  if (servidor === undefined) return "error";
  try {
    const respuesta = await fetch(servidor + dominio, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (respuesta.status === 404) return "libre";
    if (respuesta.ok) return "ocupado";
    return "error"; // 429 (demasiadas consultas) u otra cosa: no sabemos
  } catch {
    return "error"; // sin conexión o timeout
  }
}

// Cache por dominio: el mismo dominio no se consulta dos veces en la sesión.
// Los errores no se guardan, así un reintento vuelve a preguntar.
// `forzar` saltea la cache: es para el refresco periódico.
const cache = new Map<string, Promise<EstadoDominio>>();

export function verificarDominio(dominio: string, forzar = false): Promise<EstadoDominio> {
  if (forzar) cache.delete(dominio);
  let pendiente = cache.get(dominio);
  if (!pendiente) {
    pendiente = conTurno(() => consultarRdap(dominio)).then((estado) => {
      if (estado === "error") cache.delete(dominio);
      return estado;
    });
    cache.set(dominio, pendiente);
  }
  return pendiente;
}
