/**
 * Collegamento tra la pagina e il modulo di calcolo.
 *
 * Qui dentro non c'e' nessuna regola fiscale: questo file legge il form,
 * chiama calcolaNetto e disegna il risultato. Se domani cambia una aliquota
 * si tocca parametri-2026.js, non questo file.
 */

import { calcolaNetto } from './calcolo.js';
import { PARAMETRI_2026 } from './parametri-2026.js';

const modulo = document.getElementById('modulo-calcolo');
const campoRal = document.getElementById('ral');
const campoMensilita = document.getElementById('mensilita');
const messaggioErrore = document.getElementById('errore-ral');

/* Numeri sempre con il separatore delle migliaia, anche a quattro cifre:
   nelle colonne incolonnate "3.217" si legge meglio di "3217". */
const formatoTondo = new Intl.NumberFormat('it-IT', {
  style: 'currency', currency: 'EUR',
  minimumFractionDigits: 0, maximumFractionDigits: 0, useGrouping: 'always'
});
const formatoPreciso = new Intl.NumberFormat('it-IT', {
  style: 'currency', currency: 'EUR',
  minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always'
});

const euro = (v) => formatoTondo.format(v);
const euroPreciso = (v) => formatoPreciso.format(v);
const percentuale = (v, decimali = 1) => `${(v * 100).toFixed(decimali).replace('.', ',')}%`;

/* ------------------------------------------------------------------ input */

/** Accetta "35.000", "35000", "35 000", "35.000,50". */
function leggiRal(testo) {
  const pulito = String(testo).trim().replace(/[\s.]/g, '').replace(',', '.');
  if (pulito === '') return NaN;
  const numero = Number(pulito);
  return Number.isFinite(numero) ? numero : NaN;
}

function formattaCampo() {
  const valore = leggiRal(campoRal.value);
  if (Number.isFinite(valore) && valore > 0) {
    campoRal.value = new Intl.NumberFormat('it-IT', {
      maximumFractionDigits: 0, useGrouping: 'always'
    }).format(valore);
  }
}

function mostraErrore(testo) {
  messaggioErrore.textContent = testo;
  messaggioErrore.hidden = false;
}

function nascondiErrore() {
  messaggioErrore.hidden = true;
  messaggioErrore.textContent = '';
}

/* --------------------------------------------------------- costruzione DOM */

function elemento(tag, classe, testo) {
  const nodo = document.createElement(tag);
  if (classe) nodo.className = classe;
  if (testo !== undefined) nodo.textContent = testo;
  return nodo;
}

function creaIntestazioneBlocco(numero, titolo, sottotitolo) {
  const blocco = elemento('div', 'intestazione-blocco');
  blocco.appendChild(elemento('span', 'numero-blocco', numero));
  const testi = elemento('div');
  testi.appendChild(elemento('p', 'titolo-blocco', titolo));
  if (sottotitolo) testi.appendChild(elemento('p', 'sottotitolo-blocco', sottotitolo));
  blocco.appendChild(testi);
  return blocco;
}

function chevron() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 12 8');
  svg.setAttribute('class', 'chevron');
  svg.setAttribute('aria-hidden', 'true');
  const percorso = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  percorso.setAttribute('d', 'M1 1.5L6 6.5L11 1.5');
  percorso.setAttribute('fill', 'none');
  percorso.setAttribute('stroke', 'currentColor');
  percorso.setAttribute('stroke-width', '1.6');
  percorso.setAttribute('stroke-linecap', 'round');
  svg.appendChild(percorso);
  return svg;
}

/**
 * Una riga del percorso lordo -> netto.
 * L'importo e' sempre in valore assoluto: il segno a sinistra dice se la voce
 * si aggiunge o si toglie, cosi' la colonna dei numeri resta pulita.
 * Se la riga riceve un dettaglio diventa apribile: e' il punto in cui l'utente
 * puo' controllare il conto invece di fidarsi del totale.
 */
function creaRiga({ segno, titolo, sottotitolo, importo, dettaglio, tipo }) {
  const riga = elemento('div', 'riga');
  if (tipo === 'totale') riga.classList.add('riga-totale');
  if (tipo === 'parziale') riga.classList.add('riga-evidenziata');

  const apribile = Boolean(dettaglio);
  const testa = elemento(apribile ? 'button' : 'div', 'riga-testa');
  if (apribile) {
    testa.type = 'button';
    testa.setAttribute('aria-expanded', 'false');
  }

  testa.appendChild(elemento('span', 'segno', segno || ''));

  const nome = elemento('span', 'nome-voce');
  const titoloVoce = elemento('span', 'titolo-voce');
  titoloVoce.appendChild(document.createTextNode(titolo));
  if (apribile) titoloVoce.appendChild(chevron());
  nome.appendChild(titoloVoce);
  if (sottotitolo) nome.appendChild(elemento('span', 'sotto-voce', sottotitolo));
  testa.appendChild(nome);

  testa.appendChild(elemento('span', 'importo-voce', euroPreciso(Math.abs(importo))));
  riga.appendChild(testa);

  if (apribile) {
    const corpo = elemento('div', 'dettaglio-riga');
    corpo.hidden = true;

    if (dettaglio.avviso) corpo.appendChild(elemento('p', 'avviso-soglia', dettaglio.avviso));
    if (dettaglio.testo) corpo.appendChild(elemento('p', null, dettaglio.testo));

    for (const formula of dettaglio.formule || []) {
      corpo.appendChild(elemento('span', 'formula', formula));
    }

    if (dettaglio.fonte) {
      const fonte = elemento('div', 'riferimento-fonte');
      const riferimento = elemento('p');
      riferimento.appendChild(document.createTextNode('Fonte: '));
      const link = elemento('a', null, dettaglio.fonte.titolo);
      link.href = dettaglio.fonte.url;
      link.target = '_blank';
      link.rel = 'noopener';
      riferimento.appendChild(link);
      fonte.appendChild(riferimento);
      if (dettaglio.fonte.nota) fonte.appendChild(elemento('p', 'fonte-nota', dettaglio.fonte.nota));
      corpo.appendChild(fonte);
    }

    riga.appendChild(corpo);
    testa.addEventListener('click', () => {
      const aperto = testa.getAttribute('aria-expanded') === 'true';
      testa.setAttribute('aria-expanded', String(!aperto));
      riga.classList.toggle('riga-aperta', !aperto);
      corpo.hidden = aperto;
    });
  }

  return riga;
}

/* ------------------------------------------------------------- risultato */

function disegnaSintesi(r) {
  document.getElementById('netto-annuo').textContent = euro(r.nettoAnnuo);
  document.getElementById('netto-mensile').textContent = euro(r.nettoMensile);
  document.getElementById('etichetta-mensilita').textContent = `${r.input.mensilita} mensilità`;

  /* La barra ripartisce tutto quello che passa dalla busta paga: la RAL piu'
     le somme esenti che il datore aggiunge. Cosi' le fette sommano davvero
     al netto mostrato sopra, senza scarti da spiegare. */
  const totale = r.input.ral + r.sommeEsenti.totale;
  const nettoBase = r.nettoAnnuo - r.sommeEsenti.totale;
  const quota = (valore) => `${(valore / totale) * 100}%`;

  document.getElementById('fetta-netto').style.width = quota(Math.max(0, nettoBase));
  document.getElementById('fetta-esenti').style.width = quota(r.sommeEsenti.totale);
  document.getElementById('fetta-contributi').style.width = quota(r.contributi.totale);
  document.getElementById('fetta-imposte').style.width = quota(r.totaleImposte);

  document.getElementById('legenda-netto').textContent = euro(r.nettoAnnuo);
  document.getElementById('legenda-contributi').textContent = euro(r.contributi.totale);
  document.getElementById('legenda-imposte').textContent = euro(r.totaleImposte);

  const voceEsenti = document.getElementById('voce-esenti');
  voceEsenti.hidden = r.sommeEsenti.totale === 0;
  document.getElementById('legenda-esenti').textContent = euro(r.sommeEsenti.totale);

  document.getElementById('peso-trattenute').textContent = percentuale(r.indicatori.pesoTrattenute);
  document.getElementById('aliquota-marginale').textContent =
    percentuale(r.indicatori.aliquotaMarginaleIrpef, 0);
}

function disegnaTabella(r) {
  const contenitore = document.getElementById('tabella-calcolo');
  contenitore.replaceChildren();
  const p = PARAMETRI_2026;

  /* ---- Passo 1: dal lordo all'imponibile ---- */
  contenitore.appendChild(creaIntestazioneBlocco(
    '01', 'Su quanto si pagano le tasse',
    'i contributi si tolgono prima, l\'IRPEF non si calcola sul lordo pieno'
  ));

  contenitore.appendChild(creaRiga({
    segno: '',
    titolo: 'Retribuzione annua lorda',
    sottotitolo: 'la cifra scritta sul contratto',
    importo: r.input.ral
  }));

  contenitore.appendChild(creaRiga({
    segno: '−',
    titolo: 'Contributi previdenziali INPS',
    sottotitolo: 'quota a carico del lavoratore',
    importo: r.contributi.totale,
    dettaglio: {
      testo: 'Sono soldi che vanno alla pensione, non tasse. Escono dal lordo e abbassano anche il reddito su cui poi si calcola l\'IRPEF.',
      formule: r.contributi.voci.map((v) => `${v.voce}: ${v.spiegazione} = ${euroPreciso(v.importo)}`),
      fonte: p.contributi.fonte
    }
  }));

  contenitore.appendChild(creaRiga({
    segno: '=',
    titolo: 'Imponibile fiscale',
    sottotitolo: 'il reddito su cui si calcolano le tasse',
    importo: r.imponibileFiscale,
    tipo: 'parziale'
  }));

  /* ---- Passo 2: quanta IRPEF ---- */
  contenitore.appendChild(creaIntestazioneBlocco(
    '02', 'Quanta IRPEF',
    'prima l\'imposta piena sugli scaglioni, poi gli sconti'
  ));

  contenitore.appendChild(creaRiga({
    segno: '',
    titolo: 'IRPEF lorda',
    sottotitolo: 'tre aliquote, ognuna sulla sua fetta di reddito',
    importo: r.irpefLorda.totale,
    dettaglio: {
      testo: 'Ogni aliquota colpisce solo la parte di reddito che entra nel suo scaglione, non tutto lo stipendio.',
      formule: r.irpefLorda.dettaglio.map(
        (d) => `${percentuale(d.aliquota, 0)} su ${euroPreciso(d.imponibileNelloScaglione)} = ${euroPreciso(d.imposta)}`
      ),
      fonte: p.irpef.fonte
    }
  }));

  const formuleDetrazioni = [
    `Detrazione da lavoro dipendente: ${r.detrazioni.lavoroDipendente.spiegazione} = ${euroPreciso(r.detrazioni.lavoroDipendente.totale)}`
  ];
  if (r.detrazioni.ulterioreDetrazioneCuneo.importo > 0) {
    formuleDetrazioni.push(
      `Ulteriore detrazione, taglio del cuneo: ${r.detrazioni.ulterioreDetrazioneCuneo.spiegazione} = ${euroPreciso(r.detrazioni.ulterioreDetrazioneCuneo.importo)}`
    );
  }

  contenitore.appendChild(creaRiga({
    segno: '−',
    titolo: 'Detrazioni',
    sottotitolo: 'sconti che si tolgono dall\'imposta, non dal reddito',
    importo: r.detrazioni.totale,
    dettaglio: {
      testo: 'Le detrazioni abbassano l\'imposta già calcolata. Non possono farla scendere sotto zero: la parte che avanza si perde.',
      avviso: r.detrazioni.nonGodute > 0
        ? `${euroPreciso(r.detrazioni.nonGodute)} di detrazioni restano inutilizzate, perché l'imposta è già azzerata.`
        : null,
      formule: formuleDetrazioni,
      fonte: p.detrazioneLavoroDipendente.fonte
    }
  }));

  contenitore.appendChild(creaRiga({
    segno: '=',
    titolo: 'IRPEF netta',
    sottotitolo: 'l\'imposta davvero dovuta',
    importo: r.irpefNetta,
    tipo: 'parziale'
  }));

  /* ---- Passo 3: il netto ---- */
  contenitore.appendChild(creaIntestazioneBlocco(
    '03', 'Il netto in tasca',
    'dal lordo si tolgono contributi e imposte, si aggiungono le somme esenti'
  ));

  contenitore.appendChild(creaRiga({
    segno: '',
    titolo: 'Retribuzione annua lorda',
    importo: r.input.ral
  }));

  contenitore.appendChild(creaRiga({
    segno: '−',
    titolo: 'Contributi previdenziali INPS',
    importo: r.contributi.totale
  }));

  contenitore.appendChild(creaRiga({
    segno: '−',
    titolo: 'IRPEF netta',
    importo: r.irpefNetta
  }));

  contenitore.appendChild(creaRiga({
    segno: '−',
    titolo: `Addizionale regionale ${r.addizionali.regionale.regione}`,
    sottotitolo: 'aliquote per scaglioni, come l\'IRPEF',
    importo: r.addizionali.regionale.totale,
    dettaglio: {
      testo: 'Si calcola sull\'imponibile e non sull\'imposta, quindi le detrazioni non la riducono.',
      formule: r.addizionali.regionale.dettaglio.map(
        (d) => `${percentuale(d.aliquota, 2)} su ${euroPreciso(d.imponibileNelloScaglione)} = ${euroPreciso(d.imposta)}`
      ),
      fonte: p.addizionaleRegionale.fonte
    }
  }));

  const soglia = p.addizionaleComunale.sogliaEsenzione;
  const distanzaSoglia = r.imponibileFiscale - soglia;
  contenitore.appendChild(creaRiga({
    segno: '−',
    titolo: `Addizionale comunale ${r.addizionali.comunale.comune}`,
    sottotitolo: r.addizionali.comunale.totale === 0
      ? 'sotto la soglia di esenzione'
      : '0,80% sull\'intero imponibile',
    importo: r.addizionali.comunale.totale,
    dettaglio: {
      avviso: distanzaSoglia > 0 && distanzaSoglia < 2000
        ? `Effetto soglia: l'imponibile supera i ${euro(soglia)} di appena ${euroPreciso(distanzaSoglia)}, e questo fa scattare l'aliquota su tutto. Chi resta sotto la soglia non paga niente.`
        : null,
      testo: r.addizionali.comunale.spiegazione,
      fonte: p.addizionaleComunale.fonte
    }
  }));

  if (r.sommeEsenti.cuneoFiscale.importo > 0) {
    contenitore.appendChild(creaRiga({
      segno: '+',
      titolo: 'Somma esente, taglio del cuneo',
      sottotitolo: 'arriva in busta paga e non fa reddito',
      importo: r.sommeEsenti.cuneoFiscale.importo,
      dettaglio: {
        testo: 'Sotto i 20.000 euro il beneficio non passa dalle detrazioni: è una somma che il datore aggiunge e che non viene tassata.',
        formule: [r.sommeEsenti.cuneoFiscale.spiegazione],
        fonte: p.cuneoFiscale.fonte
      }
    }));
  }

  if (r.sommeEsenti.trattamentoIntegrativo.importo > 0) {
    contenitore.appendChild(creaRiga({
      segno: '+',
      titolo: 'Trattamento integrativo',
      sottotitolo: 'il vecchio bonus in busta paga',
      importo: r.sommeEsenti.trattamentoIntegrativo.importo,
      dettaglio: {
        testo: r.sommeEsenti.trattamentoIntegrativo.spiegazione,
        fonte: p.trattamentoIntegrativo.fonte
      }
    }));
  }

  contenitore.appendChild(creaRiga({
    segno: '=',
    titolo: 'Netto annuo',
    sottotitolo: `pari a ${euroPreciso(r.nettoMensile)} per ${r.input.mensilita} mensilità`,
    importo: r.nettoAnnuo,
    tipo: 'totale'
  }));
}

function disegnaScaglioni(r) {
  const contenitore = document.getElementById('tabella-scaglioni');
  contenitore.replaceChildren();

  const righeAttive = r.irpefLorda.dettaglio.filter((d) => d.imponibileNelloScaglione > 0);
  const massimo = Math.max(...righeAttive.map((d) => d.imponibileNelloScaglione), 1);

  for (const d of righeAttive) {
    const riga = elemento('div', 'scaglione');

    const intervallo = d.a === Infinity ? `oltre ${euro(d.da)}` : `${euro(d.da)} - ${euro(d.a)}`;

    const etichetta = elemento('span', 'scaglione-aliquota');
    etichetta.appendChild(elemento('strong', null, percentuale(d.aliquota, 0)));
    etichetta.appendChild(elemento('span', 'scaglione-intervallo', intervallo));
    riga.appendChild(etichetta);

    const barra = elemento('div', 'scaglione-barra');
    const riempimento = elemento('div', 'scaglione-riempimento');
    riempimento.style.width = `${(d.imponibileNelloScaglione / massimo) * 100}%`;
    barra.appendChild(riempimento);
    riga.appendChild(barra);

    const importo = elemento('span', 'scaglione-importo');
    importo.appendChild(elemento('span', null, `${euro(d.imponibileNelloScaglione)} tassati`));
    importo.appendChild(elemento('span', 'scaglione-imposta', `${euroPreciso(d.imposta)} di imposta`));
    riga.appendChild(importo);
    contenitore.appendChild(riga);
  }
}

function disegnaFonti() {
  const contenitore = document.getElementById('elenco-fonti');
  if (!contenitore || contenitore.children.length > 0) return;

  const elenco = [
    ['IRPEF', PARAMETRI_2026.irpef.fonte],
    ['Contributi INPS', PARAMETRI_2026.contributi.fonte],
    ['Detrazioni', PARAMETRI_2026.detrazioneLavoroDipendente.fonte],
    ['Taglio del cuneo', PARAMETRI_2026.cuneoFiscale.fonte],
    ['Trattamento integrativo', PARAMETRI_2026.trattamentoIntegrativo.fonte],
    ['Addizionale regionale', PARAMETRI_2026.addizionaleRegionale.fonte],
    ['Addizionale comunale', PARAMETRI_2026.addizionaleComunale.fonte]
  ];

  for (const [argomento, fonte] of elenco) {
    const riga = elemento('li');
    riga.appendChild(elemento('span', 'fonte-argomento', argomento));

    const corpo = elemento('div', 'fonte-corpo');
    const paragrafo = elemento('p');
    const link = elemento('a', null, fonte.titolo);
    link.href = fonte.url;
    link.target = '_blank';
    link.rel = 'noopener';
    paragrafo.appendChild(link);
    corpo.appendChild(paragrafo);
    if (fonte.nota) corpo.appendChild(elemento('p', 'fonte-nota', fonte.nota));

    riga.appendChild(corpo);
    contenitore.appendChild(riga);
  }
}

/* ------------------------------------------------------------------ ciclo */

function esegui() {
  const ral = leggiRal(campoRal.value);
  const mensilita = Number(campoMensilita.value);

  if (!Number.isFinite(ral) || ral <= 0) {
    mostraErrore('Scrivi una RAL valida, per esempio 35.000.');
    return;
  }
  if (ral > 10000000) {
    mostraErrore('Cifra troppo alta per un prototipo. Prova con un valore realistico.');
    return;
  }

  nascondiErrore();
  formattaCampo();

  const risultato = calcolaNetto(ral, { mensilita });
  disegnaSintesi(risultato);
  disegnaTabella(risultato);
  disegnaScaglioni(risultato);
}

modulo.addEventListener('submit', (evento) => {
  evento.preventDefault();
  esegui();
});

/* Cambiare le mensilita' non cambia le tasse, cambia solo la divisione:
   aggiornare subito evita di far ricliccare "Calcola" per una divisione. */
campoMensilita.addEventListener('change', esegui);
campoRal.addEventListener('blur', formattaCampo);

/* Animazione di ingresso, discreta e disattivabile dalle preferenze di sistema. */
function preparaAnimazioni() {
  const blocchi = document.querySelectorAll('.pannello, .sezione-testo');
  const osservatore = new IntersectionObserver(
    (voci) => {
      for (const voce of voci) {
        if (voce.isIntersecting) {
          voce.target.classList.add('visibile');
          osservatore.unobserve(voce.target);
        }
      }
    },
    { rootMargin: '0px 0px -40px 0px' }
  );

  blocchi.forEach((blocco, indice) => {
    blocco.classList.add('entra');
    blocco.style.transitionDelay = `${Math.min(indice, 4) * 60}ms`;
    osservatore.observe(blocco);
  });

  /* Rete di sicurezza: se per qualsiasi motivo l'osservatore non scatta
     (arrivo diretto su un'ancora, ripristino della posizione di scroll,
     browser che non lo supporta) il contenuto deve comparire lo stesso.
     Un'animazione non deve mai poter nascondere la pagina. */
  setTimeout(() => blocchi.forEach((blocco) => blocco.classList.add('visibile')), 1500);
}

disegnaFonti();
preparaAnimazioni();
esegui();
