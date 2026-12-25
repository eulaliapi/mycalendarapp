import { Download, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { BackLink } from '../components/BackLink';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { Notice } from '../components/Notice';
import { deleteAllData, loadData, replaceAllData } from '../db/repository';
import type { AppData, ISODate } from '../types';
import { downloadFile } from '../utils/download';
import {
  BackupError,
  DAY_HEADERS,
  dayRows,
  MAX_BACKUP_BYTES,
  parseBackup,
  serializeBackup,
  toCsv,
  toXlsx,
} from '../utils/exportImport';

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function DataPage({ data, today }: { data: AppData; today: ISODate }) {
  const [message, setMessage] = useState({ text: '', error: false });
  const [pending, setPending] = useState<AppData | null>(null);
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);

  const run = async (action: () => Promise<unknown>, done: string) => {
    setMessage({ text: '', error: false });
    try {
      await action();
      setMessage({ text: done, error: false });
    } catch (error) {
      console.error(error);
      setMessage({ text: 'Operazione non riuscita. I dati salvati non sono stati modificati.', error: true });
    }
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setMessage({ text: '', error: false });
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new BackupError('Il file è troppo grande per essere un backup.');
      setPending(parseBackup(await file.text()));
    } catch (error) {
      setMessage({ text: error instanceof BackupError ? error.message : 'Impossibile leggere il file.', error: true });
    }
    input.value = '';
  };

  return (
    <>
      <BackLink />
      <h1>I tuoi dati</h1>
      <p>
        Tutto resta su questo dispositivo. Se cancelli i dati del browser, disinstalli l’app o perdi
        il telefono, si perdono: fai un backup ogni tanto.
      </p>
      <p className="rounded-2xl bg-tint p-4 text-sm">
        I file esportati <strong>non sono cifrati</strong>: chiunque li apra può leggerli.
        Conservali in un posto sicuro. Su iPhone, aggiungi l’app alla schermata Home prima di
        iniziare: Safari può cancellare i dati dei siti non usati, e l’app installata ha un archivio
        separato.
      </p>
      <Notice message={message.text} error={message.error} />

      <section className="section">
        <h2>Backup completo</h2>
        <button
          type="button"
          className="btn-primary w-full"
          onClick={() => void run(async () => downloadFile(`ciclo-backup-${today}.json`, serializeBackup(await loadData()), 'application/json'), 'Backup creato: controlla i download.')}
        >
          <Download size={20} aria-hidden /> Esporta backup .json
        </button>
        <label className="btn-secondary relative w-full focus-within:outline-3 focus-within:outline-primary">
          <Upload size={20} aria-hidden /> Importa backup .json
          <input type="file" accept=".json,application/json" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => void onFile(e)} />
        </label>
      </section>

      <section className="section">
        <h2>Storico leggibile</h2>
        <p className="text-sm text-muted">Per consultarlo o mostrarlo al medico. Non si può reimportare.</p>
        <button
          type="button"
          className="btn-secondary w-full"
          onClick={() => void run(async () => downloadFile(`ciclo-storico-${today}.csv`, toCsv(dayRows(data), DAY_HEADERS), 'text/csv;charset=utf-8'), 'File CSV creato.')}
        >
          Esporta diario .csv
        </button>
        <button
          type="button"
          className="btn-secondary w-full"
          onClick={() => void run(async () => downloadFile(`ciclo-storico-${today}.xlsx`, await toXlsx(data), XLSX_TYPE), 'File Excel creato.')}
        >
          Esporta storico .xlsx
        </button>
      </section>

      <section className="section">
        <h2>Zona delicata</h2>
        <button type="button" className="btn-danger w-full" onClick={() => setDeleteStep(1)}>
          <Trash2 size={20} aria-hidden /> Cancella tutti i dati
        </button>
      </section>

      {pending && (
        <ConfirmSheet
          title="Sostituire i dati attuali?"
          message={`Il backup contiene ${pending.cycles.length} cicli, ${pending.dayLogs.length} giorni di diario, ${pending.contraceptives.length} metodi e ${pending.reminders.length} promemoria. Tutti i dati presenti ora verranno sovrascritti.`}
          confirmLabel="Sovrascrivi e ripristina"
          onConfirm={() => {
            setPending(null);
            void run(() => replaceAllData(pending), 'Backup ripristinato.');
          }}
          onCancel={() => setPending(null)}
        />
      )}
      {deleteStep === 1 && (
        <ConfirmSheet
          key="first"
          title="Cancellare tutto?"
          message="Cicli, diario, metodi e promemoria verranno eliminati da questo dispositivo. Ti consigliamo di esportare prima un backup."
          confirmLabel="Continua"
          onConfirm={() => setDeleteStep(2)}
          onCancel={() => setDeleteStep(0)}
        />
      )}
      {deleteStep === 2 && (
        <ConfirmSheet
          key="second"
          title="Ultima conferma"
          message="L’operazione non si può annullare. I file già esportati e gli eventi nel calendario restano dove sono."
          confirmLabel="Sì, cancella definitivamente"
          onConfirm={() => {
            setDeleteStep(0);
            void run(async () => {
              await deleteAllData();
              location.hash = '#/oggi';
            }, 'Dati cancellati.');
          }}
          onCancel={() => setDeleteStep(0)}
        />
      )}
    </>
  );
}
