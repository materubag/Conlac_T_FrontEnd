import { jsonError, proxyToBackend } from "@/lib/server/backend";

export const runtime = "nodejs";

const UUID = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
interface Rule { re: RegExp; to: Partial<Record<Method, (m: RegExpExecArray) => string>> }

// Únicas rutas del backend que el navegador puede alcanzar a través de este sitio.
const RULES: Rule[] = [
  { re: /^auth\/(login|logout|recuperar-password|cambiar-correo)$/, to: { POST: m => `/auth/${m[1]}` } },
  { re: /^auth\/session$/, to: { GET: () => "/auth/session" } },
  { re: /^pedidos$/, to: { POST: () => "/pedidos" } },
  { re: /^pedidos\/banco$/, to: { GET: () => "/pedidos/banco", PUT: () => "/pedidos/banco" } },
  { re: new RegExp(`^pedidos/(${UUID})$`), to: { GET: m => `/pedidos/${m[1]}` } },
  { re: /^media\/([a-f0-9]{64})$/, to: { GET: m => `/media/${m[1]}` } },
  { re: /^admin\/secciones$/, to: { GET: () => "/admin/secciones", POST: () => "/admin/secciones" } },
  { re: new RegExp(`^admin/secciones/(${UUID})$`), to: { PATCH: m => `/admin/secciones/${m[1]}`, DELETE: m => `/admin/secciones/${m[1]}` } },
  { re: /^admin\/contenidos$/, to: { POST: () => "/admin/contenidos" } },
  { re: new RegExp(`^admin/contenidos/(${UUID})$`), to: { PATCH: m => `/admin/contenidos/${m[1]}`, DELETE: m => `/admin/contenidos/${m[1]}` } },
  { re: /^admin\/media$/, to: { POST: () => "/admin/media" } },
  { re: /^admin\/pedidos$/, to: { GET: () => "/admin/pedidos/gestion" } },
  { re: new RegExp(`^admin/pedidos/(${UUID})$`), to: { GET: m => `/admin/pedidos/${m[1]}/detalle`, PATCH: m => `/admin/pedidos/${m[1]}/estado` } },
  { re: /^admin\/usuarios$/, to: { GET: () => "/admin/usuarios", POST: () => "/admin/usuarios" } },
  { re: new RegExp(`^admin/usuarios/(${UUID})$`), to: { PATCH: m => `/admin/usuarios/${m[1]}`, DELETE: m => `/admin/usuarios/${m[1]}` } },
];

async function handle(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  for (const rule of RULES) {
    const match = rule.re.exec(path);
    if (!match) continue;
    const target = rule.to[request.method as Method];
    if (!target) return jsonError("Método no permitido.", 405, { Allow: Object.keys(rule.to).join(", ") });
    return proxyToBackend(request, target(match));
  }
  return jsonError("Recurso no encontrado.", 404);
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
