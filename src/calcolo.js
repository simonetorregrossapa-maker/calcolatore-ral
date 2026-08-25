/**
 * La logica del calcolatore: da RAL a netto.
 *
 * Niente DOM qui dentro. Sono funzioni pure: stessi numeri in ingresso,
 * stessi numeri in uscita. Cosi' posso provarle da riga di comando
 * (test/verifica.mjs) senza aprire il browser.
 *
 * L'ordine delle operazioni non e' una scelta estetica, e' l'ordine con cui
 * lavora davvero una busta paga:
 *
 *   RAL
 *    -> tolgo i contributi INPS                 = imponibile fiscale
 *    -> applico gli scaglioni IRPEF             = IRPEF lorda
 *    -> tolgo le detrazioni                     = IRPEF netta
 *    -> calcolo le addizionali sull'imponibile
 *    -> aggiungo le somme che il datore mi versa in piu' (bonus, trattamento integrativo)
 *    = netto annuo
 *
 * Ogni funzione restituisce anche la propria "spiegazione": la formula
 * effettivamente applicata, in modo che la pagina possa mostrare da dove
 * arriva ogni euro invece di sputare un numero e basta.
 */

import { PARAMETRI_2026 } from './parametri-2026.js';

/** Arrotonda a 2 decimali, evitando gli scherzi dei float (0.1 + 0.2). */
export function arrotonda(valore, decimali = 2) {
  const fattore = 10 ** decimali;
  return Math.round((valore + Number.EPSILON) * fattore) / fattore;
}

/**
 * Imposta calcolata per scaglioni progressivi.
 * Vale sia per l'IRPEF sia per l'addizionale regionale lombarda: cambia solo
 * la tabella delle aliquote, il meccanismo e' identico.
 *
 * Ogni aliquota morde soltanto la fetta di reddito dentro il proprio scaglione:
 * chi guadagna 30.000 euro non paga il 33% su tutto, paga il 33% solo sui
 * 2.000 euro che superano i 28.000.
 */
export function impostaPerScaglioni(imponibile, scaglioni) {
  let residuo = Math.max(0, imponibile);
  let precedente = 0;
  let totale = 0;
  const dettaglio = [];

  for (const scaglione of scaglioni) {
    if (residuo <= 0) break;

    const ampiezzaScaglione = scaglione.fino - precedente;
    const quotaTassata = Math.min(residuo, ampiezzaScaglione);
    const imposta = quotaTassata * scaglione.aliquota;

    dettaglio.push({
      da: precedente,
      a: scaglione.fino,
      aliquota: scaglione.aliquota,
      imponibileNelloScaglione: arrotonda(quotaTassata),
      imposta: arrotonda(imposta)
    });

    totale += imposta;
    residuo -= quotaTassata;
    precedente = scaglione.fino;
  }

  return { totale: arrotonda(totale), dettaglio };
}

/**
 * Aliquota marginale: quanto costa in tasse l'euro successivo.
 * E' la domanda che fa chiunque stia trattando un aumento.
 */
export function aliquotaMarginale(imponibile, scaglioni) {
  for (const scaglione of scaglioni) {
    if (imponibile <= scaglione.fino) return scaglione.aliquota;
  }
  return scaglioni[scaglioni.length - 1].aliquota;
}

/**
 * Passo 1: contributi previdenziali a carico del lavoratore.
 *
 * Tre pezzi, in quest'ordine:
 *  - 9,19% sulla retribuzione, ma non oltre il massimale annuo;
 *  - 1% in piu' sulla parte che supera la prima fascia pensionabile;
 *  - sopra il massimale non si versa altro.
 */
export function calcolaContributi(ral, parametri = PARAMETRI_2026) {
  const { aliquotaIvs, primaFasciaPensionabile, aliquotaAggiuntiva, massimaleAnnuo } =
    parametri.contributi;

  const baseImponibile = Math.min(ral, massimaleAnnuo);
  const contributoBase = baseImponibile * aliquotaIvs;

  const quotaOltrePrimaFascia = Math.max(0, baseImponibile - primaFasciaPensionabile);
  const contributoAggiuntivo = quotaOltrePrimaFascia * aliquotaAggiuntiva;

  const voci = [
    {
      voce: 'Contributo IVS',
      base: arrotonda(baseImponibile),
      aliquota: aliquotaIvs,
      importo: arrotonda(contributoBase),
      spiegazione: `9,19% su ${formattaEuro(baseImponibile)}` +
        (ral > massimaleAnnuo
          ? ` (la retribuzione supera il massimale di ${formattaEuro(massimaleAnnuo)}, sopra quella soglia non si versa IVS)`
          : '')
    }
  ];

  if (contributoAggiuntivo > 0) {
    voci.push({
      voce: 'Aliquota aggiuntiva 1%',
      base: arrotonda(quotaOltrePrimaFascia),
      aliquota: aliquotaAggiuntiva,
      importo: arrotonda(contributoAggiuntivo),
      spiegazione: `1% sulla sola parte che supera i ${formattaEuro(primaFasciaPensionabile)} della prima fascia pensionabile`
    });
  }

  return {
    totale: arrotonda(contributoBase + contributoAggiuntivo),
    voci
  };
}

/**
 * Passo 3: detrazione per reddito da lavoro dipendente (art. 13 TUIR).
 *
 * Non e' uno sconto sul reddito, e' uno sconto sull'imposta gia' calcolata.
 * Scende a scalini man mano che il reddito sale e sparisce oltre i 50.000 euro:
 * e' il motivo per cui il netto cresce sempre piu' lentamente del lordo.
 */
export function calcolaDetrazioneLavoroDipendente(redditoComplessivo, parametri = PARAMETRI_2026) {
  const d = parametri.detrazioneLavoroDipendente;
  let importo = 0;
  let spiegazione = '';

  if (redditoComplessivo <= 15000) {
    importo = d.importoFinoA15000;
    spiegazione = `importo pieno di ${formattaEuro(d.importoFinoA15000)} per redditi fino a 15.000 euro`;
  } else if (redditoComplessivo <= d.fascia15000a28000.limite) {
    const f = d.fascia15000a28000;
    importo = f.base + (f.quotaVariabile * (f.limite - redditoComplessivo)) / f.ampiezza;
    spiegazione = `1.910 + 1.190 x (28.000 - ${formattaEuro(redditoComplessivo)}) / 13.000`;
  } else if (redditoComplessivo <= d.fascia28000a50000.limite) {
    const f = d.fascia28000a50000;
    importo = (f.base * (f.limite - redditoComplessivo)) / f.ampiezza;
    spiegazione = `1.910 x (50.000 - ${formattaEuro(redditoComplessivo)}) / 22.000`;
  } else {
    importo = 0;
    spiegazione = 'nessuna detrazione: si azzera sopra i 50.000 euro di reddito';
  }

  // Il comma 1-bis aggiunge 65 euro secchi nella fascia 25.000 - 35.000.
  let maggiorazione = 0;
  const m = d.maggiorazione;
  if (redditoComplessivo > m.da && redditoComplessivo <= m.a) {
    maggiorazione = m.importo;
    spiegazione += `, più ${m.importo} euro di maggiorazione (art. 13 comma 1-bis) per i redditi tra 25.000 e 35.000 euro`;
  }

  const totale = Math.max(0, importo + maggiorazione);

  return {
    totale: arrotonda(totale),
    detrazioneBase: arrotonda(importo),
    maggiorazione,
    spiegazione
  };
}

/**
 * Passo 3-bis: le due misure del taglio del cuneo fiscale.
 *
 * Sono alternative, mai insieme. Sotto i 20.000 euro arriva una somma esente
 * che si vede in busta paga; sopra i 20.000 e fino a 40.000 diventa una
 * detrazione che abbassa l'imposta.
 */
export function calcolaCuneoFiscale(redditoComplessivo, redditoLavoroDipendente, parametri = PARAMETRI_2026) {
  const c = parametri.cuneoFiscale;

  // Caso 1: somma esente, non fa reddito e si somma al netto.
  if (redditoComplessivo <= 20000) {
    const fascia = c.sommaEsente.find((f) => redditoLavoroDipendente <= f.finoA) ||
      c.sommaEsente[c.sommaEsente.length - 1];
    const importo = redditoLavoroDipendente * fascia.percentuale;
    return {
      tipo: 'somma-esente',
      sommaEsente: arrotonda(importo),
      ulterioreDetrazione: 0,
      spiegazione: `${(fascia.percentuale * 100).toFixed(1).replace('.', ',')}% di ${formattaEuro(redditoLavoroDipendente)} di reddito da lavoro dipendente`
    };
  }

  // Caso 2: detrazione piena, poi calante fino ad azzerarsi a 40.000.
  const u = c.ulterioreDetrazione;
  if (redditoComplessivo <= u.pienoFinoA) {
    return {
      tipo: 'ulteriore-detrazione',
      sommaEsente: 0,
      ulterioreDetrazione: u.importoPieno,
      spiegazione: `importo pieno di ${formattaEuro(u.importoPieno)} per i redditi tra 20.000 e 32.000 euro`
    };
  }

  if (redditoComplessivo <= u.azzeramentoA) {
    const importo = (u.importoPieno * (u.azzeramentoA - redditoComplessivo)) /
      (u.azzeramentoA - u.pienoFinoA);
    return {
      tipo: 'ulteriore-detrazione',
      sommaEsente: 0,
      ulterioreDetrazione: arrotonda(importo),
      spiegazione: `1.000 x (40.000 - ${formattaEuro(redditoComplessivo)}) / 8.000`
    };
  }

  return {
    tipo: 'nessuna',
    sommaEsente: 0,
    ulterioreDetrazione: 0,
    spiegazione: 'nessun beneficio: si azzera sopra i 40.000 euro di reddito'
  };
}

/**
 * Trattamento integrativo, il vecchio bonus in busta paga.
 *
 * Il punto delicato e' la capienza: non basta stare sotto i 15.000 euro,
 * serve che l'imposta lorda sia piu' alta della detrazione da lavoro
 * dipendente (ridotta di 75 euro). Se le detrazioni azzerano gia' l'imposta,
 * il bonus non spetta.
 */
export function calcolaTrattamentoIntegrativo(
  redditoComplessivo,
  irpefLorda,
  detrazioneLavoroDipendente,
  parametri = PARAMETRI_2026
) {
  const t = parametri.trattamentoIntegrativo;

  if (redditoComplessivo <= t.limiteReddito) {
    const sogliaCapienza = detrazioneLavoroDipendente - t.scontoCapienza;
    if (irpefLorda > sogliaCapienza) {
      return {
        importo: t.importoAnnuo,
        spiegazione: `spetta per intero: l'imposta lorda (${formattaEuro(irpefLorda)}) supera la detrazione da lavoro dipendente ridotta di 75 euro (${formattaEuro(sogliaCapienza)})`
      };
    }
    return {
      importo: 0,
      spiegazione: `non spetta: l'imposta lorda (${formattaEuro(irpefLorda)}) non supera la soglia di capienza di ${formattaEuro(sogliaCapienza)}`
    };
  }

  if (redditoComplessivo <= t.limiteRedditoSecondaFascia) {
    // Nel caso standard le uniche detrazioni sono quelle da lavoro dipendente.
    const differenza = detrazioneLavoroDipendente - irpefLorda;
    if (differenza > 0) {
      return {
        importo: arrotonda(Math.min(differenza, t.importoAnnuo)),
        spiegazione: `pari alla differenza tra detrazioni e imposta lorda, con il tetto di ${formattaEuro(t.importoAnnuo)}`
      };
    }
    return {
      importo: 0,
      spiegazione: "non spetta: le detrazioni non superano l'imposta lorda"
    };
  }

  return {
    importo: 0,
    spiegazione: 'non spetta: il reddito supera i 28.000 euro'
  };
}

/**
 * Addizionale comunale di Milano.
 * Meccanismo da leggere due volte: fino a 23.000 euro non si paga nulla,
 * ma da 23.000,01 euro in su si paga lo 0,80% sull'intero imponibile.
 * Non e' una franchigia. Superare la soglia di un euro costa circa 184 euro.
 */
export function calcolaAddizionaleComunale(imponibile, parametri = PARAMETRI_2026) {
  const a = parametri.addizionaleComunale;

  if (imponibile <= a.sogliaEsenzione) {
    return {
      totale: 0,
      spiegazione: `esente: l'imponibile non supera la soglia di ${formattaEuro(a.sogliaEsenzione)} fissata dal Comune di Milano`
    };
  }

  return {
    totale: arrotonda(imponibile * a.aliquota),
    spiegazione: `0,80% su tutto l'imponibile di ${formattaEuro(imponibile)}: superata la soglia, l'esenzione si perde per intero e non solo sull'eccedenza`
  };
}

/**
 * Il calcolo completo. Questa e' l'unica funzione che la pagina chiama.
 */
export function calcolaNetto(ral, opzioni = {}) {
  const parametri = opzioni.parametri || PARAMETRI_2026;
  const mensilita = opzioni.mensilita || parametri.mensilita.predefinito;

  if (!Number.isFinite(ral) || ral <= 0) {
    throw new Error('La RAL deve essere un numero maggiore di zero.');
  }

  // 1. Contributi previdenziali a carico del lavoratore.
  const contributi = calcolaContributi(ral, parametri);

  // 2. Imponibile fiscale: i contributi si tolgono PRIMA di calcolare l'IRPEF.
  //    Nel caso standard qui assunto, imponibile fiscale e reddito complessivo coincidono.
  const imponibileFiscale = arrotonda(ral - contributi.totale);
  const redditoComplessivo = imponibileFiscale;

  // 3. IRPEF lorda per scaglioni.
  const irpef = impostaPerScaglioni(imponibileFiscale, parametri.irpef.scaglioni);

  // 4. Detrazioni che abbattono l'imposta.
  const detrazioneLavoro = calcolaDetrazioneLavoroDipendente(redditoComplessivo, parametri);
  const cuneo = calcolaCuneoFiscale(redditoComplessivo, imponibileFiscale, parametri);
  const totaleDetrazioni = arrotonda(detrazioneLavoro.totale + cuneo.ulterioreDetrazione);

  // 5. IRPEF netta: non puo' andare sotto zero, le detrazioni non diventano un rimborso.
  const irpefNetta = arrotonda(Math.max(0, irpef.totale - totaleDetrazioni));
  const detrazioniNonGodute = arrotonda(Math.max(0, totaleDetrazioni - irpef.totale));

  // 6. Addizionali locali, calcolate sull'imponibile e non sull'imposta.
  const addizionaleRegionale = impostaPerScaglioni(
    imponibileFiscale,
    parametri.addizionaleRegionale.scaglioni
  );
  const addizionaleComunale = calcolaAddizionaleComunale(imponibileFiscale, parametri);

  // 7. Somme che il datore aggiunge in busta paga e che non sono tassate.
  const trattamentoIntegrativo = calcolaTrattamentoIntegrativo(
    redditoComplessivo,
    irpef.totale,
    detrazioneLavoro.totale,
    parametri
  );

  // 8. Il netto.
  const totaleImposte = arrotonda(
    irpefNetta + addizionaleRegionale.totale + addizionaleComunale.totale
  );
  const totaleTrattenute = arrotonda(contributi.totale + totaleImposte);
  const nettoAnnuo = arrotonda(
    ral - totaleTrattenute + cuneo.sommaEsente + trattamentoIntegrativo.importo
  );

  return {
    input: { ral: arrotonda(ral), mensilita, anno: parametri.anno },

    contributi,
    imponibileFiscale,
    redditoComplessivo,

    irpefLorda: irpef,
    detrazioni: {
      totale: totaleDetrazioni,
      lavoroDipendente: detrazioneLavoro,
      ulterioreDetrazioneCuneo: {
        importo: cuneo.ulterioreDetrazione,
        spiegazione: cuneo.spiegazione,
        tipo: cuneo.tipo
      },
      nonGodute: detrazioniNonGodute
    },
    irpefNetta,

    addizionali: {
      regionale: {
        totale: addizionaleRegionale.totale,
        dettaglio: addizionaleRegionale.dettaglio,
        regione: parametri.addizionaleRegionale.regione
      },
      comunale: {
        totale: addizionaleComunale.totale,
        spiegazione: addizionaleComunale.spiegazione,
        comune: parametri.addizionaleComunale.comune
      },
      totale: arrotonda(addizionaleRegionale.totale + addizionaleComunale.totale)
    },

    sommeEsenti: {
      cuneoFiscale: {
        importo: cuneo.sommaEsente,
        spiegazione: cuneo.spiegazione,
        tipo: cuneo.tipo
      },
      trattamentoIntegrativo,
      totale: arrotonda(cuneo.sommaEsente + trattamentoIntegrativo.importo)
    },

    totaleImposte,
    totaleTrattenute,
    nettoAnnuo,
    nettoMensile: arrotonda(nettoAnnuo / mensilita),

    indicatori: {
      // Quanto se ne va davvero, in percentuale sul lordo.
      pesoTrattenute: arrotonda(totaleTrattenute / ral, 4),
      // Quanto costa in tasse e contributi il prossimo euro di aumento.
      aliquotaMarginaleIrpef: aliquotaMarginale(imponibileFiscale, parametri.irpef.scaglioni),
      nettoSuLordo: arrotonda(nettoAnnuo / ral, 4)
    }
  };
}

/** Formattazione in euro, usata anche nelle spiegazioni testuali. */
export function formattaEuro(valore, decimali = 0) {
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimali,
    maximumFractionDigits: decimali
  }).format(valore);
}
