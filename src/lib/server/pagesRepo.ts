import { backendJson } from "./backend";

export interface PaginaEditableConfig<T = Record<string, unknown>> {
  slug: string;
  eyebrow: string;
  titulo: string;
  subtitulo: string;
  contenido: T;
  actualizado_en?: string;
  version?: number;
}

interface BackendPage {
  slug: string;
  eyebrow?: string | null;
  titulo?: string | null;
  subtitulo?: string | null;
  contenido?: Record<string, unknown> | null;
  version?: number;
  actualizado_en?: string | null;
}

/** Devuelve la página guardada en el backend, o null si aún no se ha editado (o el backend no responde). */
export async function leerPaginaConfig<T = Record<string, unknown>>(slug: string): Promise<PaginaEditableConfig<T> | null> {
  const page = await backendJson<BackendPage>(`/paginas/${encodeURIComponent(slug)}`);
  // El backend responde con una página por defecto (sin fecha) cuando nadie la ha guardado todavía.
  if (!page || !page.actualizado_en) return null;
  return {
    slug: page.slug, eyebrow: page.eyebrow ?? "", titulo: page.titulo ?? "", subtitulo: page.subtitulo ?? "",
    contenido: (page.contenido ?? {}) as T, actualizado_en: page.actualizado_en, version: page.version,
  };
}

export async function obtenerPaginaConfig<T = Record<string, unknown>>(
  slug: string,
  defaults: { eyebrow: string; titulo: string; subtitulo: string; contenido: T },
): Promise<PaginaEditableConfig<T>> {
  return (await leerPaginaConfig<T>(slug)) ?? { slug, ...defaults };
}
