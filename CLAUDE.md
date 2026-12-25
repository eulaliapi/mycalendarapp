# Ciclo — diario mestruale (PWA local-first e privacy-first)

App beta per uso personale e tra amiche. Interfaccia e messaggi **in italiano**, tono
chiaro, accogliente, sobrio e rispettoso.

## Regole ferree di privacy
- **Nessuna chiamata di rete esterna**: niente `fetch`/XHR/WebSocket/beacon verso altre origini.
- **Nessun backend, account, analytics, crash reporting o SDK di terze parti.**
- Niente font, script, immagini o CSS da CDN: tutto è incluso nel bundle.
- I dati vivono solo in IndexedDB; escono solo con un'azione esplicita (export, .ics).
- La CSP in `vite.config.ts` blocca le origini esterne: non allentarla.
- Non scrivere dati dell'utente in URL o log.
- (L'unico URL esterno nel progetto è il pacchetto `xlsx` in `package.json`, usato
  solo all'installazione: è la distribuzione ufficiale di SheetJS.)

## Vincoli di prodotto
- I disclaimer (beta, motivazione, avviso medico) in `components/Disclaimers.tsx` sono
  obbligatori in onboarding e in "Informazioni e Privacy".
- Le stime non vanno mai presentate come diagnosi o metodo contraccettivo.
- Con un metodo che inibisce l'ovulazione non si mostrano finestra fertile né fasi
  ovulatoria/luteale.
- Mobile-first, contrasto WCAG AA, target touch ≥ 44px, informazioni mai solo tramite colore.

## Stile
- Palette "blu notte e ghiaccio", chiara e scura (segue il sistema). Usare solo i token di
  ruolo di `src/index.css` (`primary`, `period`, `fertile`…), mai colori fissi.
- Font Atkinson Hyperlegible Next, incluso nel bundle.
- L'anello del ciclo (`CycleRing`) è l'elemento distintivo; il resto resta sobrio: niente
  riquadri per ogni blocco (`.section`, `.list`), testo allineato a sinistra.
- Per modifiche di UI usare la skill `frontend-design`.

## Stack
React, Vite, TypeScript (strict), Tailwind CSS v4, Dexie, date-fns (`it`), lucide-react,
vite-plugin-pwa, xlsx (SheetJS, caricato solo all'export), Vitest.

## Struttura
```
src/db/          schema Dexie e repository (unico accesso alla persistenza)
src/types/       interfacce TypeScript
src/utils/       logica pura: cycleCalculations, icsGenerator, exportImport, dates, labels
                 (download.ts è l'unico modulo per salvare file: punto da sostituire con Capacitor)
src/hooks/       data odierna, routing via hash
src/components/  componenti riutilizzabili
src/pages/       schermate
scripts/         generazione icone PWA
```

## Comandi
```
npm install
npm run dev       # sviluppo
npm test          # test unitari
npm run build     # controllo TypeScript + build in dist/
npm run preview   # prova la build (service worker e CSP attivi)
npm run icons     # rigenera le icone
```
Dopo ogni modifica significativa: `npm test && npm run build`.

## Convenzioni
- Date come stringhe `yyyy-MM-dd` locali; aritmetica solo tramite `utils/dates.ts`.
- Regole di stima: media degli ultimi 3–6 cicli validi (15–60 gg; flusso 1–10 gg),
  altrimenti 28/5; ovulazione = prossimo inizio − 14; fertile da −5 a +1.
  La fase "ovulazione" è l'ovulazione stimata ± 1 giorno.
- Schema Dexie: mai modificare una versione pubblicata, aggiungerne una con migrazione.
- Se cambia il formato del backup, aumentare `BACKUP_VERSION` e gestire le versioni precedenti.
