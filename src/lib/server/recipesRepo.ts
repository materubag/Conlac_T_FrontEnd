import { backendJson, cookieHeader } from "./backend";
import { leerPaginaConfig } from "./pagesRepo";

export interface RecetaEditable {
  id: string;
  slug?: string;
  titulo: string;
  descripcion_corta?: string | null;
  tipo_queso?: string | null;
  tiempo_prep?: number | null;
  porciones?: number | null;
  imagen_url?: string | null;
  gradient?: string | null;
  video_url?: string | null;
  pasos: string[];
  orden: number;
  publicado: boolean;
  creado_en?: string;
  actualizado_en?: string;
}

export interface PaginaRecetasConfig { eyebrow: string; titulo: string; subtitulo: string }
export interface PaginaRecetasData { config: PaginaRecetasConfig; recetas: RecetaEditable[] }

interface BackendRecipe {
  id: string; slug?: string; titulo: string; descripcion_corta?: string | null; tipo_queso?: string | null;
  tiempo_prep?: number | null; tiempo_preparacion_minutos?: number | null; porciones?: number | null;
  imagen_url?: string | null; gradient?: string | null; video_url?: string | null;
  pasos?: Array<string | { instruction?: string }> | null; orden?: number | null;
  publicado?: boolean | null; is_published?: boolean | null;
}

const DEFAULT_CONFIG: PaginaRecetasConfig = {
  eyebrow: "Gastronomía Andina",
  titulo: "Recetas Tradicionales",
  subtitulo: "Preparaciones típicas de nuestra serranía que destacan el sabor y textura de los quesos frescos, quesillos y madurados de Pilahuín.",
};

export function aRecetaEditable(recipe: BackendRecipe, index = 0): RecetaEditable {
  return {
    id: recipe.id, slug: recipe.slug || undefined, titulo: recipe.titulo,
    descripcion_corta: recipe.descripcion_corta ?? null, tipo_queso: recipe.tipo_queso ?? null,
    tiempo_prep: recipe.tiempo_prep ?? recipe.tiempo_preparacion_minutos ?? null, porciones: recipe.porciones ?? null,
    imagen_url: recipe.imagen_url ?? null, gradient: recipe.gradient ?? null, video_url: recipe.video_url ?? null,
    pasos: (recipe.pasos ?? []).map(step => typeof step === "string" ? step : step?.instruction ?? "").filter(Boolean),
    orden: recipe.orden ?? index, publicado: recipe.publicado ?? recipe.is_published ?? true,
  };
}

export async function configRecetas(): Promise<PaginaRecetasConfig> {
  const page = await leerPaginaConfig("recetas");
  return page ? { eyebrow: page.eyebrow || DEFAULT_CONFIG.eyebrow, titulo: page.titulo || DEFAULT_CONFIG.titulo, subtitulo: page.subtitulo || DEFAULT_CONFIG.subtitulo } : DEFAULT_CONFIG;
}

/** Recetas publicadas (lectura pública del backend). */
export async function listarRecetasExistentes(): Promise<RecetaEditable[]> {
  return ((await backendJson<BackendRecipe[]>("/recetas")) ?? []).map(aRecetaEditable);
}

/**
 * Página de recetas. Con `soloPublicadas=false` y una sesión de edición activa se incluyen los borradores;
 * si no hay sesión o el backend la rechaza, se muestran solo las publicadas.
 */
export async function obtenerPaginaRecetas(soloPublicadas = false): Promise<PaginaRecetasData> {
  if (!soloPublicadas) {
    const cookie = await cookieHeader();
    if (cookie?.includes("conlact_session=")) {
      const batch = await backendJson<{ config?: PaginaRecetasConfig; recetas?: BackendRecipe[] }>("/admin/recetas", { cookie });
      if (batch) return { config: { ...DEFAULT_CONFIG, ...(batch.config ?? {}) }, recetas: (batch.recetas ?? []).map(aRecetaEditable) };
    }
  }
  return { config: await configRecetas(), recetas: await listarRecetasExistentes() };
}

export async function obtenerRecetaPorIdOSlug(idOSlug: string): Promise<RecetaEditable | null> {
  const recipe = await backendJson<BackendRecipe>(`/recetas/${encodeURIComponent(idOSlug)}`);
  return recipe ? aRecetaEditable(recipe) : null;
}
