/* Zoekhulp (chat) — zoekt alleen in de teksten van dyslexiecentraal.nl (window.KENNIS, gemaakt door build/crawl.mjs).
   Geen AI-model en geen server: de vraag wordt in de browser vergeleken met alle passages.
   Wordt pas geladen als iemand de zoekhulp opent (zie app.js, blok "Zoekhulp"). */
(function (root) {
  'use strict';
  var HOST = 'https://dyslexiecentraal.nl';

  /* ---------- Taal ---------- */
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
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
    scan: 'scan zelfevaluatie', leesplezier: 'leesmotivatie', motivatie: 'leesmotivatie'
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
        news: /^\/actueel\//.test(page[0]), cas: /^\/(leren|stimuleringsprogramma|vo-|webinar)/.test(page[0]), pub: /^\/(ouders|leerlingen|faq)\//.test(page[0]), faq: /^\/faq\//.test(page[0]) || /\?$/.test(h) });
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
      var known = IDX.idf[t] != null;
      if (!known && t.length >= 5) {
        // tikfouten
        IDX.vocab.forEach(function (w) { if (w.length >= 4 && Math.abs(w.length - t.length) <= 1 && lev1(t, w)) put(w, 0.8); });
        // samenstelling in de vraag: "dyslexieonderzoek" → "dyslexie" + "onderzoek"
        for (var k = 3; k <= t.length - 3; k++) {
          var a = t.slice(0, k), b = stem(t.slice(k));
          if (IDX.idf[a] != null && IDX.idf[b] != null && a.length >= 4 && b.length >= 4) { put(a, 0.55); put(b, 0.75); (SYN[b] || []).forEach(function (s) { put(s, 0.5); }); }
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
      groups.push({ raw: raw, t: t, v: v, cap: cap, terms: terms, idf: terms.length ? gi : IDX.maxIdf * 0.7, known: terms.length > 0 });
    });
    return groups;
  }

  var K1 = 1.2, B = 0.6;
  function score(groups, q, prev) {
    var nq = norm(q);
    var qform = (nq.match(/^(wat|wie|hoe|waar|wanneer|welke|waarom|mag|kan|moet|is|heeft|krijgt) [a-z]+/) || [''])[0];
    var defn = /^(wat|wie) (is|zijn|betekent|bedoelen|houdt) /.test(nq) || /^(betekenis|definitie) /.test(nq);
    var all = groups.concat(prev || []);
    // Woordparen uit de vraag ("dyslexie centraal", "extra tijd") die letterlijk in een tekst staan, tellen extra.
    var qw = nq.split(' ').filter(function (w) { return w.length > 1 && !/^(de|het|een|en|of|is|van|in|op|bij|mijn|wat|hoe|wie)$/.test(w); });
    var pairs = [];
    for (var p = 0; p < qw.length - 1; p++) pairs.push(' ' + qw[p] + ' ' + qw[p + 1]);
    var tot = all.reduce(function (s, g) { return s + g.idf * (g.weak ? 0.4 : 1) * (g.known || g.raw.length >= 4 ? 1 : 0.5); }, 0) || 1;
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
          var gw = g.weak ? 0.4 : 1;
          s += best * gw; cov += g.idf * gw; hit++;
          if (g.terms.some(function (x) { return g.v[x] >= 0.7 && d.hs[x]; })) inHead++;
          if (!g.weak) g.terms.forEach(function (x) { if (g.v[x] >= 0.7 && d.hq[x] && !hitW[x]) { hitW[x] = 1; inQ++; qW += IDX.idf[x]; } });
        }
      });
      if (!hit) return;
      var c = Math.min(1, cov / tot);
      var sc = s * (0.35 + c) * (0.35 + c);
      if (inHead) sc *= 1 + 0.12 * inHead;
      if (d.faq && inHead) sc *= 1.15;
      // Zelfde vraagvorm ("wie betaalt", "wat is", "hoe ziet") in het kopje als in de vraag.
      if (qform && inQ && d.nlh.indexOf(qform) === 0) sc *= 1.35;
      // Kopje lijkt op de vraag ("Wat is dyslexie?"): hoe meer overlap, hoe hoger.
      var hn = Object.keys(d.hq).length;
      // Overlap gewogen naar zeldzaamheid: "kind" telt weinig, "dyslexieonderzoek" veel.
      if (inQ) {
        var restW = 0;
        Object.keys(d.hq).forEach(function (x) { if (!hitW[x]) restW += IDX.idf[x] || 0; });
        var qAll = groups.reduce(function (s2, g) { return s2 + (g.weak ? 0 : g.idf); }, 0);
        sc *= 1 + 1.2 * Math.min(1, qW / Math.max(qAll + restW, 0.001));
      }
      if (defn && groups.length && groups.some(function (g) { return d.fs[g.t]; }) && / (is|zijn|betekent|noemen we) /.test(d.nx)) sc *= 1.3;
      var ph = 0;
      pairs.forEach(function (pp) { if (d.nf.indexOf(pp) > -1) ph++; });
      if (ph) sc *= 1 + 0.3 * Math.min(ph, 3);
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
    [/^(wie ben je|wat ben je|wat kun je|wat kan je|help)\b/, 'Ik ben een zoekhulp. Ik zoek in de teksten van dyslexiecentraal.nl en laat het stuk zien dat het beste bij je vraag past, met een link naar de pagina. Ik verzin zelf geen antwoorden.']
  ];
  // Vraagvormen die zelf weinig zoekwoorden bevatten, krijgen extra (lichte) zoekwoorden mee.
  var HINTS = [
    [/hoe (weet|merk|zie|herken|ontdek|kom) (ik|je|je er|ik er)|(heeft|is) (mijn|ons|een) (kind|zoon|dochter).*(dyslexie|dyslectisch)|of (mijn|ons) (kind|zoon|dochter)/, 'signalen kenmerken herkennen signaleren'],
    [/(wie|wat) (betaalt|vergoedt|kost)|kosten|vergoed/, 'vergoeding vergoed betaalt'],
    [/hoe ?lang|duur(t)? (het|een|de)|hoeveel (tijd|weken|maanden)/, 'hoelang duurt duur'],
    [/verschil/, 'verschil anders'],
    [/(wat|wie) (is|doet|zijn) dyslexie ?centraal|over (deze|jullie) (site|website)/, 'website platform stimuleringsprogramma'],
    [/leest (slecht|moeilijk|langzaam|traag)|moeite met (lezen|spellen)|slecht (in )?(lezen|spellen)/, 'moeite lezen spellen achterstand leesproblemen'],
    [/(wat|hoe) (kan|moet|mag) (ik|je) (als ouder|doen)|wat nu\b/, 'tips ouders doen'],
    [/\bmag (de|een|mijn)? ?(school|leraar|docent)/, 'recht regels wetgeving']
  ];
  var FOLLOW =/^(en|ook|maar|en wat|en hoe|en als|wat als|hoe zit het met|geldt dat ook|en bij|en voor|en in)\b/;
  var last = null;

  function section(d) {
    var a = d.i, b = d.i, D = IDX.docs;
    var same = function (j) { return D[j] && D[j].u === d.u && D[j].h === d.h; };
    while (same(a - 1) && d.i - a < 2) a--;
    while (same(b + 1) && b - a < 2) b++;
    var out = []; for (var j = a; j <= b; j++) out.push(D[j]);
    return out;
  }
  function ask(q) {
    if (!IDX) build(root.KENNIS);
    var nq = norm(q);
    for (var i = 0; i < SMALL.length; i++) if (SMALL[i][0].test(nq)) return { kind: 'small', text: SMALL[i][1] };
    var groups = expand(q);
    if (!groups.length) return { kind: 'empty' };
    var prev = null;
    if (last && (FOLLOW.test(nq) || groups.length === 1 && nq.split(' ').length <= 3 && FOLLOW.test(nq))) {
      prev = last.filter(function (g) { return !groups.some(function (h) { return h.t === g.t; }); }).map(function (g) { return Object.assign({}, g, { weak: true }); });
    }
    var hint = HINTS.filter(function (h) { return h[0].test(nq); }).map(function (h) { return h[1]; }).join(' ');
    if (hint) {
      var hg = expand(hint).filter(function (g) { return g.known && !groups.some(function (h) { return h.t === g.t; }); })
        .map(function (g) { return Object.assign({}, g, { weak: true }); });
      prev = (prev || []).concat(hg);
    }
    var res = score(groups, q, prev);
    last = groups.concat((prev || []).map(function (g) { var o = Object.assign({}, g); delete o.weak; return o; }));
    if (!res.length) return { kind: 'none', groups: groups };
    var top = res[0];
    // Per pagina het beste stuk; daarna de rest als "ook relevant".
    var pages = {}, uniq = [];
    res.forEach(function (r) { if (!pages[r.d.u]) { pages[r.d.u] = 1; uniq.push(r); } });
    var also = uniq.slice(1, 4);
    // Laat het hele stuk onder hetzelfde kopje zien (maximaal drie delen rond het beste deel).
    var sec = section(top.d);
    var known = groups.filter(function (g) { return g.known; }).length;
    var strong = top.c >= 0.62 && top.s >= 6 && known > 0;
    var weak = top.c >= 0.3 && top.s >= 6;
    // Een vraag met een woord dat nergens op de site staat ("pizza") en weinig overlap: liever eerlijk "niet gevonden".
    var unk = groups.some(function (g) { return !g.known && g.raw.length >= 4; });
    var kind = strong ? 'answer' : weak && !(unk && top.c < 0.62) ? 'maybe' : 'none';
    return { kind: kind, top: top, sec: sec, also: also, groups: groups, alts: uniq.slice(1, 4) };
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
  function card(r, groups, sec) {
    var d = r.d;
    var parts = sec && sec.length ? sec : [d];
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
  function render(a) {
    if (a.kind === 'small') return '<p>' + esc(a.text) + '</p>';
    if (a.kind === 'empty') return '<p>Typ een vraag of een paar woorden, bijvoorbeeld <em>vergoeding onderzoek</em>.</p>';
    if (a.kind === 'none') {
      var unknown = (a.groups || []).filter(function (g) { return !g.known; }).map(function (g) { return g.raw; });
      return '<p><strong>Hier vond ik niets over op dyslexiecentraal.nl.</strong>' + (unknown.length === 1 ? ' Het woord <em>' + esc(unknown[0]) + '</em> komt er niet in voor.' : unknown.length ? ' De woorden <em>' + esc(unknown.slice(0, 3).join(', ')) + '</em> komen er niet in voor.' : '') + '</p>' +
        '<p>Probeer het met andere of minder woorden, bijvoorbeeld <em>onderzoek</em>, <em>vergoeding</em>, <em>hulpmiddelen</em> of <em>examen</em>. Of kies een veelgestelde vraag:</p>' +
        '<div class="chat-chips">' + SUGGEST.map(function (s) { return '<button type="button" class="chat-chip" data-q="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>' +
        '<p class="chat-note">Staat je vraag er niet bij? Neem <a href="contact.html">contact</a> op met Dyslexie Centraal.</p>';
    }
    var html = a.kind === 'answer'
      ? '<p>Dit staat op dyslexiecentraal.nl:</p>'
      : '<p>Een precies antwoord vond ik niet. Dit komt het dichtst in de buurt:</p>';
    html += card(a.top, a.groups, a.sec);
    if (a.alts.length) html += '<p class="chat-sub">' + (a.kind === 'answer' ? 'Ook relevant:' : 'Bedoel je misschien een van deze?') + '</p>' + chips(a.alts);
    return html;
  }
  function renderDoc(i, groups) {
    var d = IDX.docs[i];
    return '<p>Dit staat op dyslexiecentraal.nl:</p>' + card({ d: d }, groups, section(d));
  }

  root.DCChat = { build: build, ask: ask, render: render, renderDoc: renderDoc, norm: norm, stem: stem, reset: function () { last = null; } };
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
  document.body.appendChild(el);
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
    var m = add('bot', render(a));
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
  el.querySelector('[data-chat-close]').addEventListener('click', close);
  el.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } });
  root.DCChat.open = function (q) { open(); if (q) send(q); };
  root.DCChat.close = close;
  root.DCChat.toggle = function () { if (el.hidden) open(); else close(); };
})(typeof window !== 'undefined' ? window : globalThis);
