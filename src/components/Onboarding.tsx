import { useState } from 'react';
import { acceptOnboarding } from '../db/repository';
import { Disclaimers } from './Disclaimers';

export function Onboarding() {
  const [understood, setUnderstood] = useState(false);
  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-[calc(1.5rem+env(safe-area-inset-top))]">
      <h1>Ti diamo il benvenuto</h1>
      <p>Un diario del ciclo che resta solo tuo. Prima di iniziare, tre cose importanti.</p>
      <Disclaimers />
      <label className="check">
        <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} />
        Ho letto e capito, in particolare che l’app non è un metodo contraccettivo né un parere
        medico.
      </label>
      <button type="button" className="btn-primary w-full" disabled={!understood} onClick={() => void acceptOnboarding()}>
        Inizia
      </button>
    </main>
  );
}
