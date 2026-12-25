import { describe, expect, it } from 'vitest';
import type { Contraceptive, Cycle } from '../types';
import {
  computeStats,
  fertilityFor,
  findCycleAt,
  getCycleStatus,
  getDayMarkers,
  inhibitsOvulationByDefault,
  validateCycle,
} from './cycleCalculations';
import { daysBetween, isISODate, shift } from './dates';

const cycle = (startDate: string, endDate?: string): Cycle => ({ id: startDate, startDate, endDate });

/** Crea cicli a partire da un inizio e dagli intervalli in giorni. */
function series(first: string, gaps: number[], flow = 5): Cycle[] {
  const starts = gaps.reduce<string[]>((list, g) => [...list, shift(list.at(-1)!, g)], [first]);
  return starts.map((s) => cycle(s, shift(s, flow - 1)));
}

const pill: Contraceptive = {
  id: 'p',
  method: 'pill_combined',
  startDate: '2026-01-01',
  inhibitsOvulation: true,
};

describe('medie', () => {
  it('usa i valori standard senza dati o con meno di 3 cicli validi', () => {
    for (const list of [[], series('2026-01-01', [35, 35], 7).slice(0, 2)]) {
      expect(computeStats(list)).toEqual({
        cycle: { days: 28, samples: 0 },
        period: { days: 5, samples: 0 },
      });
    }
  });

  it('media cicli irregolari e arrotonda', () => {
    const stats = computeStats(series('2026-01-01', [26, 33, 29, 31]));
    expect(stats.cycle).toEqual({ days: 30, samples: 4 }); // 29,75
  });

  it('considera solo gli ultimi 6 cicli', () => {
    const stats = computeStats(series('2025-01-01', [45, 45, 28, 28, 28, 28, 28, 28]));
    expect(stats.cycle).toEqual({ days: 28, samples: 6 });
  });

  it('scarta intervalli anomali (registrazioni mancanti o doppie)', () => {
    const stats = computeStats(series('2025-01-01', [30, 90, 8, 30, 30]));
    expect(stats.cycle).toEqual({ days: 30, samples: 3 });
  });

  it('non dipende dall’ordine di inserimento', () => {
    const list = series('2026-01-01', [27, 29, 31]);
    expect(computeStats([...list].reverse())).toEqual(computeStats(list));
  });

  it('calcola la durata media del flusso', () => {
    expect(computeStats(series('2026-01-01', [28, 28], 6)).period).toEqual({ days: 6, samples: 3 });
  });
});

describe('date e anni bisestili', () => {
  it('attraversa il 29 febbraio', () => {
    expect(shift('2028-02-15', 28)).toBe('2028-03-14');
    expect(shift('2027-02-15', 28)).toBe('2027-03-15');
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
  });

  it('non si sposta con l’ora legale', () => {
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
    expect(shift('2027-10-30', 2)).toBe('2027-11-01');
  });

  it('rifiuta date inesistenti', () => {
    expect(isISODate('2028-02-29')).toBe(true);
    expect(isISODate('2027-02-29')).toBe(false);
  });

  it('stima il ciclo successivo in un anno bisestile', () => {
    const status = getCycleStatus([cycle('2028-02-10')], [], '2028-02-11')!;
    expect(status.nextStart).toBe('2028-03-09');
    expect(status.fertility?.ovulation).toBe('2028-02-24');
  });
});

describe('fasi', () => {
  const cycles = [cycle('2026-03-01', '2026-03-05')];
  const on = (day: string) => getCycleStatus(cycles, [], day)!;

  it('calcola ovulazione e finestra fertile', () => {
    expect(fertilityFor('2026-03-29')).toEqual({
      ovulation: '2026-03-15',
      fertileStart: '2026-03-10',
      fertileEnd: '2026-03-16',
    });
  });

  it.each([
    ['2026-03-01', 1, 'menstrual'],
    ['2026-03-05', 5, 'menstrual'],
    ['2026-03-06', 6, 'follicular'],
    ['2026-03-13', 13, 'follicular'],
    ['2026-03-14', 14, 'ovulation'],
    ['2026-03-16', 16, 'ovulation'],
    ['2026-03-17', 17, 'luteal'],
    ['2026-03-28', 28, 'luteal'],
  ])('%s è il giorno %i, fase %s', (date, day, phase) => {
    expect(on(date)).toMatchObject({ cycleDay: day, phase });
  });

  it('segnala il ritardo senza inventare una fase', () => {
    expect(on('2026-04-01')).toMatchObject({ phase: null, lateBy: 3, daysUntilNext: 0 });
  });

  it('senza registrazioni non c’è stato', () => {
    expect(getCycleStatus([], [], '2026-03-01')).toBeNull();
  });
});

describe('contraccettivo ormonale', () => {
  const cycles = [cycle('2026-03-01', '2026-03-05')];

  it('nasconde finestra fertile, ovulazione e fase luteale', () => {
    for (const day of ['2026-03-10', '2026-03-15', '2026-03-22']) {
      const status = getCycleStatus(cycles, [pill], day)!;
      expect(status.fertility).toBeNull();
      expect(status.phase).toBeNull();
      expect(status.suppressedBy).toBe(pill);
    }
    const markers = getDayMarkers(cycles, [pill], '2026-03-10', '2026-03-01', '2026-05-31');
    expect([...markers.values()].some((m) => m.fertile || m.ovulation)).toBe(false);
  });

  it('mantiene il flusso e la data stimata', () => {
    expect(getCycleStatus(cycles, [pill], '2026-03-02')).toMatchObject({
      phase: 'menstrual',
      nextStart: '2026-03-29',
    });
  });

  it('ignora metodi terminati, futuri o che non inibiscono', () => {
    for (const method of [
      { ...pill, endDate: '2026-02-01' },
      { ...pill, startDate: '2026-06-01' },
      { ...pill, method: 'iud_copper' as const, inhibitsOvulation: false },
    ]) {
      expect(getCycleStatus(cycles, [method], '2026-03-10')!.fertility).not.toBeNull();
    }
  });

  it('propone il valore predefinito in base al metodo', () => {
    expect(inhibitsOvulationByDefault('ring')).toBe(true);
    expect(inhibitsOvulationByDefault('iud_hormonal')).toBe(false);
    expect(inhibitsOvulationByDefault('iud_copper')).toBe(false);
  });
});

describe('calendario', () => {
  const cycles = [cycle('2026-03-01', '2026-03-05')];

  it('segna flusso registrato, previsto e finestra fertile', () => {
    const m = getDayMarkers(cycles, [], '2026-03-10', '2026-03-01', '2026-04-30');
    expect(m.get('2026-03-05')?.period).toBe(true);
    expect(m.get('2026-03-06')).toBeUndefined();
    expect(m.get('2026-03-15')).toMatchObject({ fertile: true, ovulation: true });
    expect(m.get('2026-03-29')?.predictedPeriod).toBe(true);
    expect(m.get('2026-04-26')?.predictedPeriod).toBe(true);
  });

  it('mostra come previsti i giorni futuri di un ciclo ancora aperto', () => {
    const m = getDayMarkers([cycle('2026-03-01')], [], '2026-03-02', '2026-03-01', '2026-03-10');
    expect(m.get('2026-03-02')).toMatchObject({ period: true, predictedPeriod: false });
    expect(m.get('2026-03-03')).toMatchObject({ period: false, predictedPeriod: true });
  });

  it('non prevede cicli futuri se è in ritardo', () => {
    const m = getDayMarkers(cycles, [], '2026-04-10', '2026-03-01', '2026-06-30');
    expect([...m.values()].some((v) => v.predictedPeriod)).toBe(false);
  });

  it('per i cicli passati usa il vero inizio successivo', () => {
    const list = [cycle('2026-03-01'), cycle('2026-04-05')];
    const m = getDayMarkers(list, [], '2026-04-06', '2026-03-01', '2026-03-31');
    expect(m.get('2026-03-22')?.ovulation).toBe(true);
  });

  it('trova il ciclo che contiene una data', () => {
    expect(findCycleAt(cycles, '2026-03-04')?.id).toBe('2026-03-01');
    expect(findCycleAt(cycles, '2026-03-06')).toBeUndefined();
  });
});

describe('validazione dei cicli', () => {
  const existing = [cycle('2026-03-01', '2026-03-05')];
  const check = (c: Cycle) => validateCycle(c, existing, '2026-04-10');

  it('accetta un ciclo corretto e la modifica di sé stesso', () => {
    expect(check(cycle('2026-04-01', '2026-04-04'))).toBeNull();
    expect(check({ ...existing[0]!, endDate: '2026-03-06' })).toBeNull();
  });

  it.each([
    [cycle('2026-04-11')],
    [cycle('2026-04-05', '2026-04-11')],
    [cycle('2026-04-05', '2026-04-04')],
    [cycle('2026-03-10', '2026-04-05')],
    [cycle('2026-03-04')],
    [cycle('2026-02-25', '2026-03-02')],
  ])('rifiuta %o', (candidate) => {
    expect(check(candidate)).toEqual(expect.any(String));
  });
});
