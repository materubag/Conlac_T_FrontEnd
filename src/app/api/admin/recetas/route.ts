import { NextResponse } from "next/server";
import { validateRecipesPayload } from "@/lib/adminPayloadValidation";
import { BackendError, backendCall, jsonError, sameOriginError, uploadEmbeddedImages } from "@/lib/server/backend";
import { aRecetaEditable, obtenerPaginaRecetas } from "@/lib/server/recipesRepo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const soloPublicadas = new URL(request.url).searchParams.get("publico") === "true";
    return NextResponse.json(await obtenerPaginaRecetas(soloPublicadas));
  } catch (err: unknown) {
    return jsonError(err instanceof Error ? err.message : "Error al obtener las recetas", 500);
  }
}

export async function POST(request: Request) {
  const denied = sameOriginError(request);
  if (denied) return denied;
  try {
    const body = await request.json();
    const validationError = validateRecipesPayload(body);
    if (validationError) return jsonError(validationError, 400);
    if (!body || typeof body !== "object") return jsonError("Formato de datos no válido.", 400);

    const { config, recetas, publicar } = body;
    const safeConfig = {
      eyebrow: typeof config?.eyebrow === "string" ? config.eyebrow.trim() : "Gastronomía Andina",
      titulo: typeof config?.titulo === "string" && config.titulo.trim() ? config.titulo.trim() : "Recetas Tradicionales",
      subtitulo: typeof config?.subtitulo === "string" ? config.subtitulo.trim() : "",
    };
    const safeRecetas = await uploadEmbeddedImages(request, Array.isArray(recetas)
      ? recetas.map((r, i) => ({
          id: typeof r.id === "string" && r.id ? r.id : `receta-${Date.now()}-${i}`,
          slug: typeof r.slug === "string" ? r.slug : undefined,
          titulo: typeof r.titulo === "string" && r.titulo.trim() ? r.titulo.trim() : "Nueva receta",
          descripcion_corta: typeof r.descripcion_corta === "string" ? r.descripcion_corta : null,
          tipo_queso: typeof r.tipo_queso === "string" ? r.tipo_queso : null,
          tiempo_prep: typeof r.tiempo_prep === "number" ? r.tiempo_prep : 30,
          porciones: typeof r.porciones === "number" ? r.porciones : 4,
          imagen_url: typeof r.imagen_url === "string" ? r.imagen_url : null,
          gradient: typeof r.gradient === "string" ? r.gradient : "linear-gradient(135deg,#d4a373,#8a5a3a)",
          video_url: typeof r.video_url === "string" ? r.video_url : null,
          pasos: Array.isArray(r.pasos) ? r.pasos.map((p: unknown) => String(p)).filter(Boolean) : [],
          orden: typeof r.orden === "number" ? r.orden : i,
          publicado: r.publicado !== false,
        }))
      : []);

    const saved = await backendCall<{ success: boolean; data: { config: typeof safeConfig; recetas: Parameters<typeof aRecetaEditable>[0][] } }>("/admin/recetas", {
      body: { config: safeConfig, recetas: safeRecetas, ...(publicar !== undefined ? { publicar: Boolean(publicar) } : {}) },
      cookie: request.headers.get("cookie"), origin: request.headers.get("origin") || new URL(process.env.APP_ORIGIN || request.url).origin,
    });
    return NextResponse.json({ success: true, data: { config: saved.data.config, recetas: saved.data.recetas.map(aRecetaEditable) } });
  } catch (err: unknown) {
    if (err instanceof BackendError) return jsonError(err.message, err.status);
    console.error("[api/admin/recetas] Error:", err);
    return jsonError(err instanceof Error ? err.message : "Error al guardar los cambios en recetas", 500);
  }
}
