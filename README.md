# Ciclo

Diario del ciclo mestruale che resta sul tuo dispositivo. Beta sperimentale: non è un
dispositivo medico e le stime non sono un metodo contraccettivo.

```
npm install
npm run dev
```

## Pubblicazione
`npm run build` produce `dist/`, da caricare su un qualsiasi hosting statico **HTTPS**
(necessario per installare l'app e usarla offline). L'hosting serve solo i file dell'app:
i dati registrati non lo raggiungono, ma può registrare gli indirizzi IP delle visite.

Attenzione: i dati sono legati all'indirizzo del sito. Cambiando dominio, ogni persona deve
esportare il backup dal vecchio e importarlo nel nuovo.
