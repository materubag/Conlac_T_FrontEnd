import { siteConfig } from "@/lib/config";

/** Base de la API del backend (incluye el prefijo /api), sin barra final. */
export function backendBase(): string {
  return siteConfig.backendUrl.replace(/\/+$/, "");
}

export function backendUrl(path: string, search = ""): string {
  return `${backendBase()}${path.startsWith("/") ? path : `/${path}`}${search}`;
}

const FORWARDED_REQUEST_HEADERS = ["content-type", "accept", "cookie", "idempotency-key", "if-none-match", "user-agent"] as const;
const FORWARDED_RESPONSE_HEADERS = ["content-type", "cache-control", "etag", "retry-after", "content-language"] as const;
const MAX_BODY_BYTES = 8 * 1024 * 1024;

function publicOrigin(request: Request): string {
  return new URL(process.env.APP_ORIGIN || request.url).origin;
}

export function jsonError(message: string, status: number, headers: HeadersInit = {}): Response {
  return Response.json({ success: false, error: message }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** Misma defensa CSRF que antes: solo se aceptan escrituras originadas en el propio sitio. */
export function sameOriginError(request: Request): Response | null {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return null;
  const origin = request.headers.get("origin");
  if ((origin && origin !== publicOrigin(request)) || request.headers.get("sec-fetch-site") === "cross-site") {
    return jsonError("Solicitud no permitida.", 403);
  }
  return null;
}

function requestHeaders(request: Request): Headers {
  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  // El backend valida el origen de los POST de autenticación contra su lista CORS.
  headers.set("origin", request.headers.get("origin") || publicOrigin(request));
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) headers.set("x-forwarded-for", forwardedFor);
  headers.set("x-forwarded-proto", request.headers.get("x-forwarded-proto") || new URL(request.url).protocol.replace(":", ""));
  return headers;
}

const GENERIC_REASON = /^(Bad Request|Not Found|Conflict|Forbidden|Unauthorized|Internal Server Error|Unprocessable Entity)$/i;

/** Los errores del backend traen `message`; la interfaz lee `error`. */
function normalizeError(status: number, raw: string): string {
  try {
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) return raw;
    const validation = body.validationErrors || body.errors;
    const detail = validation && typeof validation === "object" ? Object.values(validation).filter(Boolean).join(" ") : "";
    const message = body.message && body.message !== "No message available" ? String(body.message) : "";
    const reason = typeof body.error === "string" && !GENERIC_REASON.test(body.error) ? body.error : "";
    return JSON.stringify({ ...body, success: false, error: detail || message || reason || `Error ${status}` });
  } catch { return raw; }
}

export interface ProxyOptions { method?: string; body?: BodyInit | null; search?: string }

/** Reenvía una petición al backend conservando cookies, cabeceras de sesión y códigos de estado. */
export async function proxyToBackend(request: Request, path: string, options: ProxyOptions = {}): Promise<Response> {
  const denied = sameOriginError(request);
  if (denied) return denied;
  const method = options.method ?? request.method;
  let body: BodyInit | null | undefined = options.body;
  if (body === undefined && !["GET", "HEAD"].includes(method)) {
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > MAX_BODY_BYTES) return jsonError("Solicitud demasiado grande.", 413);
    body = bytes.byteLength ? bytes : undefined;
  }
  let upstream: Response;
  try {
    upstream = await fetch(backendUrl(path, options.search ?? new URL(request.url).search), {
      method, headers: requestHeaders(request), body: body ?? undefined, redirect: "manual", cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    return jsonError("El servicio no está disponible en este momento. Inténtalo de nuevo en unos minutos.", 502);
  }
  const headers = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) headers.append("set-cookie", cookie);
  if (upstream.status === 204 || upstream.status === 304) return new Response(null, { status: upstream.status, headers });
  if (!upstream.ok && (upstream.headers.get("content-type") || "").includes("json")) {
    headers.set("content-type", "application/json");
    return new Response(normalizeError(upstream.status, await upstream.text()), { status: upstream.status, headers });
  }
  return new Response(await upstream.arrayBuffer(), { status: upstream.status, headers });
}

/** Cookies de la petición en curso, para reenviar la sesión al backend desde un componente de servidor. */
export async function cookieHeader(): Promise<string | null> {
  const { cookies } = await import("next/headers");
  const all = (await cookies()).getAll();
  return all.length ? all.map(({ name, value }) => `${name}=${value}`).join("; ") : null;
}

export class BackendError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

/** Llamada servidor→servidor con la sesión de quien edita; lanza BackendError con el mensaje del backend. */
export async function backendCall<T>(path: string, init: { method?: string; body?: unknown; cookie?: string | null; origin?: string } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(backendUrl(path), {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"), cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(init.cookie ? { Cookie: init.cookie } : {}),
        ...(init.origin ? { Origin: init.origin } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(20000),
    });
  } catch { throw new BackendError("El servicio no está disponible en este momento.", 502); }
  const text = await response.text();
  if (!response.ok) {
    let message = `Error ${response.status}`;
    try { message = JSON.parse(normalizeError(response.status, text)).error || message; } catch { /* cuerpo vacío */ }
    throw new BackendError(message, response.status);
  }
  return (text ? JSON.parse(text) : null) as T;
}

/** Sube a /api/media cada imagen incrustada (data URL) de un contenido y la sustituye por su ruta pública. */
export async function uploadEmbeddedImages<T>(request: Request, value: T): Promise<T> {
  const cookie = request.headers.get("cookie");
  const origin = request.headers.get("origin") || publicOrigin(request);
  const cache = new Map<string, Promise<string>>();
  const walk = async (node: unknown): Promise<unknown> => {
    if (typeof node === "string" && node.startsWith("data:image/")) {
      if (!cache.has(node)) cache.set(node, backendCall<{ url: string }>("/admin/media", { body: { data_url: node }, cookie, origin }).then(r => r.url));
      return cache.get(node);
    }
    if (Array.isArray(node)) return Promise.all(node.map(walk));
    if (node && typeof node === "object") {
      return Object.fromEntries(await Promise.all(Object.entries(node).map(async ([key, item]) => [key, await walk(item)])));
    }
    return node;
  };
  return (await walk(value)) as T;
}

/** Lectura servidor→servidor (páginas renderizadas en el servidor). Devuelve null si el backend no responde. */
export async function backendJson<T>(path: string, init: { cookie?: string | null; timeoutMs?: number } = {}): Promise<T | null> {
  try {
    const response = await fetch(backendUrl(path), {
      cache: "no-store", headers: { Accept: "application/json", ...(init.cookie ? { Cookie: init.cookie } : {}) },
      signal: AbortSignal.timeout(init.timeoutMs ?? 6000),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch { return null; }
}
