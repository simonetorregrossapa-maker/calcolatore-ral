/**
 * Tutti i numeri usati dal calcolatore, anno d'imposta 2026.
 *
 * Regola che mi sono dato: in questo file ci sono SOLO dati, mai logica.
 * Ogni blocco porta con se' la fonte da cui l'ho preso, cosi' chi legge puo'
 * controllare la cifra senza fidarsi di me, e l'anno prossimo si aggiorna
 * questo file senza toccare una riga di calcolo.
 *
 * Le fonti sono anche esposte in pagina, sotto ogni voce del risultato.
 */

export const PARAMETRI_2026 = {
  anno: 2026,

  /**
   * IRPEF: tre aliquote per scaglioni.
   * La seconda aliquota scende dal 35% al 33% dal 2026 (legge di bilancio 2026).
   * Ogni aliquota si applica solo alla fetta di reddito dentro il suo scaglione.
   */
  irpef: {
    scaglioni: [
      { fino: 28000, aliquota: 0.23 },
      { fino: 50000, aliquota: 0.33 },
      { fino: Infinity, aliquota: 0.43 }
    ],
    fonte: {
      titolo: 'Legge 30 dicembre 2025 n. 199 (legge di bilancio 2026), art. 1 - art. 11 TUIR',
      url: 'https://www.fiscooggi.it/portale/-/legge-di-bilancio-2026-approvata-e-ufficiale',
      nota: 'Riduzione strutturale della seconda aliquota IRPEF dal 35% al 33%.'
    }
  },

  /**
   * Contributi previdenziali a carico del lavoratore (INPS, FPLD).
   *
   * 9,19% e' l'aliquota IVS standard del dipendente del settore privato.
   * Sopra la prima fascia di retribuzione pensionabile si aggiunge un 1%
   * che colpisce SOLO la parte eccedente.
   * Sopra il massimale non si versa piu' IVS: quella parte di stipendio
   * resta scoperta ai fini contributivi (vale per gli iscritti dal 1996 in poi).
   */
  contributi: {
    aliquotaIvs: 0.0919,
    primaFasciaPensionabile: 56224,
    aliquotaAggiuntiva: 0.01,
    massimaleAnnuo: 122295,
    fonte: {
      titolo: 'INPS, circolare n. 6 del 30 gennaio 2026',
      url: 'https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2026.01.circolare-numero-6-del-30-01-2026_15151.html',
      nota: 'Prima fascia di retribuzione pensionabile 56.224,00 euro (par. 5), massimale annuo della base contributiva 122.295,00 euro (par. 6).'
    }
  },

  /**
   * Detrazione per redditi da lavoro dipendente, art. 13 comma 1 TUIR.
   * Si riduce man mano che il reddito sale e si azzera oltre i 50.000 euro.
   * Il comma 1-bis aggiunge 65 euro nella fascia 25.000 - 35.000 euro.
   */
  detrazioneLavoroDipendente: {
    importoFinoA15000: 1955,
    importoMinimoAnnuo: 690,
    fascia15000a28000: { base: 1910, quotaVariabile: 1190, ampiezza: 13000, limite: 28000 },
    fascia28000a50000: { base: 1910, ampiezza: 22000, limite: 50000 },
    maggiorazione: { importo: 65, da: 25000, a: 35000 },
    fonte: {
      titolo: 'Art. 13, commi 1 e 1-bis, TUIR (D.P.R. 917/1986)',
      url: 'https://www.informazionefiscale.it/detrazioni-lavoro-dipendente-importo-calcolo',
      nota: 'Importi in vigore dal 2024 e confermati per il 2026.'
    }
  },

  /**
   * Taglio del cuneo fiscale, due misure diverse che non si sommano mai.
   *
   * 1) Fino a 20.000 euro: una somma esente che arriva in busta paga e non fa
   *    reddito. La percentuale si applica al reddito di lavoro dipendente.
   * 2) Da 20.000 a 40.000 euro: non e' piu' una somma, diventa una detrazione
   *    che abbatte l'IRPEF. Fissa a 1.000 euro fino a 32.000, poi cala fino
   *    ad azzerarsi a 40.000.
   */
  cuneoFiscale: {
    sommaEsente: [
      { finoA: 8500, percentuale: 0.071 },
      { finoA: 15000, percentuale: 0.053 },
      { finoA: 20000, percentuale: 0.048 }
    ],
    ulterioreDetrazione: {
      importoPieno: 1000,
      da: 20000,
      pienoFinoA: 32000,
      azzeramentoA: 40000
    },
    fonte: {
      titolo: 'Legge 30 dicembre 2024 n. 207 (legge di bilancio 2025), art. 1 commi 4-9',
      url: 'https://www.coverflex.com/it/blog/taglio-cuneo-fiscale',
      nota: 'Misura strutturale, confermata per il 2026.'
    }
  },

  /**
   * Trattamento integrativo, il vecchio "bonus 100 euro".
   * Sopravvive accanto al taglio del cuneo, ma solo sotto i 28.000 euro
   * e solo se il lavoratore ha imposta abbastanza alta da "assorbire" le detrazioni.
   */
  trattamentoIntegrativo: {
    importoAnnuo: 1200,
    limiteReddito: 15000,
    limiteRedditoSecondaFascia: 28000,
    scontoCapienza: 75,
    fonte: {
      titolo: 'Art. 1, commi 1 e 2, D.L. 5 febbraio 2020 n. 3',
      url: 'https://fiscomania.com/trattamento-integrativo-come-funziona/',
      nota: 'Confermato per il 2026, soglie invariate.'
    }
  },

  /**
   * Addizionale regionale, Lombardia.
   * Funziona come l'IRPEF: aliquote per scaglioni, ognuna sulla sua fetta.
   */
  addizionaleRegionale: {
    regione: 'Lombardia',
    scaglioni: [
      { fino: 15000, aliquota: 0.0123 },
      { fino: 28000, aliquota: 0.0158 },
      { fino: 50000, aliquota: 0.0172 },
      { fino: Infinity, aliquota: 0.0173 }
    ],
    fonte: {
      titolo: 'Dipartimento delle Finanze (MEF), aliquote addizionale regionale IRPEF - Lombardia, pubblicazione 28 gennaio 2026',
      url: 'https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/addregirpef/addregirpef.php?reg=10',
      nota: 'Base normativa: art. 72, comma 1, legge regionale Lombardia 14 luglio 2003 n. 10.'
    }
  },

  /**
   * Addizionale comunale, Milano.
   * Attenzione al meccanismo: sotto i 23.000 euro non si paga niente, ma appena
   * si supera la soglia si paga lo 0,80% su TUTTO l'imponibile, non solo
   * sull'eccedenza. Non e' una franchigia, e' una esenzione secca.
   */
  addizionaleComunale: {
    comune: 'Milano',
    aliquota: 0.008,
    sogliaEsenzione: 23000,
    esenzioneSecca: true,
    fonte: {
      titolo: 'Comune di Milano, addizionale comunale IRPEF (delibera di Consiglio comunale n. 46 del 28 settembre 2020)',
      url: 'https://www.comune.milano.it/aree-tematiche/tributi/addizionale-comunale-irpef',
      nota: 'Aliquota 0,80%. Esenzione totale fino a 23.000 euro di imponibile: il Comune specifica che non equivale a una deduzione.'
    }
  },

  /**
   * Quante buste paga all'anno. Serve solo a dividere il netto annuo,
   * non cambia di un euro il totale delle tasse.
   */
  mensilita: {
    valoriAmmessi: [12, 13, 14],
    predefinito: 14
  }
};
