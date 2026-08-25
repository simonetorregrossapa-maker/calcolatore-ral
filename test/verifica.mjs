/**
 * Verifica dei calcoli. Si lancia con:  node test/verifica.mjs
 *
 * Non uso librerie: sono trenta righe di runner e il resto sono controlli.
 * I test sono di tre tipi, e servono a tre cose diverse:
 *
 *  1. CASI A MANO: due RAL che ho calcolato passo passo con carta e penna
 *     (il procedimento e' scritto nel README). Se cambio una formula e questi
 *     saltano, ho rotto qualcosa.
 *
 *  2. INVARIANTI: proprieta' che devono valere per qualsiasi RAL, tipo
 *     "la somma delle voci fa il totale". Coprono infiniti casi che non ho
 *     scritto a mano.
 *
 *  3. PUNTI DI RACCORDO: le formule cambiano a 15.000, 28.000, 50.000 euro.
 *     Li' controllo che non ci siano salti che la legge non prevede, e che
 *     ci siano quelli che invece la legge prevede davvero.
 */

import {
  calcolaNetto,
  calcolaContributi,
  calcolaDetrazioneLavoroDipendente,
  calcolaCuneoFiscale,
  calcolaAddizionaleComunale,
  impostaPerScaglioni,
  arrotonda
} from '../src/calcolo.js';
import { PARAMETRI_2026 } from '../src/parametri-2026.js';

let passati = 0;
let falliti = 0;

function verifica(descrizione, condizione, dettaglio = '') {
  if (condizione) {
    passati++;
    console.log(`  ok   ${descrizione}`);
  } else {
    falliti++;
    console.log(`  NO   ${descrizione}${dettaglio ? '\n       ' + dettaglio : ''}`);
  }
}

function quasiUguale(a, b, tolleranza = 0.01) {
  return Math.abs(a - b) <= tolleranza;
}

function titolo(testo) {
  console.log(`\n${testo}`);
}

// ---------------------------------------------------------------------------
titolo('1. Casi calcolati a mano');

{
  // RAL 35.000, impiegato, Milano, 14 mensilita'.
  // Contributi:  35.000 x 9,19%                      = 3.216,50
  // Imponibile:  35.000 - 3.216,50                   = 31.783,50
  // IRPEF lorda: 28.000 x 23% + 3.783,50 x 33%       = 6.440 + 1.248,56 = 7.688,56
  // Detrazione:  1.910 x (50.000 - 31.783,50)/22.000 = 1.581,52
  //              + 65 (comma 1-bis, fascia 25-35k)   = 1.646,52
  //              + 1.000 (cuneo, reddito < 32.000)   = 2.646,52
  // IRPEF netta: 7.688,56 - 2.646,52                 = 5.042,04
  // Regionale:   184,50 + 205,40 + 65,08             = 454,98
  // Comunale:    31.783,50 x 0,80%                   = 254,27
  // Netto:       35.000 - 3.216,50 - 5.042,04 - 709,25 = 26.032,21
  const r = calcolaNetto(35000, { mensilita: 14 });

  verifica('RAL 35.000: contributi 3.216,50', quasiUguale(r.contributi.totale, 3216.5), `ottenuto ${r.contributi.totale}`);
  verifica('RAL 35.000: imponibile fiscale 31.783,50', quasiUguale(r.imponibileFiscale, 31783.5), `ottenuto ${r.imponibileFiscale}`);
  verifica('RAL 35.000: IRPEF lorda 7.688,56', quasiUguale(r.irpefLorda.totale, 7688.56), `ottenuto ${r.irpefLorda.totale}`);
  verifica('RAL 35.000: detrazioni 2.646,52', quasiUguale(r.detrazioni.totale, 2646.52), `ottenuto ${r.detrazioni.totale}`);
  verifica('RAL 35.000: IRPEF netta 5.042,04', quasiUguale(r.irpefNetta, 5042.04), `ottenuto ${r.irpefNetta}`);
  verifica('RAL 35.000: addizionale regionale 454,98', quasiUguale(r.addizionali.regionale.totale, 454.98), `ottenuto ${r.addizionali.regionale.totale}`);
  verifica('RAL 35.000: addizionale comunale 254,27', quasiUguale(r.addizionali.comunale.totale, 254.27), `ottenuto ${r.addizionali.comunale.totale}`);
  verifica('RAL 35.000: netto annuo 26.032,21', quasiUguale(r.nettoAnnuo, 26032.21), `ottenuto ${r.nettoAnnuo}`);
  verifica('RAL 35.000: netto mensile su 14 mensilita', quasiUguale(r.nettoMensile, 1859.44), `ottenuto ${r.nettoMensile}`);
}

{
  // RAL 130.000: qui si vedono i due tetti contributivi.
  // IVS:          122.295 x 9,19%              = 11.238,91  (oltre il massimale non si versa)
  // Aggiuntiva:   (122.295 - 56.224) x 1%      =    660,71
  // Contributi                                 = 11.899,62
  const r = calcolaNetto(130000, { mensilita: 14 });

  verifica('RAL 130.000: contributi fermi al massimale 11.899,62', quasiUguale(r.contributi.totale, 11899.62), `ottenuto ${r.contributi.totale}`);
  verifica('RAL 130.000: due voci contributive distinte', r.contributi.voci.length === 2);
  verifica('RAL 130.000: nessuna detrazione da lavoro dipendente', r.detrazioni.totale === 0);
  verifica('RAL 130.000: aliquota marginale IRPEF al 43%', r.indicatori.aliquotaMarginaleIrpef === 0.43);
}

// ---------------------------------------------------------------------------
titolo('2. Invarianti, valgono per qualsiasi RAL');

const ralDiProva = [9000, 12000, 15000, 18000, 20000, 23000, 25000, 28000, 31000, 35000, 40000, 45000, 50000, 56224, 60000, 75000, 100000, 122295, 150000, 300000];

for (const ral of ralDiProva) {
  const r = calcolaNetto(ral, { mensilita: 13 });
  const etichetta = `RAL ${ral.toLocaleString('it-IT')}`;

  verifica(
    `${etichetta}: le voci dei contributi sommano al totale`,
    quasiUguale(r.contributi.voci.reduce((s, v) => s + v.importo, 0), r.contributi.totale),
    `voci ${r.contributi.voci.reduce((s, v) => s + v.importo, 0)} contro totale ${r.contributi.totale}`
  );

  verifica(
    `${etichetta}: il dettaglio degli scaglioni somma all'IRPEF lorda`,
    quasiUguale(r.irpefLorda.dettaglio.reduce((s, d) => s + d.imposta, 0), r.irpefLorda.totale)
  );

  verifica(
    `${etichetta}: netto = lordo - trattenute + somme esenti`,
    quasiUguale(r.nettoAnnuo, ral - r.totaleTrattenute + r.sommeEsenti.totale)
  );

  verifica(
    `${etichetta}: trattenute = contributi + imposte`,
    quasiUguale(r.totaleTrattenute, r.contributi.totale + r.totaleImposte)
  );

  verifica(
    `${etichetta}: l'IRPEF netta non e' mai negativa`,
    r.irpefNetta >= 0
  );

  verifica(
    `${etichetta}: netto mensile x mensilita = netto annuo`,
    quasiUguale(r.nettoMensile * 13, r.nettoAnnuo, 0.15)
  );
}

// I contributi non crescono mai oltre il massimale.
{
  const a = calcolaContributi(122295);
  const b = calcolaContributi(500000);
  verifica('sopra il massimale i contributi non aumentano piu', quasiUguale(a.totale, b.totale), `${a.totale} contro ${b.totale}`);
}

// ---------------------------------------------------------------------------
titolo('3. Punti di raccordo delle formule');

{
  // La detrazione art. 13 deve essere continua a 28.000 euro:
  // le due formule devono dare lo stesso valore, altrimenti c'e' un gradino
  // che la legge non prevede.
  const prima = calcolaDetrazioneLavoroDipendente(27999.99).detrazioneBase;
  const dopo = calcolaDetrazioneLavoroDipendente(28000.01).detrazioneBase;
  verifica('detrazione continua a 28.000 euro', quasiUguale(prima, dopo, 0.01), `${prima} contro ${dopo}`);

  // A 50.000 la detrazione deve arrivare a zero da sola, senza salti.
  const a50000 = calcolaDetrazioneLavoroDipendente(50000).detrazioneBase;
  verifica('detrazione azzerata a 50.000 euro', quasiUguale(a50000, 0, 0.01), `ottenuto ${a50000}`);

  // La maggiorazione di 65 euro esiste solo nella sua finestra.
  verifica('maggiorazione 65 euro assente a 25.000', calcolaDetrazioneLavoroDipendente(25000).maggiorazione === 0);
  verifica('maggiorazione 65 euro presente a 30.000', calcolaDetrazioneLavoroDipendente(30000).maggiorazione === 65);
  verifica('maggiorazione 65 euro assente a 35.001', calcolaDetrazioneLavoroDipendente(35001).maggiorazione === 0);
}

{
  // L'ulteriore detrazione del cuneo deve calare a zero esattamente a 40.000.
  const a32000 = calcolaCuneoFiscale(32000, 32000).ulterioreDetrazione;
  const a36000 = calcolaCuneoFiscale(36000, 36000).ulterioreDetrazione;
  const a40000 = calcolaCuneoFiscale(40000, 40000).ulterioreDetrazione;
  const a40001 = calcolaCuneoFiscale(40001, 40001).ulterioreDetrazione;

  verifica('cuneo: 1.000 euro pieni a 32.000', quasiUguale(a32000, 1000));
  verifica('cuneo: meta importo a meta strada (36.000)', quasiUguale(a36000, 500));
  verifica('cuneo: zero a 40.000', quasiUguale(a40000, 0));
  verifica('cuneo: zero sopra i 40.000', a40001 === 0);

  // Le due misure non si sommano mai.
  for (const reddito of [10000, 19000, 20000, 25000, 39000]) {
    const c = calcolaCuneoFiscale(reddito, reddito);
    verifica(
      `cuneo a ${reddito}: somma esente e detrazione non convivono`,
      c.sommaEsente === 0 || c.ulterioreDetrazione === 0
    );
  }
}

{
  // Effetto soglia dell'addizionale comunale di Milano.
  // Questo NON e' un bug: il Comune scrive che l'esenzione non e' una deduzione.
  // Superare i 23.000 euro di imponibile di un solo euro fa pagare l'aliquota
  // su tutto l'imponibile. Il test serve a fissare il comportamento e a
  // ricordare che va spiegato all'utente, non nascosto.
  const sotto = calcolaAddizionaleComunale(23000).totale;
  const sopra = calcolaAddizionaleComunale(23000.01).totale;

  verifica('addizionale comunale: zero fino a 23.000', sotto === 0);
  verifica('addizionale comunale: scatta sopra la soglia', sopra > 180, `ottenuto ${sopra}`);
  verifica(
    'addizionale comunale: il salto vale circa 184 euro ed e voluto dalla norma',
    quasiUguale(sopra - sotto, 184, 0.5),
    `salto di ${arrotonda(sopra - sotto)} euro`
  );
}

{
  // Controllo del motore degli scaglioni su un caso banale, a mano:
  // 30.000 euro con le aliquote IRPEF 2026.
  const r = impostaPerScaglioni(30000, PARAMETRI_2026.irpef.scaglioni);
  const atteso = 28000 * 0.23 + 2000 * 0.33; // 6.440 + 660 = 7.100
  verifica('motore scaglioni: 30.000 euro danno 7.100 di IRPEF', quasiUguale(r.totale, atteso), `${r.totale} contro ${atteso}`);
  verifica('motore scaglioni: nessuno scaglione con imponibile negativo', r.dettaglio.every((d) => d.imponibileNelloScaglione >= 0));
}

// ---------------------------------------------------------------------------
titolo('4. Ingressi non validi');

for (const valore of [0, -1000, NaN, Infinity, 'trentamila']) {
  let haLanciato = false;
  try {
    calcolaNetto(valore);
  } catch (e) {
    haLanciato = true;
  }
  verifica(`RAL non valida rifiutata: ${String(valore)}`, haLanciato);
}

// ---------------------------------------------------------------------------
console.log(`\n${'-'.repeat(60)}`);
console.log(`Verifiche passate: ${passati}   fallite: ${falliti}`);
console.log('-'.repeat(60));

process.exit(falliti === 0 ? 0 : 1);
