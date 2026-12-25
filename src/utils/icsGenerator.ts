/** Generazione di file iCalendar (RFC 5545), interamente sul dispositivo. */
import type { Recurrence, Reminder } from '../types';

const CRLF = '\r\n';
const EVENT_MINUTES = 15;

export function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '');
}

/** Spezza le righe oltre 75 ottetti UTF-8 senza dividere i caratteri (§3.1). */
export function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    // Le righe di continuazione iniziano con uno spazio, che conta nel limite.
    const limit = parts.length === 0 ? 75 : 74;
    if (size + bytes > limit) {
      parts.push(current);
      current = '';
      size = 0;
    }
    current += char;
    size += bytes;
  }
  parts.push(current);
  return parts.join(`${CRLF} `);
}

/** Orario "floating": le 20:00 restano le 20:00 anche cambiando fuso. */
const formatLocal = (dateTime: string): string => `${dateTime.replace(/[-:]/g, '')}00`;

const formatUtc = (date: Date): string =>
  date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function buildRRule(recurrence: Recurrence, dateTime: string): string | null {
  if (recurrence === 'none') return null;
  if (recurrence === 'daily') return 'FREQ=DAILY';
  if (recurrence === 'weekly') return 'FREQ=WEEKLY';
  const day = Number(dateTime.slice(8, 10));
  if (day <= 28) return 'FREQ=MONTHLY';
  // Giorni 29–31: nei mesi più corti usa l'ultimo disponibile invece di saltare il mese.
  const days = Array.from({ length: day - 27 }, (_, i) => 28 + i);
  return `FREQ=MONTHLY;BYMONTHDAY=${days.join(',')};BYSETPOS=-1`;
}

export function generateIcs(reminder: Reminder, now: Date = new Date()): string {
  const title = escapeText(reminder.title);
  const rrule = buildRRule(reminder.recurrence, reminder.dateTime);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ciclo//Diario privato//IT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${reminder.id}@ciclo.local`,
    `DTSTAMP:${formatUtc(now)}`,
    `DTSTART:${formatLocal(reminder.dateTime)}`,
    `DURATION:PT${EVENT_MINUTES}M`,
    `SUMMARY:${title}`,
    ...(reminder.notes ? [`DESCRIPTION:${escapeText(reminder.notes)}`] : []),
    ...(rrule ? [`RRULE:${rrule}`] : []),
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${title}`,
    'TRIGGER:PT0S',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(foldLine).join(CRLF) + CRLF;
}

export function icsFileName(title: string): string {
  const slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `${slug || 'promemoria'}.ics`;
}
