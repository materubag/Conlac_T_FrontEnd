import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocument, LegalSection } from "@/components/layout/LegalDocument";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Términos de servicio | CONLAC-T",
  description: "Condiciones de uso, compra, pago, entrega y atención de pedidos en CONLAC-T.",
};

export default function TermsPage() {
  return (
    <LegalDocument
      title="Términos de servicio"
      intro="Consulta las condiciones para hacer un pedido, verificar el pago y recibir tus productos en CONLAC-T."
    >
      <LegalSection id="servicio" title="El sitio y su uso">
        <p>
          El {siteConfig.fullName} (CONLAC-T) ofrece este sitio para consultar el catálogo de
          las asociaciones productoras, registrar pedidos y darles seguimiento. Usa el sitio de
          forma lícita y proporciona datos precisos para que podamos atender tu solicitud.
        </p>
      </LegalSection>

      <LegalSection id="pedidos" title="Pedidos y disponibilidad">
        <p>
          Puedes hacer un pedido sin crear una cuenta. Antes de enviarlo, revisa los productos,
          las cantidades, el método de entrega y el total, incluido el costo de envío cuando
          corresponda. La tienda comprueba la disponibilidad y los precios al registrar el
          pedido. Si alguno cambia, revisa el resumen antes de volver a enviarlo.
        </p>
        <p>
          El pedido queda pendiente hasta que se verifique el pago. Las unidades quedan
          reservadas durante el plazo indicado en la confirmación o en{" "}
          <Link href="/seguimiento">Seguimiento de pedido</Link>. Cuando vence la reserva sin
          que se haya confirmado el pago, el pedido puede cancelarse y las unidades vuelven al
          inventario.
        </p>
      </LegalSection>

      <LegalSection id="pagos" title="Pago por transferencia bancaria">
        <p>
          Los pedidos de la tienda se pagan por transferencia bancaria a la cuenta indicada en
          el pedido. Verifica los datos antes de transferir. Conserva el identificador del
          pedido y envía el comprobante por el WhatsApp de atención para que el equipo pueda
          verificarlo. La confirmación del pago se realiza de forma manual.
        </p>
      </LegalSection>

      <LegalSection id="entregas" title="Entrega a domicilio y retiro">
        <p>
          Puedes elegir entre entrega a domicilio en las zonas disponibles o retiro en planta,
          según las opciones que muestre la tienda. Para entrega, indica una dirección y un
          teléfono de contacto válidos. La entrega o el retiro se coordinan tras verificar el
          pago. Puedes seguir el estado del pedido con su identificador.
        </p>
      </LegalSection>

      <LegalSection id="cambios" title="Cancelaciones, cambios y devoluciones">
        <p>
          Si necesitas cambiar o cancelar un pedido en curso, comunícate con{" "}
          <Link href="/contacto">Atención de CONLAC-T</Link> e indica su identificador. El
          equipo revisará el estado del pedido y, si corresponde un reembolso, coordinará
          contigo su devolución por el canal de atención.
        </p>
        <p>
          Si el producto llega con un defecto, en mal estado o es distinto al solicitado,
          comunícate con nosotros e indica qué ocurrió. Se respetan los derechos de cambio,
          devolución y reclamo reconocidos por la legislación ecuatoriana de defensa del
          consumidor.
        </p>
      </LegalSection>

      <LegalSection id="atencion" title="Atención y privacidad">
        <p>
          Para consultas sobre pedidos o sobre estos términos, usa los canales de{" "}
          <Link href="/contacto">Contacto</Link>. Puedes consultar cómo se usan tus datos en la{" "}
          <Link href="/privacidad">Política de privacidad</Link>.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
