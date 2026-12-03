import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocument, LegalSection } from "@/components/layout/LegalDocument";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Política de privacidad | CONLAC-T",
  description: "Cómo CONLAC-T usa y protege los datos personales al gestionar pedidos, consultas y cuentas.",
};

export default function PrivacyPage() {
  return (
    <LegalDocument
      title="Política de privacidad"
      intro="Esta política explica qué datos utiliza CONLAC-T cuando haces un pedido, nos contactas o accedes a una cuenta de gestión, y cómo puedes ejercer tus derechos."
    >
      <LegalSection id="responsable" title="Quién es responsable del tratamiento">
        <p>
          El {siteConfig.fullName} (CONLAC-T), en Pilahuín, Ambato, Tungurahua, Ecuador, es
          responsable del tratamiento de los datos recogidos en este sitio. En la página de{" "}
          <Link href="/contacto">Contacto</Link> encontrarás los canales de atención y la ubicación
          del Consorcio.
        </p>
      </LegalSection>

      <LegalSection id="datos-y-finalidades" title="Qué datos usamos y para qué">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Pedidos.</strong> Usamos tu nombre, cédula o RUC, teléfono, correo si lo
            proporcionas, productos solicitados y datos de entrega o retiro para tramitar el
            pedido, verificar el pago y coordinar la entrega. Si envías un comprobante por
            WhatsApp, lo usamos para identificar la transferencia.
          </li>
          <li>
            <strong>Consultas.</strong> Usamos los datos que ingresas en el formulario, como
            nombre, correo, teléfono, asunto y mensaje, para responder y dar seguimiento a tu
            solicitud. Con el mensaje se registra la aceptación del tratamiento para ese fin.
          </li>
          <li>
            <strong>Cuentas de gestión.</strong> Los datos de cuenta y sesión se usan para
            autenticarte, controlar el acceso según tu rol y gestionar la recuperación de
            contraseña o el cambio de correo. Los registros técnicos de acceso ayudan a limitar
            intentos indebidos y a proteger las cuentas.
          </li>
        </ul>
        <p>
          Los datos provienen de lo que nos proporcionas y de los registros que el servicio
          genera al tramitar la solicitud. Usamos los datos del pedido para gestionar la compra,
          los del formulario con tu consentimiento y los de cuenta para operar y proteger el
          acceso. Algunos registros también se utilizan para atender obligaciones legales.
        </p>
        <p>
          El tratamiento de los datos necesarios para tramitar tu pedido se basa en las medidas
          precontractuales que solicitas y en el cumplimiento de la compra, conforme al artículo
          7, numeral 5, de la Ley Orgánica de Protección de Datos Personales. La casilla de lectura
          del checkout es opcional: no condiciona la compra ni constituye un consentimiento para
          publicidad u otras finalidades. Crear un pedido no te suscribe a comunicaciones
          comerciales.
        </p>
        <p>
          Si faltan datos requeridos, podemos quedar sin la información necesaria para tramitar
          el pedido o responderte. Los datos inexactos pueden retrasar la atención, la
          verificación del pago o la entrega.
        </p>
      </LegalSection>

      <LegalSection id="destinatarios" title="Quién recibe los datos">
        <p>
          El personal autorizado del Consorcio y las asociaciones que preparan o entregan un
          pedido reciben los datos que necesitan para gestionarlo. Usamos servicios de
          infraestructura para alojar el sitio y Supabase para gestionar la autenticación y el
          almacenamiento. Si eliges contactar por WhatsApp, el intercambio se realiza en ese
          servicio.
        </p>
        <p>
          Algunos proveedores tecnológicos pueden procesar datos fuera de Ecuador, según el
          servicio contratado. Puedes solicitar información sobre los destinatarios, destinos
          y garantías de protección a través de <Link href="/contacto">Contacto</Link>.
        </p>
      </LegalSection>

      <LegalSection id="gmail" title="Cómo usamos Gmail">
        <p>
          Cuando el envío está configurado con Gmail API, CONLAC-T autoriza una cuenta
          institucional con el permiso <code className="font-medium">gmail.send</code>, limitado
          al envío. El sistema comparte con Google la dirección del destinatario, el asunto y el
          contenido necesario para entregar códigos de seguridad, avisos de pedidos o
          notificaciones al equipo de atención.
        </p>
        <p>
          El uso de la información recibida de las API de Google se ajusta a la{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy">
            Política de Datos de Usuario de los Servicios de API de Google
          </a>
          , incluidos sus requisitos de Uso Limitado.
        </p>
      </LegalSection>

      <LegalSection id="cookies-y-conservacion" title="Cookies, protección y conservación">
        <p>
          El sitio utiliza una cookie de sesión para el acceso a la cuenta y almacenamiento en
          tu navegador para recordar el carrito. Las páginas que incorporan mapas o videos
          pueden cargar contenido de servicios como OpenStreetMap o YouTube, que aplican sus
          propias políticas.
        </p>
        <p>
          Los datos de pedidos, consultas y cuentas se guardan en los sistemas correspondientes
          con acceso limitado a las funciones autorizadas. El plazo de conservación depende de
          la finalidad y de las obligaciones legales aplicables. Puedes consultar el plazo
          correspondiente a tus datos por los canales de contacto.
        </p>
      </LegalSection>

      <LegalSection id="derechos" title="Cómo ejercer tus derechos">
        <p>
          En <Link href="/contacto">Contacto</Link> puedes solicitar acceso, rectificación,
          actualización, eliminación, oposición, portabilidad o suspensión del tratamiento
          cuando corresponda. También puedes retirar tu consentimiento para los tratamientos
          que se basen en él y ejercer los demás derechos que reconoce la ley ecuatoriana.
          Indícanos qué solicitud quieres realizar y un medio para responderte.
        </p>
        <p>
          Puedes presentar un reclamo ante la{" "}
          <a href="https://www.spdp.gob.ec/">Superintendencia de Protección de Datos Personales</a>{" "}
          de Ecuador.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
