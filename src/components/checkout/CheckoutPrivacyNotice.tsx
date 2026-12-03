import Link from "next/link";

export function CheckoutPrivacyNotice() {
  return (
    <section
      aria-label="Privacidad de los datos del pedido"
      className="space-y-3 border-t border-border pt-4 text-sm"
    >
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
      <div>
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
    </section>
  );
}
