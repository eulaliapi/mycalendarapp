import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { Sheet } from '../components/Sheet';
import { deleteContraceptive, newId, saveContraceptive } from '../db/repository';
import { CONTRACEPTIVE_METHODS, type AppData, type Contraceptive, type ContraceptiveMethod, type ISODate } from '../types';
import { inhibitsOvulationByDefault } from '../utils/cycleCalculations';
import { formatIt } from '../utils/dates';
import { METHOD_LABELS } from '../utils/labels';

export function ContraceptivesPage({ data, today }: { data: AppData; today: ISODate }) {
  const [editing, setEditing] = useState<Contraceptive | 'new' | null>(null);
  const list = [...data.contraceptives].reverse();

  return (
    <>
      <h1>Contraccettivo</h1>
      <p>Indica il metodo che usi: serve ad adattare le stime. Se non ne usi, lascia vuoto.</p>

      {list.length === 0 && <p className="section text-muted">Nessun metodo registrato.</p>}
      <ul className={list.length ? 'list' : 'hidden'}>
        {list.map((c) => (
          <li key={c.id} className="p-4">
            <h2>{METHOD_LABELS[c.method]}{c.name ? ` (${c.name})` : ''}</h2>
            <p className="text-muted">
              Dal {formatIt(c.startDate)}{c.endDate ? ` al ${formatIt(c.endDate)}` : ''}
            </p>
            <p className="text-sm font-semibold">
              {c.endDate && c.endDate < today ? 'Terminato' : c.startDate > today ? 'Programmato' : 'In uso'}
              {c.inhibitsOvulation ? ', inibisce l’ovulazione' : ''}
            </p>
            {c.notes && <p className="mt-1 text-sm whitespace-pre-wrap">{c.notes}</p>}
            <button type="button" className="btn-secondary mt-3 w-full" onClick={() => setEditing(c)}>
              Modifica
            </button>
          </li>
        ))}
      </ul>

      <button type="button" className="btn-primary w-full" onClick={() => setEditing('new')}>
        <Plus size={20} aria-hidden /> Aggiungi metodo
      </button>
      {editing && (
        <Form
          item={editing === 'new' ? undefined : editing}
          hasOpen={data.contraceptives.some((c) => !c.endDate)}
          today={today}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function Form({ item, hasOpen, today, onClose }: {
  item?: Contraceptive;
  hasOpen: boolean;
  today: ISODate;
  onClose: () => void;
}) {
  const [method, setMethod] = useState<ContraceptiveMethod>(item?.method ?? 'pill_combined');
  const [inhibits, setInhibits] = useState(item?.inhibitsOvulation ?? true);
  const [name, setName] = useState(item?.name ?? '');
  const [start, setStart] = useState(item?.startDate ?? today);
  const [end, setEnd] = useState(item?.endDate ?? '');
  const [notes, setNotes] = useState(item?.notes ?? '');
  const [closeOthers, setCloseOthers] = useState(true);
  const [confirm, setConfirm] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await saveContraceptive(
      {
        id: item?.id ?? newId(),
        method,
        name: name.trim() || undefined,
        startDate: start,
        endDate: end || undefined,
        inhibitsOvulation: inhibits,
        notes: notes.trim() || undefined,
      },
      !item && hasOpen && closeOthers,
    );
    onClose();
  };

  return (
    <Sheet title={item ? 'Modifica metodo' : 'Nuovo metodo'} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => void submit(e)}>
        <label className="label">
          Metodo
          <select
            className="field"
            value={method}
            onChange={(e) => {
              const next = e.target.value as ContraceptiveMethod;
              setMethod(next);
              setInhibits(inhibitsOvulationByDefault(next));
            }}
          >
            {CONTRACEPTIVE_METHODS.map((m) => <option key={m} value={m}>{METHOD_LABELS[m]}</option>)}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={inhibits} onChange={(e) => setInhibits(e.target.checked)} />
          <span>
            <strong className="block">Inibisce l’ovulazione</strong>
            Nasconde finestra fertile e fasi ovulatoria e luteale. Il valore proposto è indicativo:
            controlla il foglietto illustrativo o chiedi al medico (ad esempio per la pillola solo
            progestinica).
          </span>
        </label>
        <label className="label">
          Nome (facoltativo)
          <input className="field" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="label">
          Data di inizio o ultimo cambio
          <input type="date" className="field" required value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className="label">
          Data di fine (lascia vuoto se lo usi ancora)
          <input type="date" className="field" min={start} value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <label className="label">
          Note
          <textarea className="field" rows={3} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        {!item && hasOpen && (
          <label className="check">
            <input type="checkbox" checked={closeOthers} onChange={(e) => setCloseOthers(e.target.checked)} />
            Segna come terminato il metodo che usavo prima
          </label>
        )}
        <button type="submit" className="btn-primary w-full">Salva</button>
        {item && (
          <button type="button" className="btn-danger w-full" onClick={() => setConfirm(true)}>Elimina</button>
        )}
      </form>
      {confirm && item && (
        <ConfirmSheet
          title="Eliminare il metodo?"
          message="Questa voce verrà rimossa dallo storico."
          confirmLabel="Elimina"
          onConfirm={() => void deleteContraceptive(item.id).then(onClose)}
          onCancel={() => setConfirm(false)}
        />
      )}
    </Sheet>
  );
}
