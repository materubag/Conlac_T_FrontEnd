import type { Producto } from "@/types";
import { backendCall } from "./backend";

interface Presentation { id: string; precio: number; stock: number; version?: number; nombre_presentacion?: string }
interface AdminProduct {
  id: string; nombre: string; slug?: string; tipo_queso?: string; descripcion_corta?: string; descripcion?: string;
  origen?: string; conservacion?: string; asociacion_id?: string; categoria_id?: string; status?: string;
  is_featured?: boolean; presentaciones?: Presentation[];
}
interface Image { id: string; url: string }
interface Session { cookie: string | null; origin: string }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const money = (value: number) => Math.round(Number(value) * 100);

function sku(product: Producto) {
  const base = (product.slug || product.nombre).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 30).toUpperCase();
  return `${base || "PROD"}-${Date.now().toString(36).toUpperCase()}`;
}

/**
 * Aplica en el backend los cambios hechos desde el editor de la tienda: datos del producto, visibilidad,
 * precio y existencias de cada presentación, altas y bajas. El backend sigue siendo el dueño del catálogo.
 * Las fotos nuevas (data URL) se envían a la galería del backend, que las guarda en su storage; las que se
 * quitan del editor se eliminan de la galería.
 */
export async function syncCatalog(session: Session, products: Producto[]): Promise<void> {
  const call = <T>(path: string, method: string, body?: unknown) =>
    backendCall<T>(path, { method, body, cookie: session.cookie, origin: session.origin });

  // Fotos: lo que el editor muestra se compara con la galería del backend. Las rutas locales ("/demo/...") son
  // solo marcadores visuales de productos sin fotos y no se guardan.
  const syncPhotos = async (productId: string, fotos: string[] | undefined) => {
    const desired = (fotos ?? []).filter(foto => typeof foto === "string" && !foto.startsWith("/"));
    const images = await call<Image[]>(`/admin/productos/${productId}/imagenes`, "GET");
    const keep = new Set(desired);
    for (const [index, foto] of desired.entries()) {
      if (foto.startsWith("data:image/")) {
        // La URL que devuelve el backend es la que debe conservarse (la misma foto subida de nuevo no se duplica).
        const saved = await call<Image>(`/admin/productos/${productId}/imagenes/archivo`, "POST", { data_url: foto, is_primary: index === 0 });
        keep.add(saved.url);
      }
    }
    for (const image of images) {
      if (!keep.has(image.url)) await call(`/admin/productos/${productId}/imagenes/${image.id}`, "DELETE");
    }
  };

  const current = await call<AdminProduct[]>("/admin/productos", "GET");
  const byId = new Map(current.map(product => [product.id, product]));
  const kept = new Set<string>();

  for (const product of products) {
    const status = product.oculto ? "hidden" : "published";
    const existing = UUID.test(product.id) ? byId.get(product.id) : undefined;

    if (!existing) {
      const created = await call<AdminProduct>("/admin/productos", "POST", {
        nombre: product.nombre, tipo_queso: product.tipo_queso, status,
        ...(product.asociacion_id && UUID.test(product.asociacion_id) ? { asociacion_id: product.asociacion_id } : {}),
      });
      kept.add(created.id);
      await call(`/admin/productos/${created.id}/variantes`, "POST", {
        sku: sku(product), presentation_name: product.peso || "Unidad", price: product.precio, stock: Math.max(0, Math.floor(product.stock)),
      });
      await syncPhotos(created.id, product.fotos);
      continue;
    }

    kept.add(existing.id);
    if (existing.nombre !== product.nombre || (existing.tipo_queso ?? "") !== (product.tipo_queso ?? "") || existing.status !== status) {
      await call(`/admin/productos/${existing.id}`, "PUT", {
        nombre: product.nombre, tipo_queso: product.tipo_queso ?? existing.tipo_queso, status,
        descripcion_corta: existing.descripcion_corta, descripcion: existing.descripcion, origen: existing.origen,
        conservacion: existing.conservacion, asociacion_id: existing.asociacion_id, categoria_id: existing.categoria_id,
        is_featured: existing.is_featured,
      });
    }

    await syncPhotos(existing.id, product.fotos);

    const edited = product.presentaciones?.length ? product.presentaciones : undefined;
    for (const [index, variant] of (existing.presentaciones ?? []).entries()) {
      // La primera presentación se edita con los campos principales del producto.
      const next = index === 0 ? { precio: product.precio, stock: product.stock } : edited?.find(item => item.id === variant.id);
      if (!next) continue;
      // Primero el stock (exige la versión leída); cambiar el precio antes la incrementaría y daría 409.
      if (Math.floor(Number(next.stock)) !== variant.stock) {
        await call(`/admin/variantes/${variant.id}/stock/set`, "POST", {
          stock: Math.max(0, Math.floor(Number(next.stock))), reason: "Edición del catálogo desde la tienda", version: variant.version,
        });
      }
      if (money(next.precio) !== money(variant.precio)) await call(`/admin/variantes/${variant.id}`, "PUT", { price: next.precio });
    }
  }

  for (const product of current) {
    if (!kept.has(product.id) && product.status !== "hidden") await call(`/admin/productos/${product.id}`, "DELETE");
  }
}
