import { useLiveQuery } from 'dexie-react-hooks';
import { BottomNav } from './components/BottomNav';
import { Onboarding } from './components/Onboarding';
import { hasAcceptedOnboarding, loadData } from './db/repository';
import { useRoute } from './hooks/useRoute';
import { useToday } from './hooks/useToday';
import { AboutPage } from './pages/AboutPage';
import { CalendarPage } from './pages/CalendarPage';
import { ContraceptivesPage } from './pages/ContraceptivesPage';
import { DataPage } from './pages/DataPage';
import { MorePage } from './pages/MorePage';
import { RemindersPage } from './pages/RemindersPage';
import { TodayPage } from './pages/TodayPage';

export function App() {
  const route = useRoute();
  const today = useToday();
  const accepted = useLiveQuery(hasAcceptedOnboarding);
  const data = useLiveQuery(loadData);

  if (accepted === undefined || !data) return <p className="p-6" role="status">Caricamento…</p>;
  if (!accepted) return <Onboarding />;

  const props = { data, today };
  const page = {
    oggi: <TodayPage {...props} />,
    calendario: <CalendarPage {...props} />,
    promemoria: <RemindersPage {...props} />,
    metodo: <ContraceptivesPage {...props} />,
    altro: <MorePage />,
    dati: <DataPage {...props} />,
    info: <AboutPage />,
  }[route];

  return (
    <>
      <main className="mx-auto max-w-lg space-y-4 px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {page}
      </main>
      <BottomNav route={route} />
    </>
  );
}
