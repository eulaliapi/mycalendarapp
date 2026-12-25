import type { AppData, ISODate } from '../types';
import { getDayMarkers, type CycleStatus, type DayMarker } from '../utils/cycleCalculations';
import { daysBetween, shift } from '../utils/dates';

const SIZE = 320;
const CENTER = SIZE / 2;
const RADIUS = 138;

/** Un pallino per giorno. Le forme (pieno, vuoto, anello) distinguono anche senza colore. */
function Bead({ marker, r }: { marker?: DayMarker; r: number }) {
  if (marker?.period) return <circle r={r} className="fill-period" />;
  if (marker?.predictedPeriod) {
    return <circle r={r - 1} className="fill-period-tint stroke-period" strokeWidth={2} />;
  }
  if (marker?.fertile) {
    return (
      <>
        <circle r={r - 1.25} className="fill-fertile-tint stroke-fertile" strokeWidth={2.5} />
        {marker.ovulation && <circle r={r * 0.4} className="fill-fertile" />}
      </>
    );
  }
  return <circle r={r * 0.55} className="fill-control" opacity={0.55} />;
}

export function CycleRing({ data, status, today, label }: {
  data: AppData;
  status: CycleStatus;
  today: ISODate;
  label: string;
}) {
  const length = daysBetween(status.lastStart, status.nextStart);
  const markers = getDayMarkers(
    data.cycles,
    data.contraceptives,
    today,
    status.lastStart,
    shift(status.nextStart, -1),
  );
  const r = Math.min(10, ((2 * Math.PI * RADIUS) / length) * 0.38);
  const used = [...markers.values()];
  const legend = [
    { show: true, name: 'Flusso', marker: { period: true } },
    { show: used.some((m) => m.fertile), name: 'Fertile', marker: { fertile: true } },
    { show: used.some((m) => m.ovulation), name: 'Ovulazione', marker: { fertile: true, ovulation: true } },
  ].filter((item) => item.show);

  return (
    <figure>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`Giorno ${status.cycleDay} di un ciclo stimato di ${length}. ${label}.`}
        className="mx-auto block w-full max-w-80"
      >
        {Array.from({ length }, (_, i) => {
          const angle = (i / length) * 2 * Math.PI - Math.PI / 2;
          const date = shift(status.lastStart, i);
          return (
            <g key={date} transform={`translate(${CENTER + RADIUS * Math.cos(angle)} ${CENTER + RADIUS * Math.sin(angle)})`}>
              {date === today && <circle r={r + 5} className="fill-none stroke-ink" strokeWidth={3} />}
              <Bead marker={markers.get(date) as DayMarker | undefined} r={r} />
            </g>
          );
        })}
        <g aria-hidden className="fill-ink" textAnchor="middle">
          <text x={CENTER} y={CENTER - 42} className="fill-muted text-[17px]">Giorno</text>
          <text x={CENTER} y={CENTER + 36} className="text-[88px] font-bold tabular-nums">{status.cycleDay}</text>
          <text x={CENTER} y={CENTER + 66} className="fill-muted text-[17px]">di circa {length}</text>
        </g>
      </svg>
      <figcaption className="mt-3">
        <p className="text-center text-2xl font-bold text-balance">{label}</p>
        <ul className="mt-2 flex flex-wrap justify-center gap-x-4 text-sm text-muted">
          {legend.map((item) => (
            <li key={item.name} className="flex items-center gap-1.5">
              <svg viewBox="-9 -9 18 18" className="size-3.5" aria-hidden>
                <Bead marker={{ period: false, predictedPeriod: false, fertile: false, ovulation: false, ...item.marker }} r={8.5} />
              </svg>
              {item.name}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
