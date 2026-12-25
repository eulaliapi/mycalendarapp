/** Data di calendario locale, formato `yyyy-MM-dd`. */
export type ISODate = string;
/** Data e ora locali (senza fuso), formato `yyyy-MM-dd'T'HH:mm`. */
export type LocalDateTime = string;

export const FLOW_LEVELS = ['light', 'medium', 'heavy'] as const;
export type FlowLevel = (typeof FLOW_LEVELS)[number];

export interface Cycle {
  id: string;
  startDate: ISODate;
  /** Ultimo giorno di flusso (incluso). */
  endDate?: ISODate;
}

export interface DayLog {
  date: ISODate;
  flow?: FlowLevel;
  note?: string;
}

export const CONTRACEPTIVE_METHODS = [
  'pill_combined',
  'pill_progestin',
  'ring',
  'patch',
  'iud_hormonal',
  'iud_copper',
  'implant',
  'injection',
  'other',
] as const;
export type ContraceptiveMethod = (typeof CONTRACEPTIVE_METHODS)[number];

export interface Contraceptive {
  id: string;
  method: ContraceptiveMethod;
  name?: string;
  /** Data di inizio o dell'ultimo cambio. */
  startDate: ISODate;
  /** Assente se il metodo è ancora in uso. */
  endDate?: ISODate;
  /** Se vero, le stime di ovulazione e fertilità vengono nascoste. */
  inhibitsOvulation: boolean;
  notes?: string;
}

export const RECURRENCES = ['none', 'daily', 'weekly', 'monthly'] as const;
export type Recurrence = (typeof RECURRENCES)[number];

export interface Reminder {
  id: string;
  title: string;
  dateTime: LocalDateTime;
  recurrence: Recurrence;
  notes?: string;
}

export interface AppData {
  cycles: Cycle[];
  dayLogs: DayLog[];
  contraceptives: Contraceptive[];
  reminders: Reminder[];
}

export type Phase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';
