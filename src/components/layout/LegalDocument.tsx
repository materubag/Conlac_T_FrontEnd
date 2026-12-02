import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";

interface LegalDocumentProps {
  title: string;
  intro: string;
  children: ReactNode;
}

export function LegalDocument({ title, intro, children }: LegalDocumentProps) {
  return (
    <Container className="py-12 sm:py-16">
      <article aria-labelledby="legal-title" className="mx-auto max-w-3xl">
        <header className="space-y-4 border-b border-border pb-7">
          <h1 id="legal-title" className="text-balance font-headline text-3xl font-bold tracking-tight text-primary sm:text-4xl">
            {title}
          </h1>
          <p className="text-base leading-7 text-neutral-muted">{intro}</p>
        </header>
        <div className="mt-8 space-y-8 text-base leading-7 text-neutral [&_a]:rounded-sm [&_a]:font-medium [&_a]:text-primary! [&_a]:underline! [&_a]:underline-offset-4 [&_a:hover]:text-primary-hover! [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-primary">
          {children}
        </div>
      </article>
    </Container>
  );
}

interface LegalSectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

export function LegalSection({ id, title, children }: LegalSectionProps) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="scroll-mt-24 text-balance font-headline text-xl font-semibold text-primary sm:text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}
