import { useState } from 'react';
import { CycleRing } from '../components/CycleRing';
import { DaySheet } from '../components/DaySheet';
import type { AppData, ISODate } from '../types';
import {
  computeStats,
  getCycleStatus,
  isCombinedMethod,
  type CycleStatus,
} from '../utils/cycleCalculations';
import { formatIt } from '../utils/dates';
import { PHASE_INFO } from '../utils/labels';

function phaseCard({ phase, suppressedBy, lateBy }: CycleStatus) {
  const combined = suppressedBy && isCombinedMethod(suppressedBy.method);
  if (suppressedBy && phase === 'menstrual') {
    return combined
      ? {
          name: 'Sanguinamento da sospensione',
          description:
            'Con il contraccettivo ormonale che usi, questo flusso è un sanguinamento da sospensione, non una mestruazione che segue un’ovulazione.',
        }
      : {
          name: 'Sanguinamento con contraccettivo ormonale',
          description:
            'Il metodo che usi inibisce l’ovulazione: questo flusso non è una mestruazione che segue un’ovulazione e può essere irregolare.',
        };
  }
  if (suppressedBy) {
    return {
      name: 'Ovulazione inibita',
      description: `Con il contraccettivo ormonale non stimiamo fasi né finestra fertile. Il flusso atteso è ${combined ? 'un sanguinamento da sospensione' : 'legato agli ormoni e può essere irregolare'}. Per dubbi o dimenticanze, segui il foglietto illustrativo o senti il medico.`,
    };
  }
  if (phase) return PHASE_INFO[phase];
  return {
    name: lateBy > 0 ? 'In attesa del prossimo ciclo' : 'Fase non stimabile',
    description:
      'La data stimata è arrivata. Piccole variazioni sono comuni; se il ritardo ti preoccupa o c’è la possibilità di una gravidanza, fai un test o parlane con un medico. Se il ciclo è iniziato, registralo.',
  };
}

export function TodayPage({ data, today }: { data: AppData; today: ISODate }) {
  const [editing, setEditing] = useState(false);
  const status = getCycleStatus(data.cycles, data.contraceptives, today);
  const stats = computeStats(data.cycles);
  const card = status && phaseCard(status);
  const withdrawal = status?.suppressedBy && isCombinedMethod(status.suppressedBy.method);

  const record = (
    <button type="button" className="btn-primary w-full" onClick={() => setEditing(true)}>
      Registra oggi
    </button>
  );

  return (
    <>
      <header>
        <h1 className="first-letter:uppercase">{formatIt(today, 'EEEE d MMMM')}</h1>
      </header>

      {!status || !card ? (
        <>
          <section className="section">
            <h2>Iniziamo dal tuo ultimo ciclo</h2>
            <p>
              Scegli nel calendario il primo giorno. Se è iniziato oggi, usa “Registra oggi”.
            </p>
            <a className="btn-secondary w-full" href="#/calendario">Apri il calendario</a>
          </section>
          {record}
        </>
      ) : (
        <>
          <CycleRing data={data} status={status} today={today} label={card.name} />
          {record}

          <section className="section">
            <h2>{withdrawal ? 'Prossima sospensione stimata' : 'Prossimo ciclo stimato'}</h2>
            <p className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="text-2xl font-bold">{formatIt(status.nextStart, 'd MMMM')}</span>
              <span className="text-muted">
                {status.lateBy > 0
                  ? `atteso da ${status.lateBy} ${status.lateBy === 1 ? 'giorno' : 'giorni'}`
                  : status.daysUntilNext === 0
                    ? 'atteso per oggi'
                    : `tra ${status.daysUntilNext} ${status.daysUntilNext === 1 ? 'giorno' : 'giorni'}`}
              </span>
            </p>
            {status.fertility && status.lateBy === 0 && (
              <p className="border-l-4 border-fertile pl-3 text-sm">
                <strong>Finestra fertile stimata:</strong> {formatIt(status.fertility.fertileStart, 'd MMMM')} –{' '}
                {formatIt(status.fertility.fertileEnd, 'd MMMM')}. Ovulazione intorno al{' '}
                {formatIt(status.fertility.ovulation, 'd MMMM')}. Non usare queste date come
                contraccezione.
              </p>
            )}
            <p className="text-sm text-muted">
              {stats.cycle.samples
                ? `Basato sulla media di ${stats.cycle.samples} cicli (${stats.cycle.days} giorni).`
                : 'Stima basata su un ciclo standard di 28 giorni: servono almeno 4 inizi registrati per usare la tua media.'}
            </p>
          </section>

          <section className="section">
            <h2>Cosa significa</h2>
            <p>{card.description}</p>
          </section>
        </>
      )}

      {editing && <DaySheet date={today} today={today} data={data} onClose={() => setEditing(false)} />}
    </>
  );
}
