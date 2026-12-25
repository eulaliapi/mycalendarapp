import { ChevronRight, Database, Info } from 'lucide-react';

const LINKS = [
  { href: '#/dati', label: 'I tuoi dati', hint: 'Backup, esportazione, cancellazione', Icon: Database },
  { href: '#/info', label: 'Informazioni e Privacy', hint: 'Cosa fa l’app e cosa non fa', Icon: Info },
];

export function MorePage() {
  return (
    <>
      <h1>Altro</h1>
      <ul className="list">
        {LINKS.map(({ href, label, hint, Icon }) => (
          <li key={href}>
            <a href={href} className="flex min-h-16 items-center gap-3 p-4 active:bg-tint">
              <Icon aria-hidden className="shrink-0 text-primary" />
              <span className="flex-1">
                <span className="block font-semibold">{label}</span>
                <span className="text-sm text-muted">{hint}</span>
              </span>
              <ChevronRight aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
