import type { SeccionConContenidos } from "@/types/contenido";
import { backendJson } from "./backend";

/** Secciones de capacitación publicadas, con sus materiales publicados (lectura pública del backend). */
export async function listarSecciones(): Promise<SeccionConContenidos[]> {
  return (await backendJson<SeccionConContenidos[]>("/capacitacion")) ?? [];
}
