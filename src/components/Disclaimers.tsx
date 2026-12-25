import { FlaskConical, Lock, Stethoscope } from 'lucide-react';

/** Testi obbligatori, condivisi tra benvenuto e "Informazioni e Privacy". */
export function Disclaimers() {
  return (
    <div className="space-y-4">
      <section className="section">
        <h2 className="mb-1 flex items-center gap-2">
          <FlaskConical size={20} aria-hidden /> App sperimentale
        </h2>
        <p>
          Questa è una versione beta, sperimentale, nata per uso personale e tra amiche. Può
          contenere errori: conserva un backup dei dati che ti stanno a cuore.
        </p>
      </section>
      <section className="section">
        <h2 className="mb-1 flex items-center gap-2">
          <Lock size={20} aria-hidden /> Perché è stata creata
        </h2>
        <p>
          Per offrire un’alternativa privata: i tuoi dati sensibili non vengono ceduti a terzi né
          salvati su database remoti. Restano su questo dispositivo, e hai il pieno controllo dei
          tuoi file di backup.
        </p>
      </section>
      <section className="rounded-2xl bg-period-tint p-4">
        <h2 className="mb-1 flex items-center gap-2">
          <Stethoscope size={20} aria-hidden /> Avviso medico
        </h2>
        <p>
          L’app ha solo scopo informativo e di registrazione personale.{' '}
          <strong>
            Non è un dispositivo medico, non fornisce diagnosi e non sostituisce il parere di un
            medico o di un ginecologo.
          </strong>
        </p>
        <p className="mt-2">
          Finestre di fertilità e fasi del ciclo sono stime statistiche indicative e{' '}
          <strong>non vanno mai usate come metodo contraccettivo</strong>.
        </p>
      </section>
    </div>
  );
}
