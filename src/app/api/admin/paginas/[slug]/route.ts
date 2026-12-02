import { NextRequest, NextResponse } from "next/server";
import { validatePagePayload } from "@/lib/adminPayloadValidation";
import { BackendError, backendCall, backendJson, jsonError, sameOriginError, uploadEmbeddedImages } from "@/lib/server/backend";
import { syncCatalog } from "@/lib/server/catalogSync";
import { getStorePageData } from "@/lib/server/storeCatalog";
import { leerPaginaConfig } from "@/lib/server/pagesRepo";
import { nosotrosDefaults } from "@/lib/nosotrosDefaults";
import type { HomeTestimonial } from "@/types/home";
import type { Producto } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteParams { params: Promise<{ slug: string }> }
interface BackendPage { slug: string; eyebrow?: string; titulo?: string; subtitulo?: string; contenido?: Record<string, unknown>; actualizado_en?: string }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { slug } = await params;
  const page = await backendJson<BackendPage>(`/paginas/${encodeURIComponent(slug)}`);
  // Sin guardado previo (o sin respuesta del backend) cada editor aplica sus propios valores por defecto.
  if (!page || !page.actualizado_en) return NextResponse.json({ slug, eyebrow: "", titulo: "", subtitulo: "", contenido: {} });
  return NextResponse.json(page);
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const denied = sameOriginError(request);
  if (denied) return denied;
  try {
    const { slug } = await params;
    const body = await request.json();
    const validationError = validatePagePayload(slug, body);
    if (validationError) return jsonError(validationError, 400);
    if (!body || typeof body.titulo !== "string") return jsonError("El título de la página es obligatorio", 400);

    const session = { cookie: request.headers.get("cookie"), origin: request.headers.get("origin") || new URL(process.env.APP_ORIGIN || request.url).origin };
    let contenido: Record<string, unknown> = body.contenido || {};
    if (slug === "tienda") {
      const products: Producto[] | undefined = contenido.productos as Producto[] | undefined;
      if (!Array.isArray(products) || products.some(product => !product || typeof product.id !== "string" || !product.id.trim() || product.id.length > 150) ||
        new Set(products.map(product => product.id)).size !== products.length) {
        return jsonError("El catálogo debe tener una lista de productos con identificadores únicos y válidos.", 400);
      }
      await syncCatalog(session, products);
      // Los productos viven en el catálogo del backend; la página solo guarda sus textos.
      contenido = {};
    } else {
      contenido = await uploadEmbeddedImages(request, contenido);
    }

    const saved = await backendCall<{ ok: boolean; data: BackendPage; mensaje?: string }>(`/admin/paginas/${encodeURIComponent(slug)}`, {
      body: { eyebrow: body.eyebrow || "", titulo: body.titulo, subtitulo: body.subtitulo || "", contenido },
      cookie: session.cookie, origin: session.origin,
    });
    // Los testimonios de la portada se guardan en la página "Nosotros", como antes.
    if (slug === "home" && Array.isArray(body.testimonios)) {
      const nosotros = (await leerPaginaConfig<Record<string, unknown>>("nosotros")) ?? nosotrosDefaults;
      await backendCall(`/admin/paginas/nosotros`, {
        body: {
          eyebrow: nosotros.eyebrow, titulo: nosotros.titulo, subtitulo: nosotros.subtitulo,
          contenido: { ...nosotros.contenido, testimonials: (body.testimonios as HomeTestimonial[]).map(item => ({
            id: item.id, quote: item.quote, name: item.name, role: item.role,
            ...(item.rating !== undefined ? { calificacion: item.rating } : {}),
          })) },
        },
        cookie: session.cookie, origin: session.origin,
      });
    }
    if (slug === "tienda") {
      const fresh = await getStorePageData();
      return NextResponse.json({ ...saved, data: { ...saved.data, contenido: { productos: fresh.products } } });
    }
    return NextResponse.json(saved);
  } catch (error) {
    if (error instanceof BackendError) return jsonError(error.message, error.status);
    console.error("[api/admin/paginas] Error al guardar página:", error);
    return jsonError("Error interno al guardar la página", 500);
  }
}
