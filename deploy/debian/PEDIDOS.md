# Pedidos, stock e imágenes

El **backend (Spring Boot)** es el único dueño de pedidos, stock, catálogo, imágenes y datos bancarios. Next.js solo muestra las pantallas y reenvía las peticiones del navegador al backend (`/api/...`). No hay base de datos propia del frontend.

## Funcionamiento y permisos

- `POST /api/pedidos`: compra sin cuenta, solo **transferencia bancaria**. Exige mismo origen. La cabecera `Idempotency-Key` evita pedidos duplicados: repetir la misma solicitud devuelve el pedido ya creado; usar la clave con otros datos responde 409. El backend valida productos, variantes, stock, el precio que vio el cliente (si cambió responde 409) y calcula flete y totales.
- El stock se descuenta al crear el pedido (reserva). Las reservas pendientes duran **24 horas** (`ORDER_RESERVATION_TTL_MINUTES`); una tarea del backend revisa cada minuto (`ORDER_EXPIRATION_CHECK_MS`), cancela los pedidos vencidos y devuelve el stock una sola vez.
- `GET /api/pedidos/{UUID}`: consulta pública sin datos personales del cliente. Solo acepta el identificador largo. La consulta por número secuencial (`/track/{n}`) es exclusiva de administradores.
- `/api/admin/pedidos` y `/{UUID}`: listado paginado de 20 con filtro por estado y búsqueda por UUID, cliente, correo o teléfono; detalle con historial. Solo rol **admin**.
- Estados: pendiente → pagado → preparación → enviado → entregado. El retiro en planta pasa de preparación a entregado. Se puede cancelar hasta antes del envío, con motivo obligatorio; cancelar devuelve el stock. Cada cambio exige el estado anterior (si otro operador ya lo cambió responde 409) y queda en el historial de auditoría. Si ya hubo pago, el reembolso se coordina manualmente: la web no mueve dinero.
- No hay pasarela de pagos en esta versión: los pagos por transferencia se verifican manualmente y el administrador marca el pedido como pagado.

## Banco Pichincha

En `/administracion/pedidos`, abrir **Cuenta bancaria**. Configurar titular (3–150 caracteres), tipo de cuenta, número (6–20 dígitos) y cédula/RUC (10/13 dígitos). Solo admin puede guardar. Los datos se guardan en el backend y aparecen en el checkout, en la confirmación y en el seguimiento.

La cuenta inicial es un ejemplo de ceros, rotulado **no transferir**. Para quitar esa advertencia hay que guardar datos reales válidos.

## Catálogo, stock y fotos

- Productos, presentaciones, precios y stock viven en el backend. El editor de la tienda aplica sus cambios (nombre, precio, stock, visibilidad, altas y bajas) a la API de productos del backend.
- Las fotos de producto que se suben desde el editor se guardan en el storage del backend (bucket de productos) y quedan en la galería del producto; las que se quitan del editor se eliminan de la galería.
- Las imágenes de páginas y recetas se guardan en el backend (`/api/media/{hash}`), una sola vez por contenido. Máximo 5 MB; JPEG, PNG, WebP o GIF.

## Correos

Los correos de pedidos y de seguridad los envía el backend (cola con reintentos). El frontend no envía correos.
