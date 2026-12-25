/** Backup JSON ed esportazione dello storico in CSV/XLSX. Funzioni pure. */
import {
  CONTRACEPTIVE_METHODS,
  FLOW_LEVELS,
  RECURRENCES,
  type AppData,
  type Contraceptive,
  type Cycle,
  type DayLog,
  type Reminder,
} from '../types';
import { daysBetween, formatIt, isISODate, shift } from './dates';
import { FLOW_LABELS, METHOD_LABELS } from './labels';

export const BACKUP_APP = 'ciclo';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export function serializeBackup(data: AppData, now: Date = new Date()): string {
  return JSON.stringify(
    { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data },
    null,
    2,
  );
}

export class BackupError extends Error {}

type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 100;
const isText = (v: unknown): v is string => typeof v === 'string' && v.length <= 5000;
const optional = (v: unknown, check: (x: unknown) => boolean) => v === undefined || check(v);
const oneOf = (list: readonly string[], v: unknown) => typeof v === 'string' && list.includes(v);

/** Copia solo i campi noti e definiti, scartando tutto il resto. */
function pick<T>(source: Raw, keys: (keyof T & string)[]): T {
  return Object.fromEntries(
    keys.filter((k) => source[k] !== undefined).map((k) => [k, source[k]]),
  ) as T;
}

function parseList<T>(
  value: unknown,
  label: string,
  isValid: (item: Raw) => boolean,
  keys: (keyof T & string)[],
  unique: (keyof T & string)[],
): T[] {
  if (!Array.isArray(value)) throw new BackupError(`Nel file manca l’elenco “${label}”.`);
  const seen = unique.map(() => new Set<unknown>());
  return value.map((item, i) => {
    if (!isObject(item) || !isValid(item)) {
      throw new BackupError(`Dato non valido in “${label}”, elemento ${i + 1}.`);
    }
    unique.forEach((key, k) => {
      if (seen[k]!.has(item[key])) throw new BackupError(`Elementi duplicati in “${label}”.`);
      seen[k]!.add(item[key]);
    });
    return pick<T>(item, keys);
  });
}

const isLocalDateTime = (v: unknown): boolean =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(v) &&
  isISODate(v.slice(0, 10));

const endsAfterStart = (item: Raw) =>
  item.endDate === undefined ||
  (isISODate(item.endDate) && item.endDate >= (item.startDate as string));

export function parseBackup(text: string): AppData {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new BackupError('Il file non è un JSON leggibile.');
  }
  if (!isObject(json) || json.app !== BACKUP_APP || !isObject(json.data)) {
    throw new BackupError('Questo file non è un backup di Ciclo.');
  }
  if (json.version !== BACKUP_VERSION) {
    throw new BackupError('Versione del backup non supportata da questa app.');
  }
  const data = json.data;
  return {
    cycles: parseList<Cycle>(
      data.cycles,
      'cicli',
      (c) => isId(c.id) && isISODate(c.startDate) && endsAfterStart(c),
      ['id', 'startDate', 'endDate'],
      ['id', 'startDate'],
    ),
    dayLogs: parseList<DayLog>(
      data.dayLogs,
      'diario',
      (d) =>
        isISODate(d.date) &&
        optional(d.flow, (v) => oneOf(FLOW_LEVELS, v)) &&
        optional(d.note, isText),
      ['date', 'flow', 'note'],
      ['date'],
    ),
    contraceptives: parseList<Contraceptive>(
      data.contraceptives,
      'contraccettivi',
      (c) =>
        isId(c.id) &&
        oneOf(CONTRACEPTIVE_METHODS, c.method) &&
        isISODate(c.startDate) &&
        endsAfterStart(c) &&
        typeof c.inhibitsOvulation === 'boolean' &&
        optional(c.name, isText) &&
        optional(c.notes, isText),
      ['id', 'method', 'name', 'startDate', 'endDate', 'inhibitsOvulation', 'notes'],
      ['id'],
    ),
    reminders: parseList<Reminder>(
      data.reminders,
      'promemoria',
      (r) =>
        isId(r.id) &&
        /^[\w-]+$/.test(r.id as string) &&
        isText(r.title) &&
        isLocalDateTime(r.dateTime) &&
        oneOf(RECURRENCES, r.recurrence) &&
        optional(r.notes, isText),
      ['id', 'title', 'dateTime', 'recurrence', 'notes'],
      ['id'],
    ),
  };
}

export type Row = Record<string, string | number>;

const sorted = <T>(list: T[], key: (item: T) => string) =>
  [...list].sort((a, b) => key(a).localeCompare(key(b)));

export function cycleRows(cycles: Cycle[]): Row[] {
  const list = sorted(cycles, (c) => c.startDate);
  return list.map((c, i) => {
    const next = list[i + 1];
    return {
      Inizio: c.startDate,
      Fine: c.endDate ?? '',
      'Giorni di flusso': c.endDate ? daysBetween(c.startDate, c.endDate) + 1 : '',
      'Durata ciclo (giorni)': next ? daysBetween(c.startDate, next.startDate) : '',
    };
  });
}

export function dayRows({ cycles, dayLogs }: AppData): Row[] {
  const dates = new Set(dayLogs.map((d) => d.date));
  for (const c of cycles) {
    for (let d = c.startDate; d <= (c.endDate ?? c.startDate); d = shift(d, 1)) dates.add(d);
  }
  const logs = new Map(dayLogs.map((d) => [d.date, d]));
  return [...dates].sort().map((date) => {
    const log = logs.get(date);
    return {
      Data: date,
      'Inizio ciclo': cycles.some((c) => c.startDate === date) ? 'sì' : '',
      'Fine ciclo': cycles.some((c) => c.endDate === date) ? 'sì' : '',
      Flusso: log?.flow ? FLOW_LABELS[log.flow] : '',
      Note: log?.note ?? '',
    };
  });
}

export function contraceptiveRows(list: Contraceptive[]): Row[] {
  return sorted(list, (c) => c.startDate).map((c) => ({
    Metodo: METHOD_LABELS[c.method],
    Nome: c.name ?? '',
    'Dal': formatIt(c.startDate, 'dd/MM/yyyy'),
    'Al': c.endDate ? formatIt(c.endDate, 'dd/MM/yyyy') : '',
    'Inibisce ovulazione': c.inhibitsOvulation ? 'sì' : 'no',
    Note: c.notes ?? '',
  }));
}

/** Impedisce che un foglio di calcolo interpreti il testo come formula. */
const neutralize = (value: string) => (/^[=+\-@\t\r]/.test(value) ? `'${value}` : value);

/** CSV con `;` e BOM, leggibile direttamente da Excel in italiano. */
export function toCsv(rows: Row[], headers: string[]): string {
  const cell = (v: string | number) => `"${neutralize(String(v)).replace(/"/g, '""')}"`;
  const lines = [headers, ...rows.map((r) => headers.map((h) => r[h] ?? ''))];
  return '\ufeff' + lines.map((l) => l.map(cell).join(';')).join('\r\n') + '\r\n';
}

export const DAY_HEADERS = ['Data', 'Inizio ciclo', 'Fine ciclo', 'Flusso', 'Note'];

export async function toXlsx(data: AppData): Promise<ArrayBuffer> {
  const XLSX = await import('xlsx');
  const book = XLSX.utils.book_new();
  const add = (name: string, rows: Row[]) =>
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), name);
  add('Cicli', cycleRows(data.cycles));
  add('Diario', dayRows(data));
  add('Contraccettivi', contraceptiveRows(data.contraceptives));
  return XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
}
