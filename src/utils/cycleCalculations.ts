/**
 * Logica pura per medie, fasi e finestre stimate.
 * Sono stime statistiche indicative: non vanno mai usate come contraccezione.
 */
import type { Contraceptive, ContraceptiveMethod, Cycle, ISODate, Phase } from '../types';
import { daysBetween, shift } from './dates';

export const DEFAULT_CYCLE_LENGTH = 28;
export const DEFAULT_PERIOD_LENGTH = 5;
export const LUTEAL_LENGTH = 14;
export const MIN_SAMPLES = 3;
export const MAX_SAMPLES = 6;
/** Intervalli fuori da questo range sono probabilmente registrazioni mancanti o doppie. */
export const VALID_CYCLE_RANGE = { min: 15, max: 60 } as const;
export const VALID_PERIOD_RANGE = { min: 1, max: 10 } as const;
/** Durata massima registrabile per un singolo flusso. */
export const MAX_RECORDABLE_PERIOD = 20;

export interface Average {
  days: number;
  /** Numero di cicli usati; 0 se si usa il valore standard. */
  samples: number;
}

export interface CycleStats {
  cycle: Average;
  period: Average;
}

export interface FertilityEstimate {
  ovulation: ISODate;
  fertileStart: ISODate;
  fertileEnd: ISODate;
}

export interface CycleStatus {
  /** Ultimo inizio registrato fino a oggi. */
  lastStart: ISODate;
  cycleDay: number;
  /** `null` se la fase non è stimabile (ritardo o ovulazione inibita). */
  phase: Phase | null;
  nextStart: ISODate;
  daysUntilNext: number;
  /** Giorni trascorsi dalla data prevista, quando il nuovo ciclo non è registrato. */
  lateBy: number;
  /** `null` quando l'ovulazione è inibita. */
  fertility: FertilityEstimate | null;
  suppressedBy: Contraceptive | null;
}

export interface DayMarker {
  period: boolean;
  predictedPeriod: boolean;
  fertile: boolean;
  ovulation: boolean;
}

const sortByStart = (cycles: Cycle[]): Cycle[] =>
  [...cycles].sort((a, b) => a.startDate.localeCompare(b.startDate));

function average(values: number[], fallback: number): Average {
  const recent = values.slice(-MAX_SAMPLES);
  if (recent.length < MIN_SAMPLES) return { days: fallback, samples: 0 };
  const sum = recent.reduce((total, v) => total + v, 0);
  return { days: Math.round(sum / recent.length), samples: recent.length };
}

const within = (value: number, range: { min: number; max: number }) =>
  value >= range.min && value <= range.max;

export function computeStats(cycles: Cycle[]): CycleStats {
  const sorted = sortByStart(cycles);
  const cycleLengths = sorted
    .slice(1)
    .map((c, i) => daysBetween(sorted[i]!.startDate, c.startDate))
    .filter((n) => within(n, VALID_CYCLE_RANGE));
  const periodLengths = sorted
    .filter((c) => c.endDate)
    .map((c) => daysBetween(c.startDate, c.endDate!) + 1)
    .filter((n) => within(n, VALID_PERIOD_RANGE));
  return {
    cycle: average(cycleLengths, DEFAULT_CYCLE_LENGTH),
    period: average(periodLengths, DEFAULT_PERIOD_LENGTH),
  };
}

export function fertilityFor(nextStart: ISODate): FertilityEstimate {
  const ovulation = shift(nextStart, -LUTEAL_LENGTH);
  return { ovulation, fertileStart: shift(ovulation, -5), fertileEnd: shift(ovulation, 1) };
}

/** Valore proposto per "inibisce l'ovulazione"; la persona può sempre modificarlo. */
export function inhibitsOvulationByDefault(method: ContraceptiveMethod): boolean {
  return ['pill_combined', 'ring', 'patch', 'implant', 'injection'].includes(method);
}

/** Vero per i metodi combinati, in cui il flusso è un sanguinamento da sospensione. */
export const isCombinedMethod = (method: ContraceptiveMethod): boolean =>
  method === 'pill_combined' || method === 'ring' || method === 'patch';

export function activeSuppressor(
  contraceptives: Contraceptive[],
  date: ISODate,
): Contraceptive | null {
  const active = contraceptives.filter(
    (c) => c.inhibitsOvulation && c.startDate <= date && (!c.endDate || date <= c.endDate),
  );
  return active.find((c) => isCombinedMethod(c.method)) ?? active[0] ?? null;
}

const periodEnd = (cycle: Cycle, periodDays: number): ISODate =>
  cycle.endDate ?? shift(cycle.startDate, periodDays - 1);

export function getCycleStatus(
  cycles: Cycle[],
  contraceptives: Contraceptive[],
  today: ISODate,
): CycleStatus | null {
  const past = sortByStart(cycles).filter((c) => c.startDate <= today);
  const last = past.at(-1);
  if (!last) return null;

  const stats = computeStats(past);
  const nextStart = shift(last.startDate, stats.cycle.days);
  const suppressedBy = activeSuppressor(contraceptives, today);
  const fertility = suppressedBy ? null : fertilityFor(nextStart);
  const lateBy = Math.max(0, daysBetween(nextStart, today));

  let phase: Phase | null = null;
  if (today <= periodEnd(last, stats.period.days)) {
    phase = 'menstrual';
  } else if (fertility && today < nextStart) {
    const { ovulation } = fertility;
    if (today < shift(ovulation, -1)) phase = 'follicular';
    else if (today <= shift(ovulation, 1)) phase = 'ovulation';
    else phase = 'luteal';
  }

  return {
    lastStart: last.startDate,
    cycleDay: daysBetween(last.startDate, today) + 1,
    phase,
    nextStart,
    daysUntilNext: Math.max(0, daysBetween(today, nextStart)),
    lateBy,
    fertility,
    suppressedBy,
  };
}

/**
 * Indicatori per il calendario nell'intervallo richiesto.
 * Per i cicli già conclusi le stime usano il vero inizio successivo.
 * Se il ciclo è in ritardo non vengono proiettati cicli futuri.
 */
export function getDayMarkers(
  cycles: Cycle[],
  contraceptives: Contraceptive[],
  today: ISODate,
  from: ISODate,
  to: ISODate,
): Map<ISODate, DayMarker> {
  const markers = new Map<ISODate, DayMarker>();
  const mark = (date: ISODate, key: keyof DayMarker) => {
    if (date < from || date > to) return;
    const marker = markers.get(date) ?? {
      period: false,
      predictedPeriod: false,
      fertile: false,
      ovulation: false,
    };
    marker[key] = true;
    markers.set(date, marker);
  };
  const markRange = (start: ISODate, end: ISODate, key: keyof DayMarker) => {
    for (let d = start; d <= end; d = shift(d, 1)) mark(d, key);
  };
  const markFertility = (nextStart: ISODate) => {
    const f = fertilityFor(nextStart);
    for (let d = f.fertileStart; d <= f.fertileEnd; d = shift(d, 1)) {
      if (activeSuppressor(contraceptives, d)) continue;
      mark(d, 'fertile');
      if (d === f.ovulation) mark(d, 'ovulation');
    }
  };

  const sorted = sortByStart(cycles);
  const stats = computeStats(sorted.filter((c) => c.startDate <= today));

  sorted.forEach((cycle, i) => {
    // Senza data di fine si assume la durata media; i giorni futuri sono solo previsti.
    const end = periodEnd(cycle, stats.period.days);
    markRange(cycle.startDate, end < today ? end : today, 'period');
    if (end > today) markRange(shift(today, 1), end, 'predictedPeriod');
    const next = sorted[i + 1];
    if (next && within(daysBetween(cycle.startDate, next.startDate), VALID_CYCLE_RANGE)) {
      markFertility(next.startDate);
    }
  });

  const last = sorted.at(-1);
  if (!last) return markers;
  let start = shift(last.startDate, stats.cycle.days);
  if (start < today) return markers;

  markFertility(start);
  while (start <= to) {
    markRange(start, shift(start, stats.period.days - 1), 'predictedPeriod');
    start = shift(start, stats.cycle.days);
    markFertility(start);
  }
  return markers;
}

/** Ciclo il cui flusso registrato (o presunto) include la data. */
export function findCycleAt(cycles: Cycle[], date: ISODate): Cycle | undefined {
  const { period } = computeStats(cycles);
  return sortByStart(cycles)
    .reverse()
    .find((c) => c.startDate <= date && date <= periodEnd(c, period.days));
}

/** Restituisce un messaggio di errore, oppure `null` se il ciclo è registrabile. */
export function validateCycle(candidate: Cycle, cycles: Cycle[], today: ISODate): string | null {
  const { startDate, endDate } = candidate;
  if (startDate > today) return 'La data di inizio non può essere nel futuro.';
  if (endDate) {
    if (endDate < startDate) return 'La fine non può precedere l’inizio.';
    if (endDate > today) return 'La data di fine non può essere nel futuro.';
    if (daysBetween(startDate, endDate) + 1 > MAX_RECORDABLE_PERIOD) {
      return `Il flusso non può durare più di ${MAX_RECORDABLE_PERIOD} giorni: controlla le date.`;
    }
  }
  const end = endDate ?? startDate;
  const overlaps = cycles.some(
    (c) => c.id !== candidate.id && startDate <= (c.endDate ?? c.startDate) && c.startDate <= end,
  );
  return overlaps ? 'Queste date si sovrappongono a un altro ciclo già registrato.' : null;
}
