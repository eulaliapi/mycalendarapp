import { BackLink } from '../components/BackLink';
import { Disclaimers } from '../components/Disclaimers';

export function AboutPage() {
  return (
    <>
      <BackLink />
      <h1>Informazioni e Privacy</h1>
      <Disclaimers />
      <section className="section">
        <h2>Privacy, in pratica</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Nessun account, server, analytics o tracciamento.</li>
          <li>I dati sono nell’archivio locale del browser (IndexedDB), non cifrati dall’app: proteggi il telefono con un codice di blocco.</li>
          <li>I dati escono dall’app solo quando esporti un file o lo aggiungi al calendario.</li>
          <li>Chi ospita il sito vede, come ogni sito web, le richieste per scaricare l’app (ad esempio l’indirizzo IP), mai ciò che registri.</li>
        </ul>
      </section>
      <section className="section">
        <h2>Come calcoliamo le stime</h2>
        <p>
          Usiamo la media degli ultimi cicli validi (da 3 a 6); finché non bastano, 28 giorni di
          ciclo e 5 di flusso. L’ovulazione è stimata 14 giorni prima del ciclo successivo, la
          finestra fertile da 5 giorni prima a 1 giorno dopo. Il corpo reale può comportarsi in modo
          diverso.
        </p>
      </section>
    </>
  );
}
