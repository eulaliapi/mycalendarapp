import { addDays, differenceInCalendarDays, format, isValid, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import type { ISODate } from '../types';

export const toISO = (date: Date): ISODate => format(date, 'yyyy-MM-dd');
export const fromISO = (iso: ISODate): Date => parseISO(iso);
export const shift = (iso: ISODate, days: number): ISODate => toISO(addDays(fromISO(iso), days));
/** Giorni di calendario da `from` a `to` (immune ai cambi di ora legale). */
export const daysBetween = (from: ISODate, to: ISODate): number =>
  differenceInCalendarDays(fromISO(to), fromISO(from));

export function isISODate(value: unknown): value is ISODate {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseISO(value);
  return isValid(date) && toISO(date) === value;
}

export const formatIt = (iso: ISODate, pattern = 'd MMMM yyyy'): string =>
  format(fromISO(iso), pattern, { locale: it });
