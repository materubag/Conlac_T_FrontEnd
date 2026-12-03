import type { Producto } from "@/types";
import { backendJson } from "./backend";

// El backend solo publica los productos visibles; aquí se descartan además los agotados.
export async function obtenerProductosOcultos(): Promise<Set<string>> {
  const publicados = (await backendJson<Producto[]>("/productos")) ?? [];
  return new Set(publicados
    .filter((producto) => producto.oculto === true || producto.stock <= 0)
    .flatMap((producto) => producto.slug ? [producto.id, producto.slug] : [producto.id]));
}

export function esProductoVisible(producto: Producto, ocultos: Set<string>): boolean {
  return producto.stock > 0 && !producto.oculto && !ocultos.has(producto.id) &&
    !(producto.slug && ocultos.has(producto.slug));
}

export async function filtrarProductosVisibles(productos: Producto[]): Promise<Producto[]> {
  const ocultos = await obtenerProductosOcultos();
  return productos.filter((producto) => esProductoVisible(producto, ocultos));
}
