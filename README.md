# Da RAL a netto, anno d'imposta 2026

Prototipo per la task Product Builder di Jet HR: si scrive una retribuzione annua lorda,
si clicca "Calcola" e la pagina mostra il netto annuo, il netto mensile e ogni singola
trattenuta, con la formula applicata e la fonte da cui arriva il numero.

**Sito live:** https://simonetorregrossapa-maker.github.io/calcolatore-ral/
**Test:** `node test/verifica.mjs`
**Dipendenze:** nessuna. Sono tre file JavaScript, un CSS e un HTML, senza framework,
senza librerie e senza risorse esterne. La pagina funziona anche aprendola da un server
statico qualsiasi.

---

## 1. Il caso che il prototipo copre

Come chiede la traccia, il calcolo è tarato su un caso semplice e standard:

- impiegato del settore privato, contratto a tempo indeterminato, anno intero;
- residenza e sede di lavoro a Milano, quindi addizionale regionale Lombardia e
  addizionale comunale di Milano;
- nessun familiare a carico, nessuna agevolazione, nessun altro reddito.

Tutte le altre semplificazioni sono elencate al punto 5, e sono anche stampate in fondo
alla pagina: chi usa lo strumento deve sapere cosa non c'è dentro.

---

## 2. Come funziona il calcolo

L'ordine non è una scelta di comodo, è l'ordine con cui lavora una busta paga. Sbagliarlo
è l'errore più comune: chi confronta la RAL con gli scaglioni IRPEF, invece dell'imponibile
al netto dei contributi, sbaglia il risultato di parecchie centinaia di euro.

```
RAL
 −  contributi INPS a carico del lavoratore      →  imponibile fiscale
 →  aliquote IRPEF per scaglioni                 →  IRPEF lorda
 −  detrazioni (lavoro dipendente + cuneo)       →  IRPEF netta
 −  addizionale regionale + addizionale comunale
 +  somme esenti (bonus cuneo, trattamento integrativo)
 =  netto annuo        ÷ mensilità = netto mensile
```

### 2.1 Contributi INPS

Il 9,19% a carico del lavoratore, con due tetti che quasi nessun calcolatore mostra:

| Soglia 2026 | Cosa succede |
|---|---|
| 56.224 € (prima fascia pensionabile) | sulla parte eccedente si paga un 1% in più |
| 122.295 € (massimale) | sopra questa cifra non si versa più IVS |

Il secondo tetto è il motivo per cui, sulle RAL molto alte, la percentuale di trattenute
smette di salire e il netto ricomincia a crescere più in fretta.

### 2.2 IRPEF

Tre scaglioni. Dal 2026 la seconda aliquota scende dal 35% al 33% (legge di bilancio 2026):

| Imponibile | Aliquota |
|---|---|
| fino a 28.000 € | 23% |
| da 28.000 a 50.000 € | 33% |
| oltre 50.000 € | 43% |

Ogni aliquota si applica solo alla fetta di reddito dentro il proprio scaglione.

### 2.3 Detrazioni

Due misure diverse, che si sommano tra loro ma agiscono sull'imposta, non sul reddito.

**Detrazione da lavoro dipendente** (art. 13 TUIR):

| Reddito complessivo | Detrazione |
|---|---|
| fino a 15.000 € | 1.955 € |
| 15.000 - 28.000 € | 1.910 + 1.190 × (28.000 − R) / 13.000 |
| 28.000 - 50.000 € | 1.910 × (50.000 − R) / 22.000 |
| oltre 50.000 € | zero |

Più 65 € di maggiorazione per i redditi tra 25.000 e 35.000 € (comma 1-bis).

**Taglio del cuneo fiscale.** Cambia natura a seconda del reddito, e le due forme non si
sommano mai:

| Reddito complessivo | Cosa spetta |
|---|---|
| fino a 20.000 € | somma esente: 7,1% fino a 8.500 €, 5,3% fino a 15.000 €, 4,8% fino a 20.000 € |
| 20.000 - 32.000 € | detrazione di 1.000 € |
| 32.000 - 40.000 € | detrazione di 1.000 × (40.000 − R) / 8.000 |
| oltre 40.000 € | niente |

La somma esente non è una detrazione: non abbassa l'imposta, arriva in busta paga come
importo che non fa reddito. Nel codice sono due strade separate proprio per questo.

### 2.4 Trattamento integrativo

Il vecchio bonus da 1.200 € esiste ancora accanto al taglio del cuneo. Il punto delicato è
la capienza: sotto i 15.000 € spetta solo se l'imposta lorda supera la detrazione da lavoro
dipendente ridotta di 75 €. Se le detrazioni azzerano già l'imposta, il bonus non arriva.

### 2.5 Addizionali locali

**Lombardia**, aliquote per scaglioni come l'IRPEF: 1,23% fino a 15.000 €, 1,58% fino a
28.000 €, 1,72% fino a 50.000 €, 1,73% oltre.

**Milano**, 0,80% con una soglia di esenzione a 23.000 € di imponibile. Attenzione, perché
non è una franchigia: il Comune scrive esplicitamente che l'esenzione non equivale a una
deduzione. Chi supera la soglia di un euro paga lo 0,80% su tutto l'imponibile, cioè circa
184 € di scatto secco. Il prototipo lo calcola così e lo segnala in pagina quando l'utente
si trova vicino alla soglia: è un caso in cui nascondere il comportamento sarebbe peggio
che spiegarlo.

---

## 3. Le fonti

Dove ho potuto ho usato la fonte primaria, cioè l'ente che pubblica la cifra, non un
articolo che la riporta.

| Argomento | Fonte |
|---|---|
| Aliquote IRPEF 2026 | Legge 30 dicembre 2025 n. 199 (legge di bilancio 2026) |
| Contributi INPS, prima fascia e massimale | [INPS, circolare n. 6 del 30 gennaio 2026](https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2026.01.circolare-numero-6-del-30-01-2026_15151.html), paragrafi 5 e 6 |
| Detrazioni da lavoro dipendente | Art. 13, commi 1 e 1-bis, TUIR (D.P.R. 917/1986) |
| Taglio del cuneo fiscale | Legge 30 dicembre 2024 n. 207, art. 1 commi 4-9 |
| Trattamento integrativo | Art. 1, commi 1 e 2, D.L. 5 febbraio 2020 n. 3 |
| Addizionale regionale Lombardia | [Dipartimento delle Finanze (MEF), tabella Lombardia](https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/addregirpef/addregirpef.php?reg=10), pubblicata il 28 gennaio 2026 |
| Addizionale comunale Milano | [Comune di Milano](https://www.comune.milano.it/aree-tematiche/tributi/addizionale-comunale-irpef), delibera di Consiglio comunale n. 46 del 28 settembre 2020 |

Cifre controllate il 25 agosto 2026.

I valori numerici stanno tutti in `src/parametri-2026.js`, ognuno con accanto la sua fonte.
Per l'anno d'imposta successivo si aggiorna quel file e basta: nessuna riga di calcolo va
toccata. È la ragione principale per cui dati e logica sono separati.

---

## 4. Come è organizzato il codice

```
index.html              la pagina
assets/stile.css        il foglio di stile
src/parametri-2026.js   solo dati: aliquote, soglie, importi, fonti
src/calcolo.js          solo logica: funzioni pure, nessun riferimento al DOM
src/app.js              solo interfaccia: legge il form, disegna il risultato
test/verifica.mjs       le verifiche, si lanciano con node
```

Tre file separati per tre responsabilità diverse. `calcolo.js` non sa che esiste una
pagina web, e questo permette di provarlo da riga di comando; `app.js` non contiene
nessuna regola fiscale, quindi una modifica grafica non può rompere un calcolo.

Ogni funzione di calcolo restituisce, oltre al numero, la formula che ha applicato. Non è
un vezzo: è quello che permette alla pagina di mostrare il perché di ogni riga senza
riscrivere le formule una seconda volta nell'interfaccia, che è il modo più veloce per
farle divergere.

---

## 5. Le semplificazioni, dichiarate

1. **Imponibile previdenziale uguale alla RAL.** In una busta paga vera i due valori
   possono divergere, per esempio con fringe benefit o rimborsi.
2. **Aliquota contributiva fissa al 9,19%.** Cambia con settore, dimensione aziendale e
   qualifica: 9,49% oltre i 15 dipendenti, 5,84% in apprendistato, 8,80% nel pubblico.
   È un solo valore in `parametri-2026.js`, e diventerebbe un campo del form.
3. **Reddito complessivo uguale all'imponibile fiscale.** Nessun altro reddito e nessun
   onere deducibile, per esempio il fondo pensione.
4. **Nessun familiare a carico e nessun onere detraibile.** Coniuge, figli dai 21 anni,
   mutuo, spese mediche: sono le voci che personalizzano il conto.
5. **TFR escluso.** È retribuzione differita con tassazione separata, metterlo nel netto
   mensile darebbe un numero sbagliato.
6. **Addizionali attribuite all'anno di competenza**, mentre nella realtà si versano tra
   saldo e acconto a cavallo di due anni.
7. **Netto mensile come semplice divisione.** La busta paga reale usa conguagli e ratei, e
   la tredicesima è più leggera perché le detrazioni si spalmano sulle mensilità ordinarie.
   Il totale annuo però torna.
8. **Redditi sopra i 200.000 €**: dal 2026 le detrazioni per oneri vengono tagliate di
   440 €, per annullare il vantaggio dell'aliquota al 33%. Riguarda oneri che in questo
   caso semplificato non esistono, quindi non l'ho implementato.

---

## 6. Come ho verificato i numeri

### Test automatici

`node test/verifica.mjs` esegue 158 verifiche, divise in quattro gruppi:

- **Casi calcolati a mano.** RAL 35.000 € passo per passo (il procedimento è nei commenti
  del test) e RAL 130.000 €, scelta perché supera entrambi i tetti contributivi.
- **Invarianti su venti RAL diverse**, da 9.000 a 300.000 €: le voci di dettaglio devono
  sommare ai totali, l'IRPEF netta non può essere negativa, netto più trattenute meno
  somme esenti deve tornare al lordo. Coprono infiniti casi che non ho scritto a mano.
- **Punti di raccordo delle formule.** A 28.000 € e 50.000 € le formule delle detrazioni
  cambiano: il test controlla che siano continue, cioè che non ci sia un gradino che la
  legge non prevede. Stessa cosa per il cuneo a 32.000 e 40.000 €.
- **Ingressi non validi**: zero, numeri negativi, testo.

Un test merita una nota: l'effetto soglia dell'addizionale comunale a 23.000 € produce un
salto di circa 184 €. Sembra un bug e non lo è, quindi il test lo fissa esplicitamente
come comportamento voluto dalla norma.

### Controlli incrociati

- **RAL 35.000 €, Milano, 14 mensilità**: il prototipo dà 26.032,21 € netti annui.
  Un calcolatore pubblico aggiornato al 2026, impostato sul Lazio e su 13 mensilità, dà
  circa 25.668 € per la stessa RAL. La differenza di circa 360 € è coerente con le
  addizionali laziali, sensibilmente più alte di quelle lombarde.
- **Effetto del taglio dell'aliquota al 33%**: sulla RAL 35.000 € il beneficio rispetto al
  2025 vale 2% × 3.783,50 € = 75,67 €. Le fonti divulgative parlano di "circa 76 €" per
  quella RAL, e il numero coincide.
- **Soglia di ingresso nel secondo scaglione**: 28.000 / 0,9081 = 30.833 € di RAL. Coincide
  con il "circa 30.800 €" citato dalle stesse fonti, ed è una conferma indiretta che
  l'ordine delle operazioni (prima i contributi, poi gli scaglioni) è quello giusto.

### Verifica dell'interfaccia

Controllo automatico dell'impaginazione a 320, 375, 414, 560, 768 e 940 pixel di larghezza:
nessuno sforamento orizzontale. La verifica aveva trovato un difetto reale, una colonna di
numeri che non andava a capo sotto i 390 pixel, ed è stato corretto.

---

## 7. Cosa farei dopo

In ordine di valore, non di difficoltà:

1. **Campi per il caso reale**: regione e comune scelti da un elenco (le tabelle MEF sono
   pubbliche e scaricabili), aliquota contributiva per tipo di contratto, familiari a carico.
2. **Il verso opposto**, da netto desiderato a RAL da chiedere: è la domanda che si fa
   davvero chi tratta uno stipendio, e si risolve con una ricerca binaria sulla funzione
   già scritta.
3. **Costo totale per l'azienda**, aggiungendo i contributi a carico del datore e il TFR:
   è l'altra metà della stessa busta paga, e per chi assume è il numero che conta.
4. **Confronto tra due offerte** a parità di netto, con dentro i buoni pasto e il welfare,
   che non passano dall'IRPEF e valgono più di quanto sembri.
5. **Un file di parametri per anno** (`parametri-2025.js`, `parametri-2027.js`) per poter
   confrontare gli anni: la struttura del codice è già pronta, la funzione di calcolo
   accetta i parametri dall'esterno.

---

Simone Torregrossa, agosto 2026.
Strumento dimostrativo, non sostituisce il calcolo di un consulente del lavoro.
