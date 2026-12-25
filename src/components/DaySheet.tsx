import { ChevronDown } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { deleteCycle, newId, saveCycle, saveDayLog } from '../db/repository';
import { FLOW_LEVELS, type AppData, type Cycle, type ISODate } from '../types';
import { findCycleAt, MAX_RECORDABLE_PERIOD, VALID_CYCLE_RANGE } from '../utils/cycleCalculations';
import { daysBetween, formatIt } from '../utils/dates';
import { FLOW_LABELS } from '../utils/labels';
import { ConfirmSheet } from './ConfirmSheet';
import { Notice } from './Notice';
import { Sheet } from './Sheet';

/** Registrazione e modifica di un singolo giorno. */
export function DaySheet({ date, today, data, onClose }: {
  date: ISODate;
  today: ISODate;
  data: AppData;
  onClose: () => void;
}) {
  const log = data.dayLogs.find((d) => d.date === date);
  const containing = findCycleAt(data.cycles, date);
  const previous = [...data.cycles].reverse().find((c) => c.startDate <= date);
  // Ciclo che questo giorno può chiudere: quello che lo contiene o il precedente vicino.
  const closable =
    containing ??
    (previous && !previous.endDate && daysBetween(previous.startDate, date) < MAX_RECORDABLE_PERIOD
      ? previous
      : undefined);

  const [flow, setFlow] = useState(log?.flow);
  const [note, setNote] = useState(log?.note ?? '');
  const [message, setMessage] = useState({ text: '', error: false });
  const [confirm, setConfirm] = useState<'near' | 'delete' | null>(null);
  const isFuture = date > today;

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      setMessage({ text: done, error: false });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Salvataggio non riuscito.', error: true });
    }
  };

  const startHere = () => {
    setConfirm(null);
    void run(() => saveCycle({ id: newId(), startDate: date }, today), 'Inizio del ciclo registrato.');
  };

  const onStart = () => {
    const near = data.cycles.some(
      (c) => Math.abs(daysBetween(c.startDate, date)) < VALID_CYCLE_RANGE.min,
    );
    if (near) setConfirm('near');
    else startHere();
  };

  return (
    <Sheet title={formatIt(date, 'EEEE d MMMM')} onClose={onClose}>
      <div className="space-y-4">
        <Notice message={message.text} error={message.error} />

        {!isFuture && (
          <div className="grid gap-2">
            {!containing && (
              <button type="button" className="btn-primary" onClick={onStart}>
                Il ciclo è iniziato questo giorno
              </button>
            )}
            {closable && closable.endDate !== date && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => void run(() => saveCycle({ ...closable, endDate: date }, today), 'Fine del ciclo registrata.')}
              >
                Il ciclo è finito questo giorno
              </button>
            )}
          </div>
        )}

        {closable && (
          <CycleEditor
            key={`${closable.id}-${closable.startDate}-${closable.endDate}`}
            cycle={closable}
            today={today}
            onSave={(next) => void run(() => saveCycle(next, today), 'Date aggiornate.')}
            onDelete={() => setConfirm('delete')}
          />
        )}

        <form
          className="panel space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => saveDayLog({ date, flow, note }), 'Diario salvato.');
          }}
        >
          {!isFuture && (
            <fieldset>
              <legend className="label mb-1">Intensità del flusso</legend>
              <div className="grid grid-cols-3 gap-2">
                {FLOW_LEVELS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={flow === level}
                    className={`${flow === level ? 'btn-primary' : 'btn-secondary'} px-1 text-sm`}
                    onClick={() => setFlow(flow === level ? undefined : level)}
                  >
                    {FLOW_LABELS[level]}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <label className="label">
            Note
            <textarea className="field" rows={3} maxLength={5000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Come ti senti?" />
          </label>
          <button type="submit" className="btn-primary w-full">Salva diario</button>
        </form>
      </div>

      {confirm === 'near' && (
        <ConfirmSheet
          title="Un altro ciclo è molto vicino"
          message="C’è già un inizio registrato a meno di 15 giorni da questa data. Se è lo stesso ciclo, annulla e modifica le date esistenti."
          confirmLabel="Registra un nuovo ciclo"
          onConfirm={startHere}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm === 'delete' && closable && (
        <ConfirmSheet
          title="Eliminare il ciclo?"
          message={`Il ciclo iniziato il ${formatIt(closable.startDate)} verrà eliminato. Le note del diario restano.`}
          confirmLabel="Elimina"
          onConfirm={() => {
            setConfirm(null);
            void run(() => deleteCycle(closable.id), 'Ciclo eliminato.');
          }}
          onCancel={() => setConfirm(null)}
        />
      )}
    </Sheet>
  );
}

function CycleEditor({ cycle, today, onSave, onDelete }: {
  cycle: Cycle;
  today: ISODate;
  onSave: (cycle: Cycle) => void;
  onDelete: () => void;
}) {
  const [start, setStart] = useState(cycle.startDate);
  const [end, setEnd] = useState(cycle.endDate ?? '');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave({ id: cycle.id, startDate: start, endDate: end || undefined });
  };
  return (
    <details className="panel group">
      <summary className="flex min-h-11 items-center justify-between gap-2 font-semibold">
        Modifica il ciclo del {formatIt(cycle.startDate, 'd MMMM')}
        <ChevronDown aria-hidden className="shrink-0 group-open:rotate-180" />
      </summary>
      <form className="space-y-3 pt-2" onSubmit={submit}>
        <label className="label">
          Inizio
          <input type="date" className="field" required max={today} value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className="label">
          Fine (facoltativa)
          <input type="date" className="field" min={start} max={today} value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <button type="submit" className="btn-secondary w-full">Salva date</button>
        <button type="button" className="btn-danger w-full" onClick={onDelete}>Elimina ciclo</button>
      </form>
    </details>
  );
}
