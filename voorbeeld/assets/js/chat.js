/* Zoekhulp (chat) — zoekt alleen in de teksten van dyslexiecentraal.nl (window.KENNIS, gemaakt door build/crawl.mjs).
   Geen AI-model en geen server: de vraag wordt in de browser vergeleken met alle passages.
   Wordt pas geladen als iemand de zoekhulp opent (zie app.js, blok "Zoekhulp"). */
(function (root) {
  'use strict';
  var HOST = 'https://dyslexiecentraal.nl';
  // Op een losse pagina (data-chat-inline, bijvoorbeeld op een andere site) wijst "contact" naar dyslexiecentraal.nl zelf.
  var INLINE = typeof document !== 'undefined' && document.querySelector('[data-chat-inline]');
  var CONTACT = INLINE ? HOST + '/contact' : 'contact.html';

  /* ---------- Taal ---------- */
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\bhoe lang\b/g, 'hoelang').replace(/\bnie\b/g, 'niet').replace(/\bipv\b/g, 'in plaats van').replace(/\bmn\b/g, 'mijn'); }
  var STOP = {};
  ('de het een en of is van voor in op bij mijn mij me ik je jij jou jouw wat hoe wie waar wanneer welke welk kan kun kunnen moet moeten mag mogen er te met aan dat die dit deze zijn ben bent was waren heeft hebben heb hebt om als ook wel niet geen nog naar u uw we wij ze zij hij haar hem zo dan door al alle meer veel heel erg zeer iets iemand ons onze men word wordt worden werd krijgt krijg krijgen gaat ga gaan doe doet doen kom komt komen zou zouden willen wil wilt weet weten graag even toch eigenlijk precies nou dus maar want omdat laat laten zit zitten nu staat staan zie zien of hier daar daarvan hierover over tot uit zich sinds tegen tussen onder boven via per elke elk ieder iedere welk waarom hoeveel hoelang welke beste goed goede info informatie vraag vragen vertel uitleg leg uit').split(' ').forEach(function (w) { STOP[w] = 1; });
  // Woorden die een vraagwoord zijn maar wel betekenis dragen, houden we apart.
  function stem(w) {
    if (w.length < 5 || /^\d+$/.test(w)) return w;
    if (/heden$/.test(w)) return w.slice(0, -5) + 'heid';
    if (/ingen$/.test(w)) return w.slice(0, -2);
    if (/eren$/.test(w) && w.length > 7) w = w.slice(0, -2);
    else if (/(en|es)$/.test(w) && w.length > 5) w = w.slice(0, -2);
    else if (/[^s']s$/.test(w)) w = w.slice(0, -1);
    else if (/e$/.test(w)) w = w.slice(0, -1);
    if (/([bdfgklmnprtvz])\1$/.test(w)) w = w.slice(0, -1);
    return w;
  }
  function stems(s) { var o = {}; toks(s).forEach(function (t) { o[stem(t)] = 1; }); return o; }
  function toks(s) { return norm(s).split(' ').filter(function (t) { return t.length > 1 && !STOP[t]; }); }

  // Synoniemen en spreektaal → woorden die op dyslexiecentraal.nl staan. Sleutels en waarden worden gestemd.
  var SYN_RAW = {
    kosten: 'vergoeding vergoed betaalt betalen gemeente', kost: 'kosten vergoeding vergoed betaalt', betalen: 'vergoeding vergoed kosten gemeente', betaalt: 'vergoeding vergoed kosten gemeente',
    geld: 'kosten vergoeding vergoed', gratis: 'vergoed vergoeding', prijs: 'kosten', duur: 'kosten', vergoeding: 'vergoed betaalt gemeente', vergoed: 'vergoeding betaalt gemeente',
    verzekering: 'vergoed vergoeding gemeente zorgverzekeraar', zorgverzekeraar: 'vergoed gemeente', basisverzekering: 'vergoed gemeente',
    test: 'onderzoek diagnostiek toets', testen: 'onderzoek diagnostiek', getest: 'onderzoek diagnostiek', diagnose: 'diagnostiek onderzoek', diagnostisch: 'diagnostiek onderzoek',
    vaststellen: 'diagnostiek onderzoek', aantonen: 'diagnostiek onderzoek hardnekkigheid', laten: 'onderzoek',
    verklaring: 'dyslexieverklaring', dyslexiepas: 'dyslexieverklaring', pasje: 'dyslexieverklaring',
    software: 'hulpmiddel voorleessoftware compenserende', programma: 'hulpmiddel software', laptop: 'hulpmiddel compenserende', computer: 'hulpmiddel compenserende', ict: 'hulpmiddel',
    voorlezen: 'voorleessoftware voorleesmogelijkheden voorlees', voorleesprogramma: 'voorleessoftware', claroread: 'voorleessoftware', kurzweil: 'voorleessoftware', daisy: 'voorleessoftware',
    hulpmiddelen: 'compenserende dispenserende faciliteiten', aanpassingen: 'faciliteiten compenserende dispenserende', faciliteit: 'faciliteiten compenserende',
    vrijstelling: 'dispensatie dispenserende ontheffing', ontheffing: 'dispensatie dispenserende', extra: 'verlenging', tijdverlenging: 'tijd verlenging', tijd: 'verlenging tijdverlenging', langer: 'tijd verlenging',
    middelbare: 'voortgezet vo', brugklas: 'overstap voortgezet vo', vo: 'voortgezet', voortgezet: 'vo', havo: 'voortgezet vo', vwo: 'voortgezet vo', vmbo: 'voortgezet vo',
    basisschool: 'basisonderwijs po', lagere: 'basisonderwijs po', po: 'basisonderwijs', mbo: 'beroepsonderwijs', hbo: 'hoger', universiteit: 'hoger', studie: 'hoger beroepsonderwijs',
    examen: 'eindexamen examens centraal', eindexamen: 'examen examens', cse: 'eindexamen centraal', eindtoets: 'doorstroomtoets', cito: 'doorstroomtoets toets',
    therapie: 'behandeling', therapeut: 'behandelaar behandeling', behandelen: 'behandeling', behandeltraject: 'behandeling', remedial: 'begeleiding', rt: 'begeleiding remedial',
    juf: 'leraar leerkracht', meester: 'leraar leerkracht', docent: 'leraar', leerkracht: 'leraar', leraar: 'leerkracht docent', mentor: 'docent leraar', ib: 'intern begeleider', ibr: 'intern begeleider',
    zoon: 'kind leerling', dochter: 'kind leerling', kind: 'leerling', kinderen: 'kind leerling', leerling: 'kind', puber: 'leerling', zoontje: 'kind', dochtertje: 'kind', tiener: 'leerling',
    ouder: 'ouders', moeder: 'ouders', vader: 'ouders', papa: 'ouders', mama: 'ouders',
    dyslectie: 'dyslexie', dislexie: 'dyslexie', dislectie: 'dyslexie', dyslectisch: 'dyslexie', dyslect: 'dyslexie', dyslecticus: 'dyslexie',
    eed: 'ernstige enkelvoudige ed vergoede', ed: 'ernstige eed', vergoede: 'eed ernstige', ernstig: 'ernstige eed', enkelvoudig: 'enkelvoudige eed',
    erfelijk: 'erfelijkheid erfelijke familie', oorzaak: 'oorzaken ontstaan', ontstaat: 'oorzaak ontstaan', komt: 'oorzaak',
    kenmerk: 'kenmerken signalen', signaal: 'signalen kenmerken', symptomen: 'kenmerken signalen', herkennen: 'signalen kenmerken signaleren', merken: 'signalen kenmerken',
    lezen: 'lees leesproblemen', spellen: 'spelling', spelling: 'spellen', schrijven: 'spelling', leesprobleem: 'leesproblemen',
    hulp: 'begeleiding ondersteuning behandeling', helpen: 'begeleiding ondersteuning', ondersteuning: 'begeleiding', begeleiding: 'ondersteuning',
    dossier: 'leerlingdossier', aanvraag: 'doorverwijzing aanmelding', aanmelden: 'doorverwijzing aanmelding', doorverwijzen: 'doorverwijzing', verwijzen: 'doorverwijzing', verwijzing: 'doorverwijzing',
    protocol: 'protocollen', protocollen: 'protocol', engels: 'talen vreemde', frans: 'talen vreemde', duits: 'talen vreemde', talen: 'vreemde',
    rekenen: 'dyscalculie', dyscalculie: 'rekenen', thuis: 'ouders', school: 'onderwijs', ziekenhuis: 'zorg', zorgaanbieder: 'zorg behandelaar', gemeente: 'vergoed jeugdwet',
    achterstand: 'achterstand hardnekkigheid', hardnekkig: 'hardnekkigheid', niveau: 'ondersteuningsniveau', ondersteuningsniveau: 'niveau', cluster: 'speciaal',
    wet: 'wetgeving regels', regels: 'wetgeving', rechten: 'recht wetgeving', recht: 'rechten', mag: 'recht', boek: 'boeken', boeken: 'leesboeken', lezenboek: 'leesboeken',
    scan: 'scan zelfevaluatie', leesplezier: 'leesmotivatie', motivatie: 'leesmotivatie',
    // werkwoordsvormen en spreektaal
    vergoedt: 'vergoeding vergoed betaalt kosten', terugbetaald: 'vergoed vergoeding', declareren: 'vergoed vergoeding', betaal: 'betaalt vergoeding kosten',
    leest: 'lezen lees leesproblemen', spelt: 'spellen spelling', schrijft: 'spelling schrijven', langzaam: 'tempo traag leestempo', traag: 'tempo leestempo',
    luisterboek: 'luisterboeken voorleessoftware', audioboek: 'luisterboeken', tablet: 'hulpmiddel', dicteren: 'spraakherkenning', dictee: 'spelling',
    faalangst: 'zelfbeeld zelfvertrouwen', onzeker: 'zelfbeeld zelfvertrouwen', zelfvertrouwen: 'zelfbeeld', gepest: 'pesten', stress: 'emotioneel zelfbeeld',
    blijven: 'doubleren zittenblijven', zittenblijven: 'doubleren', doubleren: 'zittenblijven', overgang: 'overstap', overstappen: 'overstap',
    toets: 'toetsen toetsing', toetsen: 'toets toetsing', proefwerk: 'toets toetsen', overhoring: 'toets',
    volwassene: 'volwassenen', werk: 'werkgever werkplek', baan: 'werk werkgever', sollicitatie: 'werk werkgever',
    belgie: 'buitenland', buitenland: 'buitenland', aanmelden: 'meldt aanmelding aangemeld', aanmeldt: 'meldt aanmelding', meldt: 'aanmelden aanmelding',
    kwijt: 'nieuwe geldig', verloren: 'nieuwe geldig', telt: 'geldig', uitkomen: 'uitkomsten uitkomst', uitkomst: 'uitkomsten', resultaat: 'uitkomsten uitkomst',
    voorleessoftware: 'hulpmiddel hulpmiddelen voorlezen', effectief: 'effectieve effectiviteit', basisschoolkinderen: 'basisschoolleerlingen basisonderwijs', basisschoolkind: 'basisschoolleerlingen basisonderwijs',
    tieners: 'leerlingen voortgezet', meertalig: 'meertaligheid', tweetalig: 'meertaligheid meertalig', thuistaal: 'meertaligheid', turks: 'meertaligheid', arabisch: 'meertaligheid', pools: 'meertaligheid',
    weigert: 'recht wetgeving verplicht', verplicht: 'wetgeving recht', klacht: 'klachtenregeling geschil', bezwaar: 'klacht'
  };
  var SYN = {};
  Object.keys(SYN_RAW).forEach(function (k) {
    var key = stem(norm(k));
    SYN[key] = (SYN[key] || []).concat(SYN_RAW[k].split(' ').map(function (w) { return stem(norm(w)); }));
  });

  function lev1(a, b) {
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    var i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
    if (i === la && i === lb) return true;
    if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return la > lb ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
  }

  /* ---------- Index ---------- */
  var IDX = null;
  function build(K) {
    var docs = [], df = {}, total = 0;
    K.d.forEach(function (row, i) {
      var page = K.p[row[0]], h = row[1], x = row[2];
      var tf = {}, len = 0;
      var add = function (s, w) { toks(s).forEach(function (t) { var st = stem(t); tf[st] = (tf[st] || 0) + w; len += 1; }); };
      add(page[1], 2.5); add(h, 2); add(x, 1);
      Object.keys(tf).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
      total += len;
      // Het kopje dat de vraag is ("Wie betaalt een dyslexieonderzoek?"), ook als er nog een subkopje onder staat.
      var hp = h ? h.split(' › ') : [page[1]];
      var lh = hp.filter(function (p) { return /\?$/.test(p); }).pop() || hp[hp.length - 1];
      docs.push({ i: i, u: page[0], t: page[1], h: h, x: x, tf: tf, len: len, hq: stems(hp.join(' ')), nlh: norm(lh).replace(/^\d+ /, ''), hs: stems(page[1] + " " + h), fs: stems(x.slice(0, 160)),
        nh: ' ' + norm(h) + ' ', nx: ' ' + norm(x.slice(0, 160)) + ' ', nt: ' ' + norm(page[1]) + ' ', nf: ' ' + norm(page[1] + ' ' + h + ' ' + x) + ' ',
        news: /^\/actueel\//.test(page[0]), cas: /^\/(leren|stimuleringsprogramma|vo-|webinar)/.test(page[0]), pub: /^\/(ouders|leerlingen|faq)\//.test(page[0]), faq: /^\/faq\//.test(page[0]) || /\?$/.test(h), fac: facetsOf(norm(page[1] + ' ' + h)), facAny: false });
      docs[docs.length - 1].facAny = Object.keys(docs[docs.length - 1].fac).length > 0;
    });
    var N = docs.length, idf = {};
    Object.keys(df).forEach(function (t) { idf[t] = Math.log(1 + (N - df[t] + 0.5) / (df[t] + 0.5)); });
    var vocab = Object.keys(df);
    IDX = { docs: docs, idf: idf, vocab: vocab, avg: total / N, N: N, maxIdf: Math.log(1 + (N - 0.5) / 1.5) };
    return IDX;
  }

  // Elke vraagterm wordt een groep varianten: het woord zelf, synoniemen, tikfout-varianten en samenstellingen.
  function expand(q) {
    var seen = {}, groups = [];
    toks(q).forEach(function (raw) {
      var t = stem(raw);
      if (seen[t]) return; seen[t] = 1;
      var v = {}, cap = {}, put = function (term, w) { if (IDX.idf[term] != null && !(v[term] >= w)) v[term] = w; };
      put(t, 1);
      (SYN[t] || SYN[raw] || []).forEach(function (s) { put(s, 0.7); });
      var known = IDX.idf[t] != null, comp = false;
      if (!known && t.length >= 5) {
        // tikfouten
        IDX.vocab.forEach(function (w) { if (w.length >= 4 && Math.abs(w.length - t.length) <= 1 && lev1(t, w)) put(w, 0.8); });
        // samenstelling in de vraag: "dyslexieonderzoek" → "dyslexie" + "onderzoek"
        for (var k = 3; k <= t.length - 3; k++) {
          var a = t.slice(0, k), b = stem(t.slice(k));
          if (IDX.idf[a] != null && IDX.idf[b] != null && a.length >= 4 && b.length >= 4) { put(a, 0.55); put(b, 0.75); comp = true; (SYN[b] || []).forEach(function (s) { put(s, 0.5); }); }
        }
      }
      if (t.length >= 5) {
        // samenstelling op de site: "verklaring" → "dyslexieverklaring"
        var extra = [];
        // Het laatste deel van een samenstelling is de kern: een dyslexiebehandeling ís een behandeling.
        IDX.vocab.forEach(function (w) { if (w !== t && w.length > t.length + 2 && (w.slice(-t.length) === t || w.indexOf(t) === 0)) extra.push(w); });
        extra.sort(function (a, b) { return IDX.idf[a] - IDX.idf[b]; }).slice(0, 8).forEach(function (w) { put(w, w.slice(-t.length) === t ? 0.8 : known ? 0.4 : 0.55); if (known) cap[w] = IDX.idf[t] * 1.3; });
      }
      var terms = Object.keys(v);
      var gi = terms.length ? Math.max.apply(null, terms.map(function (x) { return Math.min(IDX.idf[x], cap[x] || 99) * v[x]; })) : 0;
      groups.push({ raw: raw, t: t, v: v, cap: cap, terms: terms, idf: terms.length ? gi : IDX.maxIdf * 0.7, known: terms.length > 0, comp: comp && !SYN[t] && !SYN[raw] });
    });
    return groups;
  }

  /* ---------- Schooltype en doelgroep ---------- */
  // Herkent waar een vraag (of een kopje) over gaat, zodat bijvoorbeeld een havo-vraag het vo-antwoord krijgt.
  var FACETS = [
    ['po', 'de basisschool', /\b(basisonderwijs|basisschool|basisscholen|po|sbo|so|groep [1-8]|groep (een|twee|drie|vier|vijf|zes|zeven|acht)|kleuter\w*|doorstroomtoets|eindtoets|cito)\b/],
    ['vo', 'de middelbare school', /\b(voortgezet|middelbare|brugklas\w*|havo|vwo|vmbo|vo|onderbouw|bovenbouw|eindexamen\w*|centraal examen|schoolexamen\w*|gymnasium|atheneum|mavo)\b/],
    ['mbo', 'het mbo', /\b(mbo|beroepsonderwijs)\b/],
    ['ho', 'hbo of universiteit', /\b(hbo|wo|universiteit|hogeschool|hoger onderwijs|student\w*)\b/],
    ['volw', 'volwassenen', /\b(volwassen\w*)\b/]
  ];
  function facetsOf(n) { var o = {}; FACETS.forEach(function (f) { if (f[2].test(n)) o[f[0]] = 1; }); return o; }
  function facetOfQuery(n) { var f = facetsOf(n), k = Object.keys(f); return k.length === 1 ? k[0] : ''; }

  var K1 = 1.2, B = 0.6;
  function score(groups, q, prev, opt) {
    opt = opt || {};
    var nq = norm(q);
    var qform = (nq.match(/^(wat|wie|hoe|waar|wanneer|welke|waarom|mag|kan|moet|is|heeft|krijgt) [a-z]+/) || [''])[0];
    var defn = /^(wat|wie) (is|zijn|betekent|bedoelen|houdt) /.test(nq) || /^(betekenis|definitie) /.test(nq);
    var all = groups.concat(prev || []);
    var gwOf = function (g) { return g.weak ? 0.4 : g.ctx ? 0.55 : 1; };
    // Dekking telt vooral de eigenlijke vraag; achtergrondwoorden uit een verhaal tellen licht mee.
    var cwOf = function (g) { return g.weak ? 0.4 : g.ctx ? 0.2 : 1; };
    // Woordparen uit de vraag ("dyslexie centraal", "extra tijd") die letterlijk in een tekst staan, tellen extra.
    var qw = nq.split(' ').filter(function (w) { return w.length > 1 && !/^(de|het|een|en|of|is|van|in|op|bij|mijn|wat|hoe|wie)$/.test(w); });
    var pairs = [];
    for (var p = 0; p < qw.length - 1; p++) pairs.push(' ' + qw[p] + ' ' + qw[p + 1]);
    var tot = all.reduce(function (s, g) { return s + g.idf * cwOf(g) * (g.known || g.raw.length >= 4 ? 1 : 0.5); }, 0) || 1;
    var qAll = groups.reduce(function (s2, g) { return s2 + (g.weak ? 0 : g.idf * (g.ctx ? 0.55 : 1)); }, 0);
    var out = [];
    IDX.docs.forEach(function (d) {
      var s = 0, cov = 0, hit = 0, inHead = 0, inQ = 0, qW = 0, hitW = {};
      all.forEach(function (g) {
        var best = 0;
        for (var j = 0; j < g.terms.length; j++) {
          var term = g.terms[j], f = d.tf[term];
          if (!f) continue;
          var bm = Math.min(IDX.idf[term], g.cap && g.cap[term] || 99) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * d.len / IDX.avg)) * g.v[term];
          if (bm > best) best = bm;
        }
        if (best > 0) {
          var gw = gwOf(g);
          s += best * gw; cov += g.idf * cwOf(g); hit++;
          if (g.terms.some(function (x) { return g.v[x] >= 0.7 && d.hs[x]; })) inHead++;
          if (!g.weak) g.terms.forEach(function (x) { if (g.v[x] >= 0.7 && d.hq[x] && !hitW[x]) { hitW[x] = 1; inQ++; qW += IDX.idf[x] * (g.ctx ? 0.55 : 1); } });
        }
      });
      if (!hit) return;
      var c = Math.min(1, cov / tot);
      var sc = s * (0.35 + c) * (0.35 + c);
      if (inHead) sc *= 1 + 0.12 * inHead;
      if (d.faq && inHead) sc *= 1.15;
      // Zelfde vraagvorm ("wie betaalt", "wat is", "hoe ziet") in het kopje als in de vraag.
      if (qform && inQ && d.nlh.indexOf(qform) === 0) sc *= 1.35;
      // Kopje lijkt op de vraag; overlap gewogen naar zeldzaamheid: "kind" telt weinig, "dyslexieonderzoek" veel.
      if (inQ) {
        var restW = 0;
        Object.keys(d.hq).forEach(function (x) { if (!hitW[x]) restW += IDX.idf[x] || 0; });
        sc *= 1 + 1.2 * Math.min(1, qW / Math.max(qAll + restW, 0.001));
      }
      if (defn && groups.length && groups.some(function (g) { return !g.ctx && d.fs[g.t]; }) && / (is|zijn|betekent|noemen we) /.test(d.nx)) sc *= 1.3;
      var ph = 0;
      pairs.forEach(function (pp) { if (d.nf.indexOf(pp) > -1) ph++; });
      if (ph) sc *= 1 + 0.3 * Math.min(ph, 3);
      // Schooltype: past het kopje bij de vraag, dan hoger; gaat het kopje over een ander schooltype, dan lager.
      if (opt.facet) {
        if (d.fac[opt.facet]) sc *= 1.3;
        else if (d.facAny) sc *= 0.55;
      }
      if (d.news) sc *= 0.7;
      if (d.cas) sc *= 0.75; // praktijkvoorbeelden en projecten
      if (d.pub) sc *= 1.15; // vraag-en-antwoordpagina's voor ouders, leerlingen en FAQ
      if (d.x.length < 120) sc *= 0.85;
      out.push({ d: d, s: sc, c: c });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out;
  }

  /* ---------- Antwoord samenstellen ---------- */
  var SMALL = [
    [/^(hoi|hallo|hey|hee|hi|goedemorgen|goedemiddag|goedenavond|dag|yo)\b[\s!.?]*$/, 'Hallo! Stel je vraag over dyslexie, bijvoorbeeld over onderzoek, vergoeding, hulpmiddelen of examens. Ik zoek het antwoord op dyslexiecentraal.nl.'],
    [/^(dank|bedankt|dankje|dankjewel|thanks|top|fijn|super|ok|oke|okay|prima|duidelijk)\b/, 'Graag gedaan. Heb je nog een vraag? Typ hem gerust.'],
    [/^(wie ben je|wat ben je|wat kun je|wat kan je|help|ben je een (ai|robot|mens))\b/, 'Ik ben een zoekhulp, geen AI. Ik zoek in de teksten van dyslexiecentraal.nl en laat het stuk zien dat het beste bij je vraag past, met een link naar de pagina. Ik verzin zelf geen antwoorden.']
  ];
  // Vraagvormen die zelf weinig zoekwoorden bevatten, krijgen extra (lichte) zoekwoorden mee.
  var HINTS = [
    [/hoe (weet|merk|zie|herken|ontdek|kom) (ik|je|je er|ik er)|(heeft|is) (mijn|ons|een) (kind|zoon|dochter).*(dyslexie|dyslectisch)|of (mijn|ons) (kind|zoon|dochter)/, 'signalen kenmerken herkennen signaleren'],
    [/(wie|wat) (betaalt|vergoedt|kost)|kosten|vergoed|zelf betalen|eigen rekening/, 'vergoeding vergoed betaalt'],
    [/hoe ?lang|duur(t)? (het|een|de)|hoeveel (tijd|weken|maanden|sessies|keer)/, 'hoelang duurt duur'],
    [/verschil/, 'verschil anders'],
    [/(wat|wie) (is|doet|zijn) dyslexie ?centraal|over (deze|jullie) (site|website)/, 'website platform stimuleringsprogramma'],
    [/(leest|lezen|spelt|spellen|schrijft) (heel |erg |nog )?(slecht|moeilijk|langzaam|traag|niet goed)|moeite met (lezen|spellen)|slecht (in )?(lezen|spellen)|achter(loopt| loopt|stand)/, 'moeite lezen spellen achterstand leesproblemen'],
    [/(wat|hoe) (kan|moet|mag) (ik|je) (als ouder|doen|thuis)|wat nu\b|wat te doen/, 'tips ouders doen helpen'],
    [/\b(mag|moet|kan) (de|een|mijn|onze)? ?(school|leraar|docent|leerkracht|juf|meester)|weiger|verplicht/, 'recht regels wetgeving verplicht'],
    [/\b(aanvragen|aanmelden|regelen|aanvraag)\b/, 'aanmelding doorverwijzing aanvragen'],
    [/\bbuitenland|belgie|duitsland|engeland\b/, 'buitenland geldig'],
    [/\b(extra tijd|meer tijd|langer)\b/, 'tijdverlenging verlenging extra tijd'],
    [/\bwie (zit|zitten|is|zijn) (er |daar )?(bij|aanwezig)\b/, 'betrokken aanwezig gesprekken'],
    [/\b(vanaf wanneer|vanaf welke leeftijd|hoe jong|hoe vroeg)\b/, 'beginnen leeftijd starten vanaf']
  ];
  var FOLLOW = /^(en|ook|maar|en wat|en hoe|en als|wat als|hoe zit het met|geldt dat ook|en bij|en voor|en in|en op|en de|en het)\b/;
  var YESNO = /^(mag|mogen|kan|kun|kunnen|moet|moeten|is|zijn|heeft|hebben|krijgt|krijg|krijgen|geldt|gelden|wordt|worden|bestaat|hoeft|hoef|ben|bestaan|telt|tellen|helpt|helpen|werkt|gaat|zit|valt)\b/;
  var last = null, lastFacet = '';

  function section(d) {
    var a = d.i, b = d.i, D = IDX.docs;
    var same = function (j) { return D[j] && D[j].u === d.u && D[j].h === d.h; };
    while (same(a - 1) && d.i - a < 2) a--;
    while (same(b + 1) && b - a < 2) b++;
    var out = []; for (var j = a; j <= b; j++) out.push(D[j]);
    return out;
  }
  // Het hele blok onder een hoofdkopje: "Wie betaalt een dyslexieonderzoek?" met alle subkopjes (basisschool, vo, ...).
  // Gaat de vraag over één schooltype, dan alleen de subkopjes die daarbij passen.
  function block(d, facet) {
    var D = IDX.docs, hp = d.h ? d.h.split(' › ') : [];
    if (hp.length < 2) return { parts: section(d) };
    var h2 = hp[0], a = d.i, b = d.i;
    while (D[a - 1] && D[a - 1].u === d.u) a--;
    while (D[b + 1] && D[b + 1].u === d.u) b++;
    var subs = [], byH = {};
    for (var j = a; j <= b; j++) {
      var x = D[j];
      if (x.h !== h2 && x.h.indexOf(h2 + ' › ') !== 0) continue;
      if (!byH[x.h]) { byH[x.h] = { h: x.h === h2 ? '' : x.h.split(' › ').pop(), docs: [], fac: x.fac, own: false }; subs.push(byH[x.h]); }
      if (byH[x.h].docs.length < 2) byH[x.h].docs.push(x);
      if (x === d) byH[x.h].own = true;
    }
    if (facet) {
      var fit = subs.filter(function (s) { return s.fac[facet] || !Object.keys(s.fac).length || s.own; });
      if (fit.length) subs = fit;
    }
    // Hooguit 4 subkopjes en ±2400 tekens; het subkopje met het beste stuk gaat altijd mee.
    var keep = [], len = 0;
    subs.forEach(function (s) {
      var l = s.docs.reduce(function (n, x) { return n + x.x.length; }, 0);
      if (s.own || (keep.length < 4 && len + l < 2400)) { keep.push(s); len += l; }
    });
    if (keep.length < 2) return { parts: section(d) };
    return { h2: h2, subs: keep };
  }

  // Kort antwoord: de 1–2 zinnen uit het gevonden stuk die het meest op de vraag ingaan.
  function sentences(docs) {
    var out = [];
    docs.forEach(function (d) {
      d.x.split('\n').forEach(function (line) {
        if (line.indexOf('• ') === 0) { out.push({ s: line.slice(2), li: true }); return; }
        (line.match(/[^.!?]+(?:[.!?]+["”’)]*|$)/g) || []).forEach(function (s) { s = s.trim(); if (s.length > 2) out.push({ s: s }); });
      });
    });
    return out;
  }
  function shortAnswer(docs, groups, yesno) {
    var list = sentences(docs);
    if (!list.length) return '';
    var need = groups.reduce(function (n, g) { return n + (g.weak || !g.known ? 0 : g.idf * (g.ctx ? 0.5 : 1)); }, 0) || 1;
    list.forEach(function (it, i) {
      var st = stems(it.s), sc = 0;
      groups.forEach(function (g) {
        if (!g.known) return;
        if (g.terms.some(function (t) { return g.v[t] >= 0.7 && st[t]; })) sc += g.idf * (g.weak ? 0.25 : g.ctx ? 0.5 : 1);
      });
      it.cov = sc / need;
      it.sc = it.cov + (i === 0 ? 0.25 : 0) + (yesno && /^(ja|nee)\b/i.test(it.s) ? 1 : 0) - (it.s.length > 260 ? 0.2 : 0) - (it.s.length < 35 ? 0.3 : 0) -
        // Zinnen over de pagina zelf ("Hier lees je…") zijn geen antwoord; zinnen die op de vorige leunen ("Dan…") minder.
        (/^(hier (lees|vind)|op deze pagina|in (dit|deze) (artikel|filmpje|video|pagina)|deze pagina|dit filmpje|lees (hier|meer))/i.test(it.s) ? 0.8 : /^(dan|dat|dit|daarom|daarnaast|verder|ook)\b/i.test(it.s) ? 0.15 : 0);
      it.i = i;
    });
    var best = list.slice().sort(function (a, b) { return b.sc - a.sc; });
    var pick = [best[0]];
    if (best[0].cov < 0.3 && !(yesno && /^(ja|nee)\b/i.test(best[0].s))) return '';
    // Een kort "Ja." of "Nee." krijgt de zin erna mee.
    if (best[0].s.length < 60 && list[best[0].i + 1]) pick.push(list[best[0].i + 1]);
    else if (best[1] && best[1].cov >= 0.45 && best[0].s.length + best[1].s.length < 300) pick.push(best[1]);
    pick.sort(function (a, b) { return a.i - b.i; });
    return pick.map(function (p) { return p.s.replace(/[;:,]$/, '.'); }).join(' ');
  }

  // Lange vragen met een verhaal ervoor: de laatste zin is de eigenlijke vraag, de rest is achtergrond.
  function markContext(q, groups) {
    var parts = q.match(/[^.!?\n]+[.!?]*/g) || [q];
    if (parts.length < 2) return groups;
    var lastPart = parts.filter(function (p) { return /\w/.test(p); }).pop() || '';
    if (toks(lastPart).length < 1) return groups;
    var main = stems(lastPart);
    if (!Object.keys(main).length) return groups;
    // Een korte vraag die terugverwijst ("telt die nog?") gaat over het onderwerp uit het verhaal: dan niets als achtergrond.
    var mainKnown = groups.filter(function (g) { return main[g.t] && g.known; }).length;
    if (mainKnown < 2 && /\b(die|dat|dit|het|hij|ze|zij|hem|haar|daar|daarvan|hiervan)\b/.test(norm(lastPart))) return groups;
    groups.forEach(function (g) { if (!main[g.t]) g.ctx = true; });
    return groups;
  }

  // Samengestelde vraag ("wie betaalt het onderzoek en hoe lang duurt de behandeling?") opsplitsen.
  var QW = '(?:wie|wat|hoe|waar|wanneer|welke|welk|waarom|hoeveel|hoelang|mag|mogen|kan|kun|kunnen|moet|moeten|krijgt|krijg|krijgen|is|zijn|heeft|hebben|geldt|wordt|bestaat|blijft|blijven|telt|tellen|staat|staan|vind|vraag|zit|gaat|loopt|hoort|bereid|kom|komt)';
  function splitQuestion(q) {
    var re = new RegExp('^' + QW + '\\b', 'i');
    var sents = (q.match(/[^.!?\n]+[.!?]*/g) || [q]).map(function (s) { return s.trim(); }).filter(function (s) { return /\w/.test(s); });
    // Zinnen met een vraagteken of een vraagwoord vooraan zijn vragen; de rest is het verhaal eromheen.
    var qs = sents.filter(function (s) { return /\?$/.test(s) || re.test(norm(s)); });
    if (!qs.length) qs = sents.slice(-1);
    var story = sents.filter(function (s) { return qs.indexOf(s) < 0; }).join(' ');
    var cut = new RegExp('\\s*(?:,|;)\\s*(?=' + QW + '\\b)|\\s*(?:,|;)?\\s+(?:en|maar|of|en ook)\\s+(?=' + QW + '\\b)', 'i');
    var good = [];
    qs.forEach(function (s) {
      s.split(cut).forEach(function (p) {
        p = p.trim().replace(/^(en|maar|of)\s+/i, '');
        var n = toks(p).length;
        // Alleen echte deelvragen: met een vraagwoord vooraan of genoeg inhoud ("Klopt dat" valt af).
        if (n >= 1 && (re.test(norm(p)) || n >= 3)) good.push(p);
      });
    });
    if (good.length < 2) return [q];
    // Het verhaal geldt als achtergrond voor elke deelvraag.
    return good.slice(0, 3).map(function (p) { return story ? story + ' ' + p : p; });
  }

  function askOne(q, prevGroups, facetHint) {
    var nq = norm(q);
    var groups = markContext(q, expand(q));
    if (!groups.length) return { kind: 'empty' };
    var prev = null;
    var short = groups.filter(function (g) { return !g.ctx; }).length <= 2;
    if (prevGroups && (FOLLOW.test(nq) || short)) {
      prev = prevGroups.filter(function (g) { return !groups.some(function (h) { return h.t === g.t; }); }).map(function (g) { return Object.assign({}, g, { weak: true, ctx: false }); });
    }
    var hint = HINTS.filter(function (h) { return h[0].test(nq); }).map(function (h) { return h[1]; }).join(' ');
    if (hint) {
      var hg = expand(hint).filter(function (g) { return g.known && !groups.some(function (h) { return h.t === g.t; }); })
        .map(function (g) { return Object.assign({}, g, { weak: true }); });
      prev = (prev || []).concat(hg);
    }
    var facet = facetOfQuery(nq) || (prev && FOLLOW.test(nq) ? facetHint : '') || '';
    var res = score(groups, q, prev, { facet: facet });
    if (!res.length) return { kind: 'none', groups: groups, facet: facet };
    var top = res[0];
    var pages = {}, uniq = [];
    res.forEach(function (r) { if (!pages[r.d.u]) { pages[r.d.u] = 1; uniq.push(r); } });
    var blk = block(top.d, facet);
    var known = groups.filter(function (g) { return g.known; }).length;
    var strong = top.c >= 0.62 && top.s >= 6 && known > 0;
    var weak = top.c >= 0.3 && top.s >= 6;
    var unk = groups.some(function (g) { return !g.known && !g.ctx && g.raw.length >= 4; });
    // Een onbekend woord maakt het antwoord twijfelachtig, behalve als één stuk ruim boven de rest uitsteekt.
    var clear = top.s >= 20 && (!res[1] || top.s >= 2.5 * res[1].s);
    var kind = strong ? 'answer' : weak && !(unk && top.c < 0.62 && !clear) ? 'maybe' : 'none';
    // Een woord dat niet op de site staat (of alleen als losse delen: "schermtijd") maakt een stellig antwoord onzeker.
    var odd = unk || groups.some(function (g) { return g.comp && !g.ctx; });
    if (kind === 'answer' && odd && !clear) kind = 'maybe';
    var docs = blk.subs ? blk.subs.reduce(function (a, s) { return a.concat(s.docs); }, []) : blk.parts;
    var kort = kind === 'answer' ? shortAnswer(docs, groups.concat((prev || []).filter(function (g) { return !g.weak; })), YESNO.test(nq)) : '';
    // Hangt het antwoord af van het schooltype en noemde de vraag er geen? Bied de andere schooltypes aan.
    var other = [];
    if (!facet && kind !== 'none') {
      var tf = Object.keys(top.d.fac);
      if (tf.length === 1 && !blk.subs) other = FACETS.filter(function (f) { return f[0] !== tf[0] && (f[0] === 'po' || f[0] === 'vo'); }).map(function (f) { return f; });
    }
    return { kind: kind, top: top, blk: blk, kort: kort, groups: groups, prev: prev, facet: facet, other: other, alts: uniq.slice(1, 4) };
  }

  // "Wat is het verschil tussen X en Y?": staat er geen stuk dat ze vergelijkt, dan van elk een uitleg.
  function compare(q) {
    var m = norm(q).match(/verschil (?:tussen )?(?:een |de |het )?(.+?) en (?:een |de |het )?(.+?)$/);
    if (!m) return null;
    var a = askOne(q);
    var sa = stems(m[1]), sb = stems(m[2]);
    var both = function (r) { var hq = r.d.hq; return Object.keys(sa).some(function (t) { return hq[t]; }) && Object.keys(sb).some(function (t) { return hq[t]; }); };
    if (a.top && both(a.top) && a.kind === 'answer') return a;
    var x = askOne('wat is ' + m[1]), y = askOne('wat is ' + m[2]);
    if (x.kind === 'none' || y.kind === 'none' || x.top.d === y.top.d) return a;
    return { kind: 'multi', intro: 'Een stuk dat ze rechtstreeks vergelijkt vond ik niet. Dit staat er over elk van beide:', parts: [{ q: 'Over ' + m[1], a: x }, { q: 'Over ' + m[2], a: y }], groups: a.groups };
  }

  function ask(q) {
    if (!IDX) build(root.KENNIS);
    var nq = norm(q);
    for (var i = 0; i < SMALL.length; i++) if (SMALL[i][0].test(nq)) return { kind: 'small', text: SMALL[i][1] };
    if (!toks(q).length) return { kind: 'empty' };
    var cmp = /verschil/.test(nq) ? compare(q) : null;
    if (cmp) { remember(cmp); return cmp; }
    var qs = splitQuestion(q);
    if (qs.length > 1) {
      var parts = [], ctx = last;
      qs.forEach(function (sub, k) {
        var r = askOne(sub, k ? (parts[0].a.groups || ctx) : ctx, lastFacet);
        parts.push({ q: sub.replace(/^.*[.!]\s+/, ''), a: r });
      });
      var res = { kind: 'multi', intro: 'Je vraag bestaat uit ' + parts.length + ' delen. Per deel:', parts: parts, groups: parts[0].a.groups };
      remember(parts[parts.length - 1].a);
      return res;
    }
    var r = askOne(q, last, lastFacet);
    remember(r);
    return r;
  }
  function remember(r) {
    if (r.kind === 'multi') r = r.parts[r.parts.length - 1].a;
    if (!r.groups) return;
    last = r.groups.filter(function (g) { return !g.ctx; }).concat((r.prev || []).filter(function (g) { return !g.weak; }));
    lastFacet = r.facet || (r.top ? (Object.keys(r.top.d.fac).length === 1 ? Object.keys(r.top.d.fac)[0] : '') : '');
  }

  /* ---------- Weergave ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hl(text, groups) {
    var html = esc(text);
    var stems = [];
    (groups || []).forEach(function (g) { if (g.known && !g.weak) g.terms.forEach(function (t) { if (g.v[t] >= 0.7 && t.length >= 3) stems.push(t); }); });
    if (!stems.length) return html;
    stems.sort(function (a, b) { return b.length - a.length; });
    var re = new RegExp('(^|[^a-zA-Z0-9À-ÿ])(' + stems.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')([a-zà-ÿ]{0,4})(?![a-zA-Z0-9À-ÿ])', 'gi');
    return html.replace(re, function (m, a, b, c) { return a + '<mark>' + b + c + '</mark>'; });
  }
  function body(x, groups) {
    var lines = x.split('\n'), html = '', list = '';
    lines.forEach(function (l) {
      if (l.indexOf('• ') === 0) list += '<li>' + hl(l.slice(2), groups) + '</li>';
      else { if (list) { html += '<ul>' + list + '</ul>'; list = ''; } html += '<p>' + hl(l, groups) + '</p>'; }
    });
    if (list) html += '<ul>' + list + '</ul>';
    return html;
  }
  var EXT = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
  function src(d) {
    return '<a class="chat-src" href="' + esc(HOST + d.u) + '" target="_blank" rel="noopener">' +
      '<span>Lees verder op dyslexiecentraal.nl</span>' + EXT + '<span class="sr-only"> (opent in een nieuw tabblad)</span></a>';
  }
  function card(r, groups, blk) {
    var d = r.d, inner;
    if (blk && blk.subs) {
      inner = blk.subs.map(function (s) { return (s.h ? '<p class="chat-sub-h">' + esc(s.h) + '</p>' : '') + s.docs.map(function (p) { return body(p.x, groups); }).join(''); }).join('');
      return '<article class="chat-card"><p class="chat-card-t">' + esc(d.t) + ' <span>› ' + esc(blk.h2) + '</span></p><div class="chat-card-x">' + inner + '</div>' + src(d) + '</article>';
    }
    var parts = blk && blk.parts && blk.parts.length ? blk.parts : [d];
    return '<article class="chat-card"><p class="chat-card-t">' + esc(d.t) + (d.h && d.h !== d.t ? ' <span>› ' + esc(d.h) + '</span>' : '') + '</p>' +
      '<div class="chat-card-x">' + parts.map(function (p) { return body(p.x, groups); }).join('') + '</div>' + src(d) + '</article>';
  }
  // Label van een suggestie: het kopje dat een vraag is (zonder nummer), anders het laatste kopje of de paginatitel.
  function label_(d) {
    var hp = d.h ? d.h.split(' › ') : [];
    var q = hp.filter(function (p) { return /\?$/.test(p); }).pop();
    var l = q || (hp.length ? d.t + ' › ' + hp[hp.length - 1] : d.t);
    return l.replace(/^\d+\.\s*/, '');
  }
  function chips(list, cls) {
    var seen = {};
    list = list.filter(function (r) { var l = label_(r.d); if (seen[l]) return false; seen[l] = 1; return true; });
    return '<div class="chat-chips' + (cls ? ' ' + cls : '') + '">' + list.map(function (r) {
      var label = label_(r.d);
      return '<button type="button" class="chat-chip" data-doc="' + r.d.i + '">' + esc(label.length > 110 ? label.slice(0, 108).replace(/\s+\S*$/, '') + '…' : label) + '</button>';
    }).join('') + '</div>';
  }
  var SUGGEST = ['Wie betaalt het dyslexieonderzoek?', 'Wat is EED?', 'Welke hulpmiddelen zijn er bij examens?', 'Wat moet school aanleveren in het leerlingdossier?'];
  function renderNone(a) {
    var unknown = (a.groups || []).filter(function (g) { return !g.known && !g.ctx; }).map(function (g) { return g.raw; });
    return '<p><strong>Hier vond ik niets over op dyslexiecentraal.nl.</strong>' + (unknown.length === 1 ? ' Het woord <em>' + esc(unknown[0]) + '</em> komt er niet in voor.' : unknown.length ? ' De woorden <em>' + esc(unknown.slice(0, 3).join(', ')) + '</em> komen er niet in voor.' : '') + '</p>';
  }
  function renderOne(a, compact) {
    if (a.kind === 'none') return renderNone(a);
    var html = '';
    if (a.kort) html += '<p class="chat-kort"><strong>Kort gezegd:</strong> ' + hl(a.kort, a.groups) + '</p>';
    html += a.kind === 'answer'
      ? (a.kort ? '<p class="chat-lead">Het hele stuk op dyslexiecentraal.nl:</p>' : '<p class="chat-lead">Dit staat op dyslexiecentraal.nl:</p>')
      : '<p class="chat-lead">Een precies antwoord vond ik niet. Dit komt het dichtst in de buurt:</p>';
    html += card(a.top, a.groups, a.blk);
    if (a.other && a.other.length) html += '<p class="chat-sub">Dit gaat over ' + esc(FACETS.filter(function (f) { return a.top.d.fac[f[0]]; })[0][1]) + '. Gaat het om iets anders?</p><div class="chat-chips">' +
      a.other.map(function (f) { return '<button type="button" class="chat-chip" data-q="' + esc(a.q0 + ' (' + f[1] + ')') + '">' + esc('Op ' + f[1]) + '</button>'; }).join('') + '</div>';
    if (!compact && a.alts.length) html += '<p class="chat-sub">' + (a.kind === 'answer' ? 'Ook relevant:' : 'Bedoel je misschien een van deze?') + '</p>' + chips(a.alts);
    return html;
  }
  function render(a, q) {
    if (a.kind === 'small') return '<p>' + esc(a.text) + '</p>';
    if (a.kind === 'empty') return '<p>Typ een vraag of een paar woorden, bijvoorbeeld <em>vergoeding onderzoek</em>.</p>';
    if (a.kind === 'multi') {
      var alts = [];
      var h = '<p>' + esc(a.intro) + '</p>' + a.parts.map(function (p, k) {
        p.a.q0 = p.q; if (p.a.alts) alts = alts.concat(p.a.alts.slice(0, 1));
        return '<div class="chat-part"><p class="chat-part-q"><span>' + (k + 1) + '</span>' + esc(p.q.replace(/\?*$/, '?')) + '</p>' + (p.a.kind === 'none' ? renderNone(p.a) : renderOne(p.a, true)) + '</div>';
      }).join('');
      if (alts.length) h += '<p class="chat-sub">Ook relevant:</p>' + chips(alts);
      return h;
    }
    if (a.kind === 'none') {
      return renderNone(a) +
        '<p>Probeer het met andere of minder woorden, bijvoorbeeld <em>onderzoek</em>, <em>vergoeding</em>, <em>hulpmiddelen</em> of <em>examen</em>. Of kies een veelgestelde vraag:</p>' +
        '<div class="chat-chips">' + SUGGEST.map(function (s) { return '<button type="button" class="chat-chip" data-q="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>' +
        '<p class="chat-note">Staat je vraag er niet bij? Neem <a href="' + CONTACT + '">contact</a> op met Dyslexie Centraal.</p>';
    }
    a.q0 = q || '';
    return renderOne(a, false);
  }
  function renderDoc(i, groups) {
    var d = IDX.docs[i];
    return '<p class="chat-lead">Dit staat op dyslexiecentraal.nl:</p>' + card({ d: d }, groups, block(d, ''));
  }

  root.DCChat = { build: build, ask: ask, render: render, renderDoc: renderDoc, norm: norm, stem: stem, reset: function () { last = null; lastFacet = ''; } };
  if (typeof document === 'undefined') return;

  /* ---------- Venster ---------- */
  var fab = document.querySelector('[data-chat-open]');
  var STORE = 'dc-chat';
  var el = document.createElement('div');
  el.className = 'chat';
  el.id = 'zoekhulp';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-labelledby', 'chat-t');
  el.hidden = true;
  el.innerHTML =
    '<div class="chat-head"><div><p class="chat-t" id="chat-t">Stel je vraag</p><p class="chat-st">Ik zoek alleen in de teksten van dyslexiecentraal.nl</p></div>' +
    '<button type="button" class="chat-btn" data-chat-reset aria-label="Nieuw gesprek" title="Nieuw gesprek"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>' +
    '<button type="button" class="chat-btn" data-chat-close aria-label="Sluiten"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></div>' +
    '<div class="chat-log" aria-live="polite" tabindex="-1"></div>' +
    '<form class="chat-form" autocomplete="off"><label class="sr-only" for="chat-in">Je vraag</label>' +
    '<input id="chat-in" type="text" enterkeyhint="send" placeholder="Typ je vraag…" maxlength="300">' +
    '<button type="submit" class="chat-send" aria-label="Versturen"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg></button></form>' +
    '<p class="chat-foot">Automatische zoekhulp, geen persoonlijk advies.</p>';
  if (INLINE) {
    // Losse pagina: het gesprek staat vast in de pagina, zonder sluitknop.
    el.hidden = false; el.className = 'chat chat-inline'; el.removeAttribute('role');
    el.querySelector('[data-chat-close]').remove();
    INLINE.appendChild(el);
  } else document.body.appendChild(el);
  var log = el.querySelector('.chat-log'), form = el.querySelector('form'), input = el.querySelector('input');

  function welcome() {
    return '<div class="chat-msg bot"><p>Hoi! Stel je vraag over dyslexie. Ik zoek het antwoord op <strong>dyslexiecentraal.nl</strong> en laat zien waar het staat.</p>' +
      '<div class="chat-chips">' + SUGGEST.map(function (s) { return '<button type="button" class="chat-chip" data-q="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div></div>';
  }
  function save() { try { sessionStorage.setItem(STORE, log.innerHTML.slice(-60000)); } catch (e) {} }
  function add(cls, html) {
    var m = document.createElement('div');
    m.className = 'chat-msg ' + cls;
    m.innerHTML = html;
    log.appendChild(m);
    return m;
  }
  function scrollTo(m) { log.scrollTop = Math.max(0, m.offsetTop - log.offsetTop - 8); }
  function send(q) {
    q = q.trim(); if (!q) return;
    add('me', '<p>' + esc(q) + '</p>');
    var a = ask(q);
    var m = add('bot', render(a, q));
    m.__groups = a.groups;
    scrollTo(m.previousSibling);
    save();
  }
  try { var saved = sessionStorage.getItem(STORE); log.innerHTML = saved || welcome(); } catch (e) { log.innerHTML = welcome(); }

  form.addEventListener('submit', function (e) { e.preventDefault(); var q = input.value; input.value = ''; send(q); });
  log.addEventListener('click', function (e) {
    var c = e.target.closest('.chat-chip');
    if (!c) return;
    if (c.hasAttribute('data-q')) { send(c.getAttribute('data-q')); return; }
    var i = +c.getAttribute('data-doc');
    add('me', '<p>' + esc(c.textContent) + '</p>');
    var owner = c.closest('.chat-msg');
    var m = add('bot', renderDoc(i, owner && owner.__groups));
    scrollTo(m.previousSibling); save();
  });
  el.querySelector('[data-chat-reset]').addEventListener('click', function () {
    log.innerHTML = welcome(); root.DCChat.reset(); save(); input.focus();
  });
  var opener = null;
  function open() {
    opener = document.activeElement;
    el.hidden = false;
    document.documentElement.classList.add('chat-open');
    if (fab) fab.setAttribute('aria-expanded', 'true');
    log.scrollTop = log.scrollHeight;
    input.focus({ preventScroll: true });
  }
  function close() {
    el.hidden = true;
    document.documentElement.classList.remove('chat-open');
    if (fab) fab.setAttribute('aria-expanded', 'false');
    var back = opener && opener !== document.body && document.contains(opener) && opener.offsetParent !== null ? opener : fab;
    if (back) back.focus();
  }
  if (!INLINE) el.querySelector('[data-chat-close]').addEventListener('click', close);
  el.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !INLINE) { e.preventDefault(); e.stopPropagation(); close(); } });
  root.DCChat.open = function (q) { open(); if (q) send(q); };
  root.DCChat.close = close;
  root.DCChat.toggle = function () { if (el.hidden) open(); else close(); };
})(typeof window !== 'undefined' ? window : globalThis);
