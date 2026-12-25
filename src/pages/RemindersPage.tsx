import { CalendarPlus, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { Sheet } from '../components/Sheet';
import { deleteReminder, newId, saveReminder } from '../db/repository';
import { RECURRENCES, type AppData, type ISODate, type Recurrence, type Reminder } from '../types';
import { downloadFile } from '../utils/download';
import { formatIt, shift } from '../utils/dates';
import { generateIcs, icsFileName } from '../utils/icsGenerator';
import { RECURRENCE_LABELS } from '../utils/labels';

type Draft = Omit<Reminder, 'id'> & { id?: string };

const presets = (today: ISODate): { label: string; draft: Draft }[] => [
  { label: 'Pillola, ogni giorno', draft: { title: 'Pillola', dateTime: `${today}T20:00`, recurrence: 'daily' } },
  { label: 'Visita ginecologica', draft: { title: 'Visita ginecologica', dateTime: `${shift(today, 7)}T09:00`, recurrence: 'none' } },
  { label: 'Cambio anello o spirale', draft: { title: 'Cambio anello', dateTime: `${shift(today, 21)}T20:00`, recurrence: 'none' } },
];

const exportIcs = (r: Reminder) =>
  downloadFile(icsFileName(r.title), generateIcs(r), 'text/calendar;charset=utf-8');

export function RemindersPage({ data, today }: { data: AppData; today: ISODate }) {
  const [editing, setEditing] = useState<Draft | null>(null);

  return (
    <>
      <h1>Promemoria</h1>
      <p className="text-sm text-muted">
        L’app non invia notifiche: aggiungi il promemoria al calendario del telefono. Attenzione:
        Google Calendar, iCloud e simili salvano l’evento sui loro server, quindi scegli un titolo
        che non riveli nulla che vuoi tenere per te. Google può ignorare l’avviso incluso nel file e
        usare le tue notifiche predefinite.
      </p>

      {data.reminders.length === 0 && <p className="section text-muted">Nessun promemoria.</p>}
      <ul className={data.reminders.length ? 'list' : 'hidden'}>
        {data.reminders.map((r) => (
          <li key={r.id} className="p-4">
            <h2 className="break-words">{r.title}</h2>
            <p className="text-muted">
              {formatIt(r.dateTime.slice(0, 10))} alle {r.dateTime.slice(11)}, {RECURRENCE_LABELS[r.recurrence].toLowerCase()}
            </p>
            {r.notes && <p className="mt-1 text-sm whitespace-pre-wrap">{r.notes}</p>}
            <button type="button" className="btn-primary mt-3 w-full" onClick={() => exportIcs(r)}>
              <CalendarPlus size={20} aria-hidden /> Aggiungi al calendario (.ics)
            </button>
            <button type="button" className="btn-secondary mt-2 w-full" onClick={() => setEditing(r)}>
              Modifica
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className="btn-primary w-full"
        onClick={() => setEditing({ title: '', dateTime: `${today}T20:00`, recurrence: 'none' })}
      >
        <Plus size={20} aria-hidden /> Nuovo promemoria
      </button>
      <section className="section">
        <h2>Modelli rapidi</h2>
        <div className="grid gap-2">
          {presets(today).map((p) => (
            <button key={p.label} type="button" className="btn-secondary" onClick={() => setEditing(p.draft)}>
              {p.label}
            </button>
          ))}
        </div>
      </section>

      {editing && <Form draft={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function Form({ draft, onClose }: { draft: Draft; onClose: () => void }) {
  const [title, setTitle] = useState(draft.title);
  const [dateTime, setDateTime] = useState(draft.dateTime);
  const [recurrence, setRecurrence] = useState<Recurrence>(draft.recurrence);
  const [notes, setNotes] = useState(draft.notes ?? '');
  const [confirm, setConfirm] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dateTime) return;
    await saveReminder({
      id: draft.id ?? newId(),
      title: title.trim(),
      dateTime: dateTime.slice(0, 16),
      recurrence,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <Sheet title={draft.id ? 'Modifica promemoria' : 'Nuovo promemoria'} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => void submit(e)}>
        <label className="label">
          Titolo
          <input className="field" required pattern=".*\S.*" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="label">
          Data e ora
          <input type="datetime-local" className="field" required value={dateTime} onChange={(e) => setDateTime(e.target.value)} />
        </label>
        <label className="label">
          Ripetizione
          <select className="field" value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)}>
            {RECURRENCES.map((r) => <option key={r} value={r}>{RECURRENCE_LABELS[r]}</option>)}
          </select>
        </label>
        <label className="label">
          Note (incluse nel file .ics)
          <textarea className="field" rows={2} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <button type="submit" className="btn-primary w-full">Salva</button>
        {draft.id && (
          <button type="button" className="btn-danger w-full" onClick={() => setConfirm(true)}>Elimina</button>
        )}
      </form>
      {confirm && draft.id && (
        <ConfirmSheet
          title="Eliminare il promemoria?"
          message="Se l’hai già aggiunto al calendario del telefono, dovrai eliminarlo anche lì."
          confirmLabel="Elimina"
          onConfirm={() => void deleteReminder(draft.id!).then(onClose)}
          onCancel={() => setConfirm(false)}
        />
      )}
    </Sheet>
  );
}
