import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from 'date-fns';
import { it } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { DaySheet } from '../components/DaySheet';
import type { AppData, ISODate } from '../types';
import { getDayMarkers } from '../utils/cycleCalculations';
import { formatIt, fromISO, toISO } from '../utils/dates';
import { FLOW_LABELS } from '../utils/labels';

const WEEK = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'];

export function CalendarPage({ data, today }: { data: AppData; today: ISODate }) {
  const [month, setMonth] = useState(() => startOfMonth(fromISO(today)));
  const [selected, setSelected] = useState<ISODate | null>(null);

  const days = eachDayOfInterval({
    start: startOfWeek(month, { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  }).map(toISO);
  const markers = getDayMarkers(data.cycles, data.contraceptives, today, days[0]!, days.at(-1)!);
  const logs = new Map(data.dayLogs.map((d) => [d.date, d]));
  const arrow = 'grid size-12 place-items-center rounded-full border border-control bg-surface';

  return (
    <>
      <h1>Calendario</h1>
      <div className="flex items-center justify-between">
        <button type="button" className={arrow} onClick={() => setMonth(addMonths(month, -1))} aria-label="Mese precedente">
          <ChevronLeft aria-hidden />
        </button>
        <h2 aria-live="polite" className="first-letter:uppercase">{format(month, 'LLLL yyyy', { locale: it })}</h2>
        <button type="button" className={arrow} onClick={() => setMonth(addMonths(month, 1))} aria-label="Mese successivo">
          <ChevronRight aria-hidden />
        </button>
      </div>

      <div className="-mx-3 rounded-2xl bg-surface px-1 py-3">
        <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted" aria-hidden>
          {WEEK.map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-y-1">
          {days.map((date) => {
            const m = markers.get(date);
            const log = logs.get(date);
            const inMonth = fromISO(date).getMonth() === month.getMonth();
            const look = m?.period
              ? 'bg-period text-on-period'
              : m?.predictedPeriod
                ? 'border-2 border-dashed border-period bg-period-tint'
                : m?.ovulation
                  ? 'border-[3px] border-double border-fertile bg-fertile-tint'
                  : m?.fertile
                    ? 'bg-fertile-tint underline decoration-fertile decoration-2 underline-offset-4'
                    : '';
            const description = [
              formatIt(date, 'd MMMM'),
              date === today && 'oggi',
              m?.period && 'ciclo registrato',
              m?.predictedPeriod && 'ciclo previsto',
              m?.ovulation ? 'ovulazione stimata' : m?.fertile && 'giorno fertile stimato',
              log?.flow && `flusso ${FLOW_LABELS[log.flow].toLowerCase()}`,
              log?.note && 'con nota',
            ].filter(Boolean).join(', ');
            return (
              <button
                key={date}
                type="button"
                aria-label={description}
                onClick={() => setSelected(date)}
                className={`flex min-h-13 min-w-11 flex-col items-center justify-center rounded-full ${look} ${date === today ? 'font-bold ring-2 ring-ink ring-inset' : ''} ${inMonth ? '' : 'opacity-40'}`}
              >
                <span>{Number(date.slice(8))}</span>
                <span className="flex h-2 items-center gap-0.5" aria-hidden>
                  {log?.flow && Array.from({ length: { light: 1, medium: 2, heavy: 3 }[log.flow] }, (_, i) => (
                    <span key={i} className="size-1.5 rounded-full bg-current" />
                  ))}
                  {log?.note && <span className="h-0.5 w-2 bg-current" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-2 text-sm" aria-label="Legenda">
        {[
          ['bg-period', 'Ciclo registrato'],
          ['border-2 border-dashed border-period bg-period-tint', 'Ciclo previsto'],
          ['border-b-2 border-fertile bg-fertile-tint', 'Fertile (stima)'],
          ['border-[3px] border-double border-fertile bg-fertile-tint', 'Ovulazione (stima)'],
        ].map(([style, label]) => (
          <li key={label} className="flex items-center gap-2">
            <span className={`size-5 shrink-0 rounded-full ${style}`} aria-hidden /> {label}
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">
        Tocca un giorno per registrare o modificare. I pallini indicano l’intensità del flusso, la
        lineetta una nota. Se non indichi la fine di un ciclo, si assume la durata media. Le stime non sono un metodo contraccettivo.
      </p>

      {selected && <DaySheet date={selected} today={today} data={data} onClose={() => setSelected(null)} />}
    </>
  );
}
