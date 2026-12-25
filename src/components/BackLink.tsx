import { ChevronLeft } from 'lucide-react';

/** Ritorno alla pagina superiore: l'app installata su iPhone non ha un tasto indietro. */
export function BackLink() {
  return (
    <a href="#/altro" className="-ml-2 inline-flex min-h-11 items-center gap-1 pr-3 font-semibold text-primary">
      <ChevronLeft aria-hidden /> Altro
    </a>
  );
}
