import type { ContraceptiveMethod, FlowLevel, Phase, Recurrence } from '../types';

export const FLOW_LABELS: Record<FlowLevel, string> = {
  light: 'Leggero',
  medium: 'Medio',
  heavy: 'Abbondante',
};

export const METHOD_LABELS: Record<ContraceptiveMethod, string> = {
  pill_combined: 'Pillola combinata',
  pill_progestin: 'Pillola solo progestinica',
  ring: 'Anello vaginale',
  patch: 'Cerotto',
  iud_hormonal: 'Spirale ormonale',
  iud_copper: 'Spirale al rame',
  implant: 'Impianto sottocutaneo',
  injection: 'Iniezione',
  other: 'Altro',
};

export const RECURRENCE_LABELS: Record<Recurrence, string> = {
  none: 'Una volta',
  daily: 'Ogni giorno',
  weekly: 'Ogni settimana',
  monthly: 'Ogni mese',
};

export const PHASE_INFO: Record<Phase, { name: string; description: string }> = {
  menstrual: {
    name: 'Fase mestruale',
    description:
      'L’utero elimina il rivestimento interno. Sono comuni crampi, stanchezza e mal di schiena: riposo e calore possono aiutare. Se il dolore è molto forte o il flusso insolitamente abbondante, parlane con un medico.',
  },
  follicular: {
    name: 'Fase follicolare',
    description:
      'Dopo il flusso gli estrogeni risalgono, i follicoli maturano e il rivestimento dell’utero si ricostruisce. Diverse persone sentono più energia.',
  },
  ovulation: {
    name: 'Ovulazione (stimata)',
    description:
      'Un ovaio rilascia un ovocita. Il muco cervicale può diventare più fluido ed elastico e a volte si avverte un lieve fastidio da un lato. La data è solo una stima e può spostarsi.',
  },
  luteal: {
    name: 'Fase luteale',
    description:
      'Prevale il progesterone. Negli ultimi giorni possono comparire tensione al seno, gonfiore, sbalzi d’umore o fame (sindrome premestruale).',
  },
};
