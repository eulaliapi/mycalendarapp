import { describe, expect, it } from 'vitest';
import type { Reminder } from '../types';
import { buildRRule, escapeText, foldLine, generateIcs, icsFileName } from './icsGenerator';

const base: Reminder = {
  id: 'abc-123',
  title: 'Pillola',
  dateTime: '2027-01-15T20:00',
  recurrence: 'daily',
};
const now = new Date('2026-12-25T10:30:00.000Z');
const unfold = (ics: string) => ics.replace(/\r\n /g, '');

describe('formato .ics', () => {
  const ics = generateIcs(base, now);

  it('usa CRLF e ha la struttura RFC 5545', () => {
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    const lines = ics.trimEnd().split('\r\n');
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines.at(-1)).toBe('END:VCALENDAR');
    for (const required of [
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:abc-123@ciclo.local',
      'DTSTAMP:20261225T103000Z',
      'DTSTART:20270115T200000',
      'SUMMARY:Pillola',
      'RRULE:FREQ=DAILY',
      'BEGIN:VALARM',
      'END:VEVENT',
    ]) {
      expect(lines).toContain(required);
    }
  });

  it('esegue l’escape del testo e impedisce l’iniezione di proprietà', () => {
    expect(escapeText('a, b; c\\d\ne')).toBe('a\\, b\\; c\\\\d\\ne');
    const out = generateIcs({ ...base, notes: 'x\r\nEND:VEVENT' }, now);
    expect(out).toContain('DESCRIPTION:x\\nEND:VEVENT');
  });

  it('spezza le righe lunghe a 75 ottetti senza rompere caratteri', () => {
    const title = 'Visita ginecologica però 🌸 '.repeat(8);
    const out = generateIcs({ ...base, title }, now);
    for (const line of out.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(unfold(out)).toContain(`SUMMARY:${title}`);
    expect(foldLine('breve')).toBe('breve');
  });
});

describe('ricorrenze', () => {
  it('gestisce none, daily, weekly, monthly', () => {
    expect(buildRRule('none', base.dateTime)).toBeNull();
    expect(generateIcs({ ...base, recurrence: 'none' }, now)).not.toContain('RRULE');
    expect(buildRRule('daily', base.dateTime)).toBe('FREQ=DAILY');
    expect(buildRRule('weekly', base.dateTime)).toBe('FREQ=WEEKLY');
    expect(buildRRule('monthly', base.dateTime)).toBe('FREQ=MONTHLY');
  });

  it('mensile nei giorni 29–31 non salta i mesi corti', () => {
    expect(buildRRule('monthly', '2027-01-31T09:00')).toBe(
      'FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1',
    );
    expect(buildRRule('monthly', '2028-02-29T09:00')).toBe(
      'FREQ=MONTHLY;BYMONTHDAY=28,29;BYSETPOS=-1',
    );
  });
});

describe('nome file', () => {
  it('è sicuro e leggibile', () => {
    expect(icsFileName('Visita però / 2027')).toBe('visita-pero-2027.ics');
    expect(icsFileName('🌸')).toBe('promemoria.ics');
  });
});
