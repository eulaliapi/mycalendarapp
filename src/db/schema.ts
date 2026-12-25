import Dexie, { type EntityTable } from 'dexie';
import type { Contraceptive, Cycle, DayLog, Reminder } from '../types';

export interface Setting {
  key: 'onboardingAcceptedAt';
  value: string;
}

export const db = new Dexie('ciclo') as Dexie & {
  cycles: EntityTable<Cycle, 'id'>;
  dayLogs: EntityTable<DayLog, 'date'>;
  contraceptives: EntityTable<Contraceptive, 'id'>;
  reminders: EntityTable<Reminder, 'id'>;
  settings: EntityTable<Setting, 'key'>;
};

// Non modificare una versione già pubblicata: aggiungerne una nuova con la migrazione.
db.version(1).stores({
  cycles: 'id, &startDate',
  dayLogs: 'date',
  contraceptives: 'id, startDate',
  reminders: 'id, dateTime',
  settings: 'key',
});
