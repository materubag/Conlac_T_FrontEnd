import type { Producto } from "@/types";
import { siteConfig } from "@/lib/config";
import { normalizeBackendProduct } from "@/lib/data";
import { backendJson, cookieHeader } from "./backend";
import { leerPaginaConfig, type PaginaEditableConfig } from "./pagesRepo";

export interface StoreContent { productos?: Producto[] }

export function catalogImage(product: Producto): Producto {
  const fotos = Array.isArray(product.fotos) ? product.fotos.filter((foto) => typeof foto === "string" && foto.trim()) : [];
  return { ...product, fotos: fotos.length ? fotos : [siteConfig.assets.productPlaceholder],
    ...(product.presentaciones ? { presentaciones: product.presentaciones.map((item, index) => index === 0 ? { ...item, stock: product.stock, precio: product.precio } : item) } : {}) };
}

export function selectHomeProducts(products: Producto[], limit = 4): Producto[] {
  return products.filter((product) => !product.oculto && product.stock > 0).slice(0, limit).map(catalogImage);
}

interface AdminProduct extends Producto { status?: "draft" | "published" | "hidden" }

const DEFAULT_CONFIG = {
  slug: "tienda", eyebrow: "Catálogo Oficial", titulo: "Tienda de Quesos Artesanales",
  subtitulo: "Explora los quesos elaborados por las comunidades de CONLAC-T.",
};

/**
 * Catálogo de la tienda. El backend es la única fuente: cada presentación tiene su identificador real y su stock.
 * Quien edita (sesión activa) ve además los productos en borrador u ocultos, marcados como `oculto`.
 */
export async function getStorePageData(): Promise<{
  config: PaginaEditableConfig<StoreContent>; products: Producto[]; error: string | null;
}> {
  const saved = await leerPaginaConfig<StoreContent>("tienda");
  const cookie = await cookieHeader();
  let raw: AdminProduct[] | null = null;
  if (cookie?.includes("conlact_session=")) {
    const admin = await backendJson<AdminProduct[]>("/admin/productos", { cookie });
    raw = admin?.map(product => ({ ...product, oculto: product.status !== "published" })) ?? null;
  }
  raw ??= await backendJson<AdminProduct[]>("/productos");
  const error = raw ? null : "El catálogo no está disponible en este momento. Escríbenos por WhatsApp para coordinar tu pedido.";
  const products = (raw ?? []).map(product => catalogImage(normalizeBackendProduct(product)));
  const config = {
    ...DEFAULT_CONFIG, eyebrow: saved?.eyebrow || DEFAULT_CONFIG.eyebrow, titulo: saved?.titulo || DEFAULT_CONFIG.titulo,
    subtitulo: saved?.subtitulo || DEFAULT_CONFIG.subtitulo, contenido: { productos: products },
    ...(saved?.actualizado_en ? { actualizado_en: saved.actualizado_en } : {}),
  };
  return { config, products, error };
}
