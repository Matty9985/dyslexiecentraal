/* Dyslexie Centraal — interactie
   Leesvoorkeuren, menu's, zoeken, voorlezen, filters en kleine hulpjes. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var body = document.body;

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    body.appendChild(t); setTimeout(function () { t.remove(); }, 2200);
  }
  var scrollLocks = 0;
  function lockScroll(on) { scrollLocks = Math.max(0, scrollLocks + (on ? 1 : -1)); body.style.overflow = scrollLocks ? 'hidden' : ''; }

  /* ---------------- Leesvoorkeuren ---------------- */
  var PREF_KEY = 'dc-prefs';
  var DEFAULTS = { size: 'normaal', space: 'normaal', bg: 'licht' };
  var prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(PREF_KEY) || '{}') || {}; } catch (e) { prefs = {}; }
  var prefsPanel = $('#prefs-panel');
  var prefsToggles = $$('[data-prefs-toggle]');
  if (prefsPanel) {
    Object.keys(DEFAULTS).forEach(function (k) {
      var inp = $('input[name="' + k + '"][value="' + (prefs[k] || DEFAULTS[k]) + '"]', prefsPanel);
      if (inp) inp.checked = true;
    });
    prefsPanel.addEventListener('change', function (e) {
      var t = e.target; if (!t.name) return;
      if (t.value === DEFAULTS[t.name]) { delete prefs[t.name]; delete root.dataset[t.name]; }
      else { prefs[t.name] = t.value; root.dataset[t.name] = t.value; }
      try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (err) { /* geen opslag beschikbaar */ }
    });
  }
  var prefsOpener = null;
  function setPrefs(open, opener) {
    if (!prefsPanel) return;
    prefsPanel.hidden = !open;
    prefsToggles.forEach(function (b) { b.setAttribute('aria-expanded', String(open)); });
    if (open) { prefsOpener = opener || null; var first = $('input:checked', prefsPanel); if (first) first.focus(); }
    else if (prefsOpener && document.contains(prefsOpener)) { prefsOpener.focus(); }
  }
  prefsToggles.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); closeMegas(); setPrefs(prefsPanel.hidden, b); }); });
  $$('[data-prefs-close]').forEach(function (b) { b.addEventListener('click', function () { setPrefs(false); }); });

  /* ---------------- Megamenu ---------------- */
  var megaBtns = $$('[data-mega]');
  function closeMegas(except) {
    megaBtns.forEach(function (b) {
      if (b === except) return;
      b.setAttribute('aria-expanded', 'false');
      var p = document.getElementById(b.getAttribute('aria-controls')); if (p) p.hidden = true;
    });
  }
  megaBtns.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = b.getAttribute('aria-expanded') === 'true';
      closeMegas(b); setPrefs(false);
      b.setAttribute('aria-expanded', String(!open));
      document.getElementById(b.getAttribute('aria-controls')).hidden = open;
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.mega, [data-mega]')) closeMegas();
    if (prefsPanel && !prefsPanel.hidden && !e.target.closest('#prefs-panel, [data-prefs-toggle]')) setPrefs(false);
  });

  /* ---------------- Mobiel menu ---------------- */
  var drawer = $('#drawer');
  var menuBtn = $('[data-menu-open]');
  function setDrawer(open) {
    if (!drawer || drawer.hidden === !open) return;
    drawer.hidden = !open; lockScroll(open);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', String(open));
    if (open) { var c = $('[data-menu-close]', drawer); if (c) c.focus(); }
    else if (menuBtn && getComputedStyle(menuBtn).display !== 'none') menuBtn.focus();
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setDrawer(true); });
  $$('[data-menu-close]').forEach(function (b) { b.addEventListener('click', function () { setDrawer(false); }); });
  if (drawer) drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setDrawer(false); });

  /* ---------------- Zoeken ---------------- */
  var dlg = $('#zoeken');
  var sInput = $('[data-search-input]');
  var sResults = $('[data-search-results]');
  var IDX_CACHE = null;
  function idx() {
    if (!IDX_CACHE && window.ZOEKINDEX) IDX_CACHE = window.ZOEKINDEX.map(function (it) {
      return Object.assign({}, it, { nt: ' ' + norm(it.t) + ' ', nd: ' ' + norm(it.d) + ' ', nk: ' ' + norm(it.k) + ' ' });
    });
    return IDX_CACHE || [];
  }
  var STOP = {}; ('de het een en of is van voor in op bij mijn mij ik je jij jou wat hoe wie waar wanneer welke welk kan kun kunnen moet mag er te met aan dat die dit zijn heeft hebben om als ook wel niet nog naar u we ze over word wordt krijgt krijg krijgen ons onze hij zij zo dan door al').split(' ').forEach(function (w) { STOP[w] = 1; });
  var SYN = {
    kosten: ['betaalt', 'vergoed', 'vergoeding'], betalen: ['betaalt', 'vergoed', 'kosten'], geld: ['kosten', 'vergoed', 'betaalt'], vergoed: ['betaalt', 'vergoeding'],
    test: ['onderzoek', 'toets'], testen: ['onderzoek', 'toets'], diagnose: ['onderzoek', 'vaststellen'], verklaring: ['dyslexieverklaring'],
    software: ['hulpmiddel', 'voorleessoftware'], laptop: ['hulpmiddel'], computer: ['hulpmiddel'], programma: ['hulpmiddel', 'software'],
    middelbare: ['voortgezet', 'vo'], brugklas: ['overstap', 'voortgezet'], basisschool: ['basisonderwijs', 'po', 'groep'],
    examen: ['eindexamen', 'examens', 'centraal'], eindtoets: ['doorstroomtoets'], cito: ['doorstroomtoets', 'toets'],
    therapie: ['behandeling'], behandelen: ['behandeling'], juf: ['leraar', 'school'], meester: ['leraar', 'school'], leerkracht: ['leraar'],
    tijd: ['extra'], vrijstelling: ['dispensatie'], engels: ['talen'], frans: ['talen'], duits: ['talen'], spelling: ['spellen'], spellen: ['spelling'],
    dyslectie: ['dyslexie'], dislexie: ['dyslexie'], dislectie: ['dyslexie'], vergoeding: ['betaalt', 'vergoed', 'kosten'], vergoedingen: ['betaalt', 'vergoed', 'kosten'],
    toets: ['examen', 'onderzoek'], hulp: ['begeleiding', 'behandeling'], begeleiding: ['hulp', 'behandeling'], behandeling: ['hulp', 'begeleiding'],
    eed: ['vergoede', 'zorg'], vergoede: ['eed'], zorg: ['vergoede', 'eed'], betaalt: ['kosten', 'vergoed', 'vergoeding'],
    lezen: ['lees', 'lezen'], dyslectisch: ['dyslexie'], erfelijk: ['erfelijkheid', 'oorzaak'], oorzaak: ['oorzaken'], ouder: ['ouders'], kind: ['kinderen', 'leerling']
  };
  // Tikfouten: Levenshtein <= 1 voor woorden van >= 5 letters
  function lev1(a, b) {
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    var i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
    if (i === la && i === lb) return true;
    if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return la > lb ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
  }
  function words(it) {
    if (!it.nw) { var o = {}; (it.nt + it.nd + it.nk).split(' ').forEach(function (w) { if (w.length >= 4) o[w] = 1; }); it.nw = Object.keys(o); }
    return it.nw;
  }
  function fuzzy(it, v) { return v.length >= 5 && words(it).some(function (w) { return lev1(v, w); }); }
  var TYPE_META = {
    Antwoord: { tone: 'coral', icon: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>', label: 'Antwoorden', max: 5 },
    Pagina: { tone: 'blue', icon: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>', label: "Pagina's", max: 3 },
    Materiaal: { tone: 'green', icon: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/>', label: 'Materialen', max: 3 },
    Artikel: { tone: 'slate', icon: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>', label: 'Verdiepende artikelen', max: 4 }
  };
  function tokens(q) { return norm(q).split(' ').filter(function (t) { return t.length > 1 && !STOP[t]; }); }
  function search(q) {
    var toks = tokens(q); if (!toks.length) return [];
    var nq = norm(q);
    return idx().map(function (it) {
      var sum = 0, hit = 0;
      toks.forEach(function (t) {
        var variants = [t].concat(SYN[t] || []), best = 0;
        variants.forEach(function (v, vi) {
          var w = vi === 0 ? 1 : 0.7, s = 0;
          if (it.nt.indexOf(' ' + v + ' ') > -1) s = 9;
          else if (it.nt.indexOf(' ' + v) > -1) s = 7;
          else if (v.length > 3 && it.nt.indexOf(v) > -1) s = 4;
          else if (it.nd.indexOf(' ' + v) > -1) s = 3;
          else if (it.nk.indexOf(' ' + v) > -1) s = 2;
          else if (v.length > 4 && (it.nd.indexOf(v) > -1 || it.nk.indexOf(v) > -1)) s = 1;
          else if (fuzzy(it, v)) s = 2.5;
          best = Math.max(best, s * w);
        });
        if (best > 0) hit++;
        sum += best;
      });
      if (!hit) return null;
      var cover = hit / toks.length;
      var score = sum * cover * cover;
      if (nq.length > 3 && it.nt.indexOf(nq) > -1) score += 12;
      if (it.type === 'Antwoord') score *= 1.25;
      else if (it.type === 'Pagina') score *= 1.1;
      return { it: it, s: score };
    }).filter(function (r) { return r && r.s >= 2; }).sort(function (a, b) { return b.s - a.s; });
  }
  function mark(text, q) {
    var html = escapeHtml(text);
    var toks = tokens(q).filter(function (t) { return t.length > 2; });
    if (!toks.length) return html;
    var re = new RegExp('(' + toks.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
    return html.replace(re, '<mark>$1</mark>');
  }
  var active = -1;
  // Rij onder de zoekresultaten: dezelfde vraag aan de zoekhulp stellen (zoekt in alle teksten van dyslexiecentraal.nl).
  function askRow(q) {
    if (!document.querySelector('[data-chat-open]') || q.trim().length < 3) return '';
    return '<button type="button" class="sr-ask" data-chat-ask="' + escapeHtml(q.trim()) + '">' +
      '<span class="ic tone-coral"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/></svg></span>' +
      '<span><strong>Vraag het de zoekhulp</strong><small>Zoekt in alle teksten van dyslexiecentraal.nl naar “' + escapeHtml(q.trim()) + '”</small></span></button>';
  }
  function renderResults(q) {
    if (!sResults) return;
    active = -1;
    var list, html = '';
    if (!q.trim()) {
      list = idx().filter(function (it) { return it.pop; }).map(function (it) { return { it: it }; });
      html += '<p class="sr-group">Veel gevraagd</p>';
      html += list.map(itemHtml).join('');
    } else {
      list = search(q);
      if (!list.length) {
        var sug = idx().filter(function (it) { return it.pop; }).slice(0, 4).map(function (it) { return { it: it }; });
        sResults.innerHTML = '<div class="sr-empty"><p><strong>Geen resultaten voor “' + escapeHtml(q) + '”.</strong></p><p>Probeer andere woorden, bekijk <a href="vragen.html">alle vragen</a> of <a href="contact.html">stel je vraag aan ons</a>.</p></div>' + askRow(q) +
          (sug.length ? '<p class="sr-group">Veelgestelde vragen</p>' + sug.map(function (r) { return itemHtml(r, ''); }).join('') + '<p class="sr-more"><a href="vragen.html">Alle vragen bekijken</a></p>' : '');
        return;
      }
      ['Antwoord', 'Pagina', 'Materiaal', 'Artikel'].forEach(function (type) {
        var g = list.filter(function (r) { return r.it.type === type; }).slice(0, TYPE_META[type].max);
        if (!g.length) return;
        html += '<p class="sr-group">' + TYPE_META[type].label + '</p>' + g.map(function (r) { return itemHtml(r, q); }).join('');
      });
    }
    sResults.innerHTML = html + (q.trim() ? askRow(q) : '');
    function itemHtml(r, qq) {
      var it = r.it, m = TYPE_META[it.type];
      return '<a class="sr-item' + (it.type === 'Antwoord' ? ' is-answer' : '') + '" role="option" aria-selected="false" href="' + escapeHtml(it.u) + '">' +
        '<span class="ic tone-' + m.tone + '"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + m.icon + '</svg></span>' +
        '<span><strong>' + mark(it.t, qq || '') + '</strong><small>' + escapeHtml(it.type === 'Antwoord' && it.d.length > 140 ? it.d.slice(0, 140).replace(/\s+\S*$/, '') + '…' : it.d) + '</small></span></a>';
    }
  }
  function setActive(i) {
    var items = $$('.sr-item', sResults); if (!items.length) return;
    active = (i + items.length) % items.length;
    items.forEach(function (el, j) { el.setAttribute('aria-selected', String(j === active)); el.id = 'sr-' + j; });
    sInput.setAttribute('aria-activedescendant', 'sr-' + active);
    items[active].scrollIntoView({ block: 'nearest' });
  }
  var lastFocus = null;
  function openSearch(q) {
    if (!dlg) return;
    q = q || '';
    lastFocus = document.activeElement;
    setDrawer(false); closeMegas(); setPrefs(false);
    if (dlg.hidden) { dlg.hidden = false; lockScroll(true); }
    sInput.value = q; renderResults(q);
    sInput.focus();
    try { sInput.setSelectionRange(q.length, q.length); } catch (e) { /* niet elk type ondersteunt dit */ }
  }
  function closeSearch() {
    if (!dlg || dlg.hidden) return;
    dlg.hidden = true; lockScroll(false);
    sInput.removeAttribute('aria-activedescendant');
    if (lastFocus && document.contains(lastFocus) && lastFocus.focus) lastFocus.focus();
  }
  $$('[data-search-open]').forEach(function (b) { b.addEventListener('click', function () { openSearch(''); }); });
  $$('[data-search-close]').forEach(function (b) { b.addEventListener('click', closeSearch); });
  if (sInput) {
    sInput.addEventListener('input', function () { renderResults(sInput.value); });
    sInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    });
    $('[data-search-form]').addEventListener('submit', function (e) {
      e.preventDefault();
      var items = $$('.sr-item', sResults);
      var target = items[active] || items[0];
      if (target) target.click();
      else if (sInput.value.trim()) location.href = 'vragen.html?q=' + encodeURIComponent(sInput.value.trim());
    });
  }
  if (sResults) sResults.addEventListener('click', function (e) {
    var a = e.target.closest('a.sr-item'); if (!a) return;
    var url = new URL(a.href, location.href);
    if (url.pathname === location.pathname && url.hash) { e.preventDefault(); closeSearch(); history.pushState(null, '', url.hash); openTarget(true); }
  });
  // Zoekveld in de hero opent de zoekervaring
  var heroForm = $('[data-hero-search]');
  // Openen op 'click' (niet op pointerdown): dan mag de browser de focus verplaatsen en gaat
  // het toetsenbord op telefoons (iOS/Android) ook echt open. Zonder zoekvenster blijft het een gewoon veld.
  if (heroForm && dlg && sInput) {
    var heroInput = $('input', heroForm);
    heroInput.addEventListener('click', function () { var v = heroInput.value; heroInput.value = ''; openSearch(v); });
    heroInput.addEventListener('input', function () { var v = heroInput.value; heroInput.value = ''; openSearch(v); });
    heroForm.addEventListener('submit', function (e) { e.preventDefault(); var v = heroInput.value; heroInput.value = ''; openSearch(v); });
  }

  /* ---------------- Toetsenbord ---------------- */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
    if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); openSearch(''); return; }
    if (e.key === 'Escape') {
      if (dlg && !dlg.hidden) closeSearch();
      else if (prefsPanel && !prefsPanel.hidden) setPrefs(false);
      else if (drawer && !drawer.hidden) setDrawer(false);
      else { var openMega = $('[data-mega][aria-expanded="true"]'); if (openMega) { closeMegas(); openMega.focus(); } }
    }
    if (e.key === 'Tab' && dlg && !dlg.hidden) { // focus binnen het zoekvenster houden
      var f = $$('input, button, a[href]', dlg).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------------- Vraag openen via #anker ---------------- */
  function openTarget(scroll) {
    var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    var el = document.getElementById(id);
    if (!el || el.tagName !== 'DETAILS') return;
    if ((el.closest('[hidden]') || el.hidden) && faqReveal) faqReveal(el);
    // Vraag binnen "Meer vragen": dat blok ook openklappen.
    for (var p = el.parentElement && el.parentElement.closest('details'); p; p = p.parentElement && p.parentElement.closest('details')) p.open = true;
    el.open = true;
    el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash');
    if (scroll !== false) el.scrollIntoView({ block: 'start' });
  }
  window.addEventListener('hashchange', function () { openTarget(true); });

  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = location.href.split('#')[0].split('?')[0] + '#' + b.dataset.copy;
      var done = function () { toast('Link gekopieerd'); };
      var fallback = function () { copyFallback(url); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback);
        else fallback();
      } catch (err) { fallback(); }
    });
  });
  // Klembord geweigerd: toon de link geselecteerd, zodat je hem zelf kunt kopiëren.
  function copyFallback(url) {
    var old = document.getElementById('copy-fallback-wrap'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'toast toast-copy'; t.id = 'copy-fallback-wrap';
    var lab = document.createElement('label'); lab.htmlFor = 'copy-fallback'; lab.textContent = 'Kopieer de link:';
    var inp = document.createElement('input'); inp.type = 'text'; inp.id = 'copy-fallback'; inp.readOnly = true; inp.value = url;
    t.appendChild(lab); t.appendChild(inp); body.appendChild(t);
    inp.focus(); inp.select();
    var close = function () { if (t.parentNode) t.remove(); };
    inp.addEventListener('blur', close);
    setTimeout(close, 10000);
  }

  /* ---------------- Vragenpagina: eerst de onderwerpen, dan één onderwerp ---------------- */
  // Overzicht: vragen.html · onderwerp: vragen.html#t-<onderwerp> · vraag: vragen.html#<vraag> · zoeken: vragen.html?q=…
  var faqReveal = null;
  var faq = $('[data-faq]');
  if (faq) {
    var qInput = $('[data-faq-q]', faq);
    var fOverview = $('[data-faq-overview]', faq), fBar = $('[data-faq-bar]', faq), fOther = $('[data-faq-other]', faq), fMore = $('[data-faq-more]', faq);
    var fGroups = $$('.faq-group', faq);
    var items = $$('.qa', faq).map(function (d) { return { el: d, text: norm(d.textContent), thema: d.dataset.thema }; });
    var st = { thema: '', q: new URLSearchParams(location.search).get('q') || '' };
    qInput.value = st.q;
    var themaFromHash = function () {
      var id = decodeURIComponent(location.hash.slice(1)); if (!id) return '';
      if (id.indexOf('t-') === 0 && $('[data-group="' + id.slice(2) + '"]', faq)) return id.slice(2);
      var el = document.getElementById(id);
      return el && el.classList.contains('qa') && faq.contains(el) ? el.dataset.thema : '';
    };
    var applyFaq = function () {
      var toks = tokens(st.q), n = 0;
      var mode = toks.length ? 'zoek' : st.thema ? 'thema' : 'overzicht';
      items.forEach(function (it) {
        var ok = mode === 'zoek' ? toks.every(function (t) { return it.text.indexOf(t) > -1 || (SYN[t] || []).some(function (s) { return it.text.indexOf(s) > -1; }); })
          : mode === 'thema' ? it.thema === st.thema : true;
        it.el.hidden = !ok; if (ok) n++;
      });
      fGroups.forEach(function (g) { g.hidden = mode === 'overzicht' || !$$('.qa', g).some(function (d) { return !d.hidden; }); });
      fOverview.hidden = mode !== 'overzicht';
      fBar.hidden = mode === 'overzicht';
      fMore.hidden = mode !== 'overzicht';
      fOther.hidden = mode !== 'thema';
      $$('a[data-thema]', fOther).forEach(function (a) { a.parentNode.hidden = a.dataset.thema === st.thema; });
      $('[data-faq-count]', faq).textContent = mode === 'zoek' ? (n === 1 ? '1 vraag gevonden' : n + ' vragen gevonden') : (n === 1 ? '1 vraag' : n + ' vragen');
      $('[data-faq-empty]', faq).hidden = mode !== 'zoek' || n > 0;
      if (mode === 'zoek' && n <= 2) items.forEach(function (it) { if (!it.el.hidden) it.el.open = true; });
      faq.dataset.mode = mode;
    };
    var toFaqTop = function () { var y = faq.getBoundingClientRect().top + window.scrollY - (parseInt(getComputedStyle(root).getPropertyValue('--header-h'), 10) || 72) - 16; if (window.scrollY > y) window.scrollTo({ top: y }); };
    var syncUrl = function () { history.replaceState(null, '', location.pathname + (st.q ? '?q=' + encodeURIComponent(st.q) : '') + location.hash); };
    var toGroup = function () { if (location.hash.indexOf('#t-') !== 0) return; var g = document.getElementById(location.hash.slice(1)); if (g) g.scrollIntoView({ block: 'start' }); };
    window.addEventListener('hashchange', function () {
      var t = themaFromHash(); if (t || !location.hash) { st.thema = t; st.q = ''; qInput.value = ''; syncUrl(); }
      applyFaq();
      if (location.hash) toGroup(); else toFaqTop();
    });
    $('[data-faq-home]', faq).addEventListener('click', function (e) {
      e.preventDefault(); st.thema = ''; st.q = ''; qInput.value = '';
      history.pushState(null, '', location.pathname); applyFaq(); toFaqTop();
    });
    qInput.addEventListener('input', function () { st.q = qInput.value; applyFaq(); syncUrl(); });
    faqReveal = function (el) { st.q = ''; qInput.value = ''; st.thema = el.dataset.thema; applyFaq(); syncUrl(); };
    st.thema = themaFromHash();
    applyFaq();
    toGroup();
  }

  /* ---------------- Filters: materialen ---------------- */
  var matWrap = $('[data-materials]');
  if (matWrap) {
    var ms = { voor: '', type: '', q: '' };
    var cards = $$('.mat-card', matWrap).map(function (c) { return { el: c, text: norm(c.textContent), voor: c.dataset.voor.split(' '), type: c.dataset.type }; });
    var applyMat = function () {
      var toks = tokens(ms.q), n = 0;
      cards.forEach(function (c) {
        var ok = (!ms.voor || c.voor.indexOf(ms.voor) > -1) && (!ms.type || c.type === ms.type) && toks.every(function (t) { return c.text.indexOf(t) > -1; });
        c.el.hidden = !ok; if (ok) n++;
      });
      $('[data-mat-count]', matWrap).textContent = n === 1 ? '1 materiaal' : n + ' materialen';
      $('[data-mat-empty]', matWrap).hidden = n > 0;
      $$('.chip[data-type]', matWrap).forEach(function (b) { var on = b.dataset.type === ms.type; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    };
    matWrap.addEventListener('click', function (e) {
      var b = e.target.closest('button.chip[data-type]'); if (!b) return;
      ms.type = b.dataset.type; applyMat();
    });
    // Keuze "Voor wie": eigen keuzelijst in dezelfde stijl als de lijsten op de rest van de site.
    var pick = $('[data-pick]', matWrap);
    if (pick) {
      var pBtn = $('.pick-btn', pick), pList = $('.pick-list', pick);
      var setPick = function (open, focus) {
        pList.hidden = !open; pBtn.setAttribute('aria-expanded', String(open));
        if (open && focus) ($('[aria-pressed="true"]', pList) || $('button', pList)).focus();
      };
      pBtn.addEventListener('click', function () { setPick(pList.hidden, true); });
      pList.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-voor]'); if (!b) return;
        ms.voor = b.dataset.voor;
        $$('button[data-voor]', pList).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        $('[data-pick-value]', pick).textContent = b.dataset.label;
        var ic = $('.icon', b).cloneNode(true); ic.classList.add('pick-ico');
        pBtn.replaceChild(ic, $('.pick-ico', pBtn));
        setPick(false); pBtn.focus(); applyMat();
      });
      pick.addEventListener('keydown', function (e) {
        if (pList.hidden) return;
        if (e.key === 'Escape') { e.stopPropagation(); setPick(false); pBtn.focus(); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          var bs = $$('button', pList), i = bs.indexOf(document.activeElement);
          bs[e.key === 'ArrowDown' ? Math.min(bs.length - 1, i + 1) : Math.max(0, i - 1)].focus();
        }
      });
      pick.addEventListener('focusout', function (e) { if (e.relatedTarget && !pick.contains(e.relatedTarget)) setPick(false); });
      document.addEventListener('click', function (e) { if (!pList.hidden && !pick.contains(e.target)) setPick(false); });
    }
    $('[data-mat-q]', matWrap).addEventListener('input', function (e) { ms.q = e.target.value; applyMat(); });
    applyMat();
  }


  /* ---------------- Actieve sectie in inhoudsopgaven ---------------- */
  var navs = $$('[data-toc], [data-stepnav], .aud-jump').map(function (nav) {
    var links = $$('a[href^="#"]', nav);
    return { nav: nav, links: links, targets: links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }), current: null };
  });
  var siteHeader = $('.site-header');
  var bars = $$('[data-section-bar]').map(function (bar) {
    return { bar: bar, after: $(bar.dataset.after), until: $(bar.dataset.until), on: false };
  }).filter(function (b) { return b.after && b.until; });
  var ticking = false;
  function onScroll() {
    ticking = false;
    if (bars.length) {
      var hb = siteHeader ? Math.max(0, siteHeader.getBoundingClientRect().bottom) : 0;
      bars.forEach(function (b) {
        var on = b.after.getBoundingClientRect().bottom < hb && b.until.getBoundingClientRect().bottom > hb + 160;
        if (on) b.bar.style.top = hb + 'px';
        if (on !== b.on) { b.on = on; b.bar.classList.toggle('is-on', on); }
      });
    }
    var offset = (parseInt(getComputedStyle(root).getPropertyValue('--header-h'), 10) || 72) + 90;
    navs.forEach(function (n) {
      var cur = null;
      n.targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= offset) cur = n.links[i]; });
      if (cur !== n.current) {
        n.links.forEach(function (a) { a.classList.toggle('is-current', a === cur); if (a === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
        n.current = cur;
        if (cur && n.nav.hasAttribute('data-stepnav')) { var ol = cur.closest('ol'); ol.scrollTo({ left: cur.offsetLeft - 16, behavior: 'smooth' }); }
      }
    });
    if (toTop) toTop.hidden = window.scrollY < 900;
  }
  var toTop = $('[data-to-top]');
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); var m = $('main'); if (m) m.focus({ preventScroll: true }); });
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------------- Feedback ---------------- */
  $$('[data-feedback]').forEach(function (f) {
    f.addEventListener('click', function (e) {
      if (!e.target.closest('[data-fb]')) return;
      $('.feedback-btns', f).hidden = true; $('.feedback-thanks', f).hidden = false;
    });
  });

  /* ---------------- Voorlezen ---------------- */
  var readBtns = $$('[data-read-toggle]');
  var bar = $('[data-reader-bar]');
  var synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
    readBtns.forEach(function (b) { b.hidden = true; });
  } else {
    var voice = null, queue = [], qi = 0, reading = false, paused = false, lastEl = null;
    var pickVoice = function () {
      var vs = synth.getVoices();
      voice = vs.filter(function (v) { return /^nl[-_]NL/i.test(v.lang) && /natural|online|neural/i.test(v.name); })[0] ||
        vs.filter(function (v) { return /^nl[-_]NL/i.test(v.lang); })[0] || vs.filter(function (v) { return /^nl/i.test(v.lang); })[0] || null;
    };
    pickVoice(); if ('onvoiceschanged' in synth) synth.onvoiceschanged = pickVoice;

    var SKIP = 'nav, .crumbs, [hidden], .feedback, .search-dialog, .toc, .stepnav, .chip-row, .filter-list, .qa-tags, .mat-tags, .route-roles, .qa-foot, .hero-pop, .sr-only, .mega, .drawer, .prefs-panel, .pick, .faq-bar, .more-qs > summary';
    var collect = function () {
      var sel = window.getSelection && String(window.getSelection()).trim();
      if (sel && sel.length > 15) return chunk([{ el: null, text: sel }]);
      var main = $('main');
      var nodes = $$('h1, h2, h3, p, li, .qa-q, .kid-q, blockquote, dt, dd, th, td', main).filter(function (el) {
        if (el.closest(SKIP)) return false;
        var d = el.closest('details'); if (d && !d.open && !el.closest('summary')) return false;
        if (!el.getClientRects().length) return false;
        if (el.querySelector('p, li, h2, h3, blockquote, .qa-q')) return false;
        return el.textContent.trim().length > 1;
      });
      return chunk(nodes.map(function (el) { return { el: el, text: el.textContent.replace(/\s+/g, ' ').trim() }; }));
    };
    var chunk = function (blocks) {
      var out = [];
      blocks.forEach(function (b) {
        var parts = b.text.match(/[^.!?]+[.!?]*\s*/g) || [b.text], buf = '';
        parts.forEach(function (p) { if ((buf + p).length > 220 && buf) { out.push({ el: b.el, text: buf }); buf = ''; } buf += p; });
        if (buf.trim()) out.push({ el: b.el, text: buf });
      });
      return out;
    };
    var highlight = function (el) {
      if (lastEl === el) return;
      if (lastEl) lastEl.classList.remove('is-reading');
      lastEl = el; if (!el) return;
      el.classList.add('is-reading');
      var r = el.getBoundingClientRect();
      if (r.top < 90 || r.bottom > window.innerHeight - 90) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    var speakNext = function () {
      if (!reading) return;
      if (qi >= queue.length) { stopReading(); return; }
      var b = queue[qi];
      var u = new SpeechSynthesisUtterance(b.text);
      u.lang = 'nl-NL'; if (voice) u.voice = voice; u.rate = 0.95;
      u.onstart = function () { highlight(b.el); };
      u.onend = function () { if (!reading) return; qi++; speakNext(); };
      u.onerror = function (ev) { if (ev.error === 'interrupted' || ev.error === 'canceled') return; qi++; speakNext(); };
      synth.speak(u);
    };
    var setUi = function (on) {
      readBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(on)); var s = $('span', b); if (s) s.textContent = on ? 'Stop voorlezen' : (b.getAttribute('data-label') || 'Lees voor'); });
      if (bar) bar.hidden = !on;
    };
    var startReading = function () {
      synth.cancel();
      queue = collect(); qi = 0; reading = true; paused = false;
      if (!queue.length) { reading = false; return; }
      setDrawer(false); setUi(true); setPause(false);
      speakNext();
    };
    var stopReading = function () {
      reading = false; paused = false; synth.cancel(); highlight(null); setUi(false);
    };
    var pauseBtn = $('[data-read-pause]');
    var setPause = function (p) {
      paused = p;
      if (!pauseBtn) return;
      pauseBtn.setAttribute('aria-label', p ? 'Verder voorlezen' : 'Pauzeren');
      pauseBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (p ? '<path d="M7 4v16l13-8z"/>' : '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>') + '</svg>';
      var lbl = $('.reader-label', bar); if (lbl) lbl.textContent = p ? 'Gepauzeerd' : 'Wordt voorgelezen';
    };
    readBtns.forEach(function (b) { b.addEventListener('click', function () { if (reading) stopReading(); else startReading(); }); });
    if (pauseBtn) pauseBtn.addEventListener('click', function () { if (paused) { synth.resume(); setPause(false); } else { synth.pause(); setPause(true); } });
    var stopBtn = $('[data-read-stop]'); if (stopBtn) stopBtn.addEventListener('click', stopReading);
    window.addEventListener('pagehide', function () { synth.cancel(); });
  }

  openTarget(true);
})();

/* ---------------- Begrippen: uitleg bij vaktermen (begin) ---------------- */
(function () {
  'use strict';
  if (!document.querySelector('button.term[data-term]')) return;
  var pop = document.createElement('div');
  pop.className = 'term-pop'; pop.id = 'term-pop'; pop.tabIndex = -1; pop.hidden = true;
  pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-labelledby', 'term-pop-t');
  pop.innerHTML = '<p class="term-pop-t" id="term-pop-t"></p><p class="term-pop-d"></p>' +
    '<p class="term-pop-foot"><a href="begrippen.html">Alle begrippen</a></p>' +
    '<button type="button" class="term-pop-x" aria-label="Uitleg sluiten"><span aria-hidden="true">×</span></button>';
  document.body.appendChild(pop);
  var cur = null;
  var place = function (btn) {
    var r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, vw = document.documentElement.clientWidth;
    var left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), vw - w - 8);
    var top = r.bottom + 8, above = false;
    if (top + h > window.innerHeight - 8 && r.top - h - 8 > 8) { top = r.top - h - 8; above = true; }
    pop.style.left = (left + window.pageXOffset) + 'px'; pop.style.top = (top + window.pageYOffset) + 'px';
    pop.classList.toggle('is-above', above);
  };
  var close = function (refocus) {
    if (!cur) return;
    var b = cur; cur = null; pop.hidden = true;
    b.setAttribute('aria-expanded', 'false');
    if (refocus) b.focus();
  };
  var open = function (btn) {
    if (cur === btn) { close(true); return; }
    close(false);
    cur = btn;
    pop.querySelector('.term-pop-t').textContent = btn.getAttribute('data-t');
    pop.querySelector('.term-pop-d').textContent = btn.getAttribute('data-d');
    pop.querySelector('.term-pop-foot a').href = 'begrippen.html#' + btn.getAttribute('data-term');
    pop.hidden = false;
    btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-controls', 'term-pop');
    place(btn); pop.focus();
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button.term[data-term]');
    if (b) { e.preventDefault(); open(b); return; }
    if (cur && !pop.contains(e.target)) close(false);
  });
  pop.querySelector('.term-pop-x').addEventListener('click', function () { close(true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && cur) { e.stopPropagation(); e.preventDefault(); close(true); }
  }, true);
  // Tab je uit de uitleg weg, dan sluit hij.
  pop.addEventListener('focusout', function (e) {
    var t = e.relatedTarget;
    if (cur && t && !pop.contains(t) && t !== cur) close(false);
  });
  window.addEventListener('resize', function () { if (cur) place(cur); });
})();
/* ---------------- Begrippen (einde) ---------------- */

/* ---------------- Zoekhulp (chat) ----------------
   De kennisbank (kennis.js, ±1,3 MB) en de zoekhulp (chat.js) worden pas geladen als iemand de zoekhulp opent. */
(function () {
  var fab = document.querySelector('[data-chat-open]');
  if (!fab) return;
  fab.hidden = false;
  var me = document.querySelector('script[src*="assets/js/app.js"]');
  var ver = me && me.getAttribute('src').indexOf('?') > -1 ? me.getAttribute('src').slice(me.getAttribute('src').indexOf('?')) : '';
  var state = 0, queue = [];
  function load(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = 'assets/js/' + src + ver; s.async = true;
      s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function ensure(then) {
    if (state === 2) { then(); return; }
    queue.push(then);
    if (state === 1) return;
    state = 1;
    fab.classList.add('is-loading'); fab.setAttribute('aria-busy', 'true');
    Promise.all([load('kennis.js'), load('chat.js')]).then(function () {
      state = 2; fab.classList.remove('is-loading'); fab.removeAttribute('aria-busy');
      var q = queue; queue = []; q.forEach(function (f) { f(); });
    }, function () {
      state = 0; fab.classList.remove('is-loading'); fab.removeAttribute('aria-busy'); queue = [];
      var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = 'De zoekhulp kon niet laden. Probeer het opnieuw.';
      document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
    });
  }
  window.openZoekhulp = function (q) { ensure(function () { window.DCChat.open(q); }); };
  fab.addEventListener('click', function () { ensure(function () { window.DCChat.toggle(); }); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-chat-ask]');
    if (!b) return;
    e.preventDefault();
    var q = b.getAttribute('data-chat-ask');
    var sc = document.querySelector('#zoeken:not([hidden]) [data-search-close]'); if (sc) sc.click();
    window.openZoekhulp(q);
  });
})();
/* ---------------- Zoekhulp (einde) ---------------- */
