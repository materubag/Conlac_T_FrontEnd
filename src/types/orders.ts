import type { CustomerDto, OrderCreateResponse } from "@/types";

/** Pedido tal como lo devuelve la gestión administrativa del backend. */
export interface ManagedOrder extends OrderCreateResponse {
  cliente: CustomerDto;
  items: { producto_id: string; variante_id?: string; nombre: string; cantidad: number; precio: number }[];
  metodo_entrega: string;
  direccion_entrega: string;
  notas_cliente: string;
  creado_en: string;
  actualizado_en: string;
}

export interface BankSettings {
  banco: string;
  tipo: string;
  titular: string;
  cuenta: string;
  identificacion: string;
  ejemplo: boolean;
}
