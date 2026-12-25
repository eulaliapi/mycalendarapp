/** Unico punto di accesso alla persistenza. */
import type { AppData, Contraceptive, Cycle, DayLog, ISODate, Reminder } from '../types';
import { validateCycle } from '../utils/cycleCalculations';
import { shift } from '../utils/dates';
import { db } from './schema';

export const newId = (): string =>
  // randomUUID richiede HTTPS o localhost; il ripiego serve per le prove in rete locale.
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

export async function loadData(): Promise<AppData> {
  return db.transaction('r', [db.cycles, db.dayLogs, db.contraceptives, db.reminders], async () => ({
    cycles: await db.cycles.orderBy('startDate').toArray(),
    dayLogs: await db.dayLogs.toArray(),
    contraceptives: await db.contraceptives.orderBy('startDate').toArray(),
    reminders: await db.reminders.orderBy('dateTime').toArray(),
  }));
}

export async function saveCycle(cycle: Cycle, today: ISODate): Promise<void> {
  await db.transaction('rw', db.cycles, async () => {
    const error = validateCycle(cycle, await db.cycles.toArray(), today);
    if (error) throw new Error(error);
    await db.cycles.put(cycle);
  });
}

export const deleteCycle = (id: string) => db.cycles.delete(id);

export async function saveDayLog(log: DayLog): Promise<void> {
  const note = log.note?.trim();
  if (!log.flow && !note) await db.dayLogs.delete(log.date);
  else await db.dayLogs.put({ date: log.date, flow: log.flow, note: note || undefined });
}

export async function saveContraceptive(item: Contraceptive, closeOthers: boolean): Promise<void> {
  await db.transaction('rw', db.contraceptives, async () => {
    if (closeOthers) {
      await db.contraceptives
        .filter((c) => c.id !== item.id && !c.endDate && c.startDate < item.startDate)
        .modify({ endDate: shift(item.startDate, -1) });
    }
    await db.contraceptives.put(item);
  });
}

export const deleteContraceptive = (id: string) => db.contraceptives.delete(id);
export const saveReminder = (reminder: Reminder) => db.reminders.put(reminder);
export const deleteReminder = (id: string) => db.reminders.delete(id);

/** Sostituisce tutti i dati in un'unica transazione: se fallisce, non cambia nulla. */
export async function replaceAllData(data: AppData): Promise<void> {
  await db.transaction('rw', [db.cycles, db.dayLogs, db.contraceptives, db.reminders], async () => {
    await Promise.all([
      db.cycles.clear(),
      db.dayLogs.clear(),
      db.contraceptives.clear(),
      db.reminders.clear(),
    ]);
    await db.cycles.bulkAdd(data.cycles);
    await db.dayLogs.bulkAdd(data.dayLogs);
    await db.contraceptives.bulkAdd(data.contraceptives);
    await db.reminders.bulkAdd(data.reminders);
  });
}

export async function deleteAllData(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()));
  });
}

export const hasAcceptedOnboarding = async () =>
  Boolean(await db.settings.get('onboardingAcceptedAt'));

export async function acceptOnboarding(): Promise<void> {
  await db.settings.put({ key: 'onboardingAcceptedAt', value: new Date().toISOString() });
  // Chiede al browser di non eliminare i dati quando lo spazio scarseggia.
  await navigator.storage?.persist?.().catch(() => false);
}
