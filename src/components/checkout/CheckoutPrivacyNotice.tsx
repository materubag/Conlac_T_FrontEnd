import Link from "next/link";
import { ShieldCheckIcon } from "@/components/ui/Icons";

export function CheckoutPrivacyNotice() {
  return (
    <section
      aria-labelledby="checkout-privacy-title"
      className="rounded-xl border border-border bg-background p-4 text-sm"
    >
      <div className="flex items-start gap-3">
        <ShieldCheckIcon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0 space-y-2">
          <h3 id="checkout-privacy-title" className="font-semibold text-primary">
            Tus datos y tu pedido
          </h3>
          <p id="checkout-privacy-purpose" className="text-neutral-muted">
            CONLAC-T utiliza tu nombre, cédula o RUC, teléfono y los datos de entrega
            para gestionar tu compra, verificar el pago y coordinar la entrega o el retiro.
            El correo electrónico es opcional. Este pedido no te suscribe a publicidad.
          </p>
          <p className="text-neutral-muted">
            Consulta quién recibe tus datos, su conservación y cómo ejercer tus derechos en la{" "}
            <Link
              href="/privacidad#datos-y-finalidades"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-sm font-semibold text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Política de privacidad (se abre en otra pestaña)
            </Link>
            .
          </p>
          <div className="border-t border-border pt-3">
            <label htmlFor="checkout-privacy-read" className="flex cursor-pointer items-start gap-3 text-primary">
              <input
                id="checkout-privacy-read"
                type="checkbox"
                aria-describedby="checkout-privacy-optional"
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              />
              <span>He leído la información sobre el uso de mis datos para este pedido (opcional).</span>
            </label>
            <p id="checkout-privacy-optional" className="mt-2 text-xs text-neutral-muted">
              Puedes comprar sin marcar esta casilla. No es una autorización para otros usos de tus datos.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
