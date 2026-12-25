import { Bell, CalendarDays, Menu, ShieldPlus, Sun } from 'lucide-react';
import type { Route } from '../hooks/useRoute';

const ITEMS = [
  { route: 'oggi', label: 'Oggi', Icon: Sun },
  { route: 'calendario', label: 'Calendario', Icon: CalendarDays },
  { route: 'promemoria', label: 'Promemoria', Icon: Bell },
  { route: 'metodo', label: 'Metodo', Icon: ShieldPlus },
  { route: 'altro', label: 'Altro', Icon: Menu },
] as const;

export function BottomNav({ route }: { route: Route }) {
  const current = route === 'dati' || route === 'info' ? 'altro' : route;
  return (
    <nav
      aria-label="Navigazione principale"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {ITEMS.map(({ route: target, label, Icon }) => {
          const active = current === target;
          return (
            <li key={target}>
              <a
                href={`#/${target}`}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs ${active ? 'font-bold text-primary' : 'text-muted'}`}
              >
                <span className={`rounded-full px-4 py-1 ${active ? 'bg-tint' : ''}`}>
                  <Icon size={22} aria-hidden />
                </span>
                {label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
