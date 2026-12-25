import { describe, expect, it } from 'vitest';
import type { AppData } from '../types';
import { BackupError, parseBackup, serializeBackup, toCsv } from './exportImport';

const data: AppData = {
  cycles: [{ id: 'c1', startDate: '2026-03-01', endDate: '2026-03-05' }],
  dayLogs: [{ date: '2026-03-01', flow: 'medium', note: 'ok' }],
  contraceptives: [
    { id: 'm1', method: 'ring', startDate: '2026-01-01', inhibitsOvulation: true },
  ],
  reminders: [{ id: 'r1', title: 'Anello', dateTime: '2026-04-01T20:00', recurrence: 'monthly' }],
};

const tampered = (change: (json: any) => void) => {
  const json = JSON.parse(serializeBackup(data));
  change(json);
  return JSON.stringify(json);
};

describe('backup', () => {
  it('esporta e reimporta senza perdite', () => {
    expect(parseBackup(serializeBackup(data))).toEqual(data);
  });

  it('scarta i campi sconosciuti', () => {
    const parsed = parseBackup(tampered((j) => (j.data.cycles[0].extra = 1)));
    expect(parsed.cycles[0]).not.toHaveProperty('extra');
  });

  it.each([
    ['testo non JSON', 'ciao'],
    ['altra app', tampered((j) => (j.app = 'altro'))],
    ['versione futura', tampered((j) => (j.version = 2))],
    ['elenco mancante', tampered((j) => delete j.data.reminders)],
    ['data inesistente', tampered((j) => (j.data.cycles[0].startDate = '2027-02-29'))],
    ['flusso ignoto', tampered((j) => (j.data.dayLogs[0].flow = 'x'))],
    ['duplicati', tampered((j) => j.data.cycles.push(j.data.cycles[0]))],
  ])('rifiuta: %s', (_, text) => {
    expect(() => parseBackup(text)).toThrow(BackupError);
  });
});

describe('CSV', () => {
  it('neutralizza le formule e raddoppia le virgolette', () => {
    const csv = toCsv([{ Note: '=1+1' }, { Note: 'a "b"' }], ['Note']);
    expect(csv).toContain(`"'=1+1"`);
    expect(csv).toContain('"a ""b"""');
  });
});
