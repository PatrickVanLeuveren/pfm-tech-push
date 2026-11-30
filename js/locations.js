/* Lumo — locaties: kaart-tab (filters, steden, buitenland, reiskosten) + echte kaart (Leaflet, lazy) met schematische fallback */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, ic } = L; const { addD, diffD, TODAY } = L.dt;
  const A = L.A, V = L.V, U = L.U; const api = L.api; const M = L.M, CATS = L.CATS, PAR = L.PARENTS;
  const $ = (s, r) => (r || document).querySelector(s); const sum = a => a.reduce((x, y) => x + y, 0); const E = eur0;
  const NL = c => c && c.lat > 50.7 && c.lat < 53.7 && c.lng > 3.2 && c.lng < 7.3;

  /* ---------- voorkeur: schematisch (standaard) of echte kaart ---------- */
  U.mapMode = 'schema'; try { if (localStorage.getItem('lumo.map') === 'real') U.mapMode = 'real'; } catch (e) { }
  A.mapMode = d => { U.mapMode = d.id; try { localStorage.setItem('lumo.map', d.id); } catch (e) { } L.tap(); L.render(true); if (L.sheets.length) L.refreshSheet(); };

  /* ---------- Leaflet lazy laden (cdnjs, exacte versie + SRI) ---------- */
  const LV = '1.9.4', CDN = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/' + LV + '/';
  const SRI = { js: 'sha512-BwHfrr4c9kmRkLw6iXFdzcdWV/PGkVgiIyIWLLlTSXzWQzxuSg4DiQUCpauz/EWjgk5TYQqX/kvn9pG1NpYfqg==' }; // = leaflet.js 1.9.4 (geverifieerd tegen het npm-pakket)
  let lfP = null, lfFailed = false;
  L.loadLeaflet = function () {
    if (window.L && window.L.map && window.L.version) return Promise.resolve(window.L);
    if (lfP) return lfP;
    lfP = new Promise((res, rej) => {
      if (!navigator.onLine) { rej(new Error('offline')); return; }
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = CDN + 'leaflet.css'; css.crossOrigin = 'anonymous'; document.head.appendChild(css);
      const s = document.createElement('script'); s.src = CDN + 'leaflet.js'; s.integrity = SRI.js; s.crossOrigin = 'anonymous'; s.async = true;
      const to = setTimeout(() => rej(new Error('timeout')), 8000);
      s.onload = () => { clearTimeout(to); window.L && window.L.map ? res(window.L) : rej(new Error('geen Leaflet')); }; s.onerror = () => { clearTimeout(to); rej(new Error('laden mislukt')); };
      document.head.appendChild(s);
    }).catch(e => { lfP = null; lfFailed = true; throw e; });
    return lfP;
  };

  /* ---------- tegels: PDOK BRT-Achtergrondkaart (NL), OpenStreetMap als fallback ---------- */
  const skin = () => document.documentElement.dataset.skin || 'dark';
  const TILES = {
    pdok: { url: 'https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/{layer}/EPSG:3857/{z}/{x}/{y}.png', attr: 'Kaart: <a href="https://www.pdok.nl" target="_blank" rel="noopener">© Kadaster / PDOK</a>', max: 19 },
    osm: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap-bijdragers</a>', max: 19 }
  };
  function addTiles(LF, map, host, inNL, onFail) {
    const layer = skin() === 'dark' ? 'grijs' : skin() === 'senior' ? 'standaard' : 'pastel';
    let src = inNL ? 'pdok' : 'osm', loaded = 0, errs = 0, tl = null, done = false;
    host._useOSM = () => { if (src !== 'osm') { src = 'osm'; mount(); } };
    const mount = () => {
      if (tl) map.removeLayer(tl); loaded = 0; errs = 0; const t = TILES[src];
      tl = LF.tileLayer(t.url, { layer, maxZoom: t.max, attribution: t.attr, className: 'lt lt-' + skin(), crossOrigin: true, detectRetina: true });
      tl.on('tileload', () => { loaded++; if (!done) { done = true; host.classList.add('tiles-ok'); } });
      tl.on('tileerror', () => { errs++; if (!loaded && errs >= 4) { if (src === 'pdok') { src = 'osm'; mount(); } else if (!done) { done = true; onFail('tegels'); } } });
      tl.addTo(map);
    };
    mount();
    setTimeout(() => { if (!done) { done = true; onFail('timeout'); } }, 7000);
  }

  /* ---------- markers in de accentkleur + eigen zoomknoppen ---------- */
  function clusters(pts) {
    const g = {}; pts.forEach(p => { (g[p.c] = g[p.c] || { c: p.c, lat: 0, lng: 0, n: 0, sum: 0 }); g[p.c].lat += p.lat; g[p.c].lng += p.lng; g[p.c].n++; g[p.c].sum += p.amount; });
    return Object.values(g).map(x => ({ c: x.c, lat: x.lat / x.n, lng: x.lng / x.n, n: x.n, sum: x.sum })).sort((a, b) => b.sum - a.sum);
  }
  L.mapClusters = clusters;
  const live = {}; // actieve Leaflet-kaarten per host-id
  function mountReal(host, pts, o) {
    o = o || {}; const id = host.id;
    if (live[id]) { try { live[id].remove(); } catch (e) { } delete live[id]; }
    host.classList.add('loading');
    return L.loadLeaflet().then(LF => {
      if (!host.isConnected) return;
      host.classList.remove('loading'); host.classList.add('real');
      const cl = clusters(pts); const nl = cl.filter(NL); const fitCl = nl.length ? nl : cl; const inNL = fitCl.every(NL) || o.mini;
      const map = LF.map(host.querySelector('.lmapc'), { zoomControl: false, attributionControl: true, scrollWheelZoom: !o.mini, dragging: !o.mini, touchZoom: !o.mini, doubleClickZoom: !o.mini, boxZoom: false, keyboard: !o.mini, tap: false, zoomSnap: 0.25, fadeAnimation: true, zoomAnimation: !matchMedia('(prefers-reduced-motion: reduce)').matches });
      map.attributionControl.setPrefix(false); live[id] = map;
      const fail = why => { host.classList.add('failed'); host.classList.remove('real'); try { map.remove(); } catch (e) { } delete live[id]; if (!o.mini) L.toast('Echte kaart kon niet laden — schematische kaart getoond'); };
      addTiles(LF, map, host, inNL, fail);
      const mx = Math.max(1, ...cl.map(x => x.sum));
      cl.forEach((x, i) => {
        const s = o.mini ? 26 : Math.round(26 + Math.sqrt(x.sum / mx) * 34);
        const icon = LF.divIcon({ className: 'lmw', iconSize: [s, s], html: `<span class="lm${U.spend.city === x.c ? ' on' : ''}${o.mini ? ' pin' : ''}" style="--s:${s}px;animation-delay:${i * 60}ms">${o.mini ? '' : `<b>${x.n}</b>`}</span>${!o.mini && i < 5 ? `<em>${esc(x.c)}</em>` : ''}` });
        const mk = LF.marker([x.lat, x.lng], { icon, keyboard: true, title: x.c + ' · ' + E(x.sum), riseOnHover: true }).addTo(map);
        if (!o.mini) mk.on('click', () => A.mapcity({ id: x.c }));
      });
      const fit = (anim) => { if (!fitCl.length) { map.setView([52.2, 5.3], 7); return; } if (fitCl.length === 1) map.setView([fitCl[0].lat, fitCl[0].lng], o.mini ? 13 : 11, { animate: anim }); else map.fitBounds(LF.latLngBounds(fitCl.map(x => [x.lat, x.lng])), { padding: [40, 40], maxZoom: 12, animate: anim }); };
      host._goto = c => { const x = cl.find(y => y.c === c); if (!x) return; if (!NL(x) && host._useOSM) host._useOSM(); map.flyTo([x.lat, x.lng], 11, { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1.2 }); };
      fit(false);
      host._fit = () => fit(true); host._zoom = d => map.zoomBy ? map.zoomBy(d) : map.setZoom(map.getZoom() + d);
      setTimeout(() => map.invalidateSize(), 60);
    }).catch(() => { host.classList.remove('loading'); host.classList.add('failed'); if (!o.mini) L.toast(navigator.onLine ? 'Echte kaart kon niet laden — schematische kaart getoond' : 'Offline — schematische kaart getoond'); });
  }
  A.mapZoom = (d, el) => { const h = el.closest('.lmap'); if (h && h._zoom) h._zoom(+d.d); };
  A.mapFit = (d, el) => { const h = el.closest('.lmap'); if (h && h._fit) h._fit(); };

  /* kaart-host: schematisch zit er altijd in (fallback), de echte kaart komt eroverheen */
  L.mapHost = function (id, pts, o) {
    o = o || {}; const real = U.mapMode === 'real';
    return `<div class="lmap${real ? ' want' : ''}${o.mini ? ' mini' : ''}" id="${id}" data-mini="${o.mini ? 1 : ''}"><div class="lschema">${L.mapNL(pts, { sel: o.sel })}</div>${real ? `<div class="lmapc" aria-label="Kaart"></div><div class="lspin"><i></i></div>${o.mini ? '' : `<div class="lctl"><button data-a="mapZoom" data-d="1" aria-label="Inzoomen">${ic('plus', 18)}</button><button data-a="mapZoom" data-d="-1" aria-label="Uitzoomen"><svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 12h14"/></svg></button><button data-a="mapFit" aria-label="Alles in beeld"><svg class="ic" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>`}` : ''}</div>`;
  };
  L.mapMount = function (root, id, pts, o) { const h = $('#' + id, root); if (h && U.mapMode === 'real') mountReal(h, pts, o); };

  /* ================================================================
     Kaart-tab in Uitgaven
     ================================================================ */
  function mapData(f, to) {
    const u = U.spend; if (u.mapRange) { f = L.dt.addM(TODAY, -u.mapRange, L.dt.pD(TODAY).getDate()); to = TODAY; } const all = api.SearchTransactions({ from: f, to, dir: 'out', limit: 2000 }).items.filter(L.isSpend);
    const sel = all.filter(t => (!u.mapCat || (CATS[t.cat] || {}).p === u.mapCat) && (!u.mapTag || t.tags.includes(u.mapTag)));
    const geo = sel.filter(t => t.geo); const pts = geo.map(t => Object.assign({ amount: -t.a, id: t.id }, t.geo));
    const cats = [...new Set(all.filter(t => t.geo).map(t => (CATS[t.cat] || {}).p))].filter(Boolean);
    const tags = [...new Set(all.flatMap(t => t.tags))].sort();
    return { all, sel, geo, pts, online: sel.filter(t => !t.geo).length, cats, tags };
  }
  L.mapTab = function (f, to) {
    const u = U.spend; const d = mapData(f, to); const cl = clusters(d.pts); const byCount = cl.slice().sort((a, b) => b.n - a.n)[0];
    const home = S.cfg.city; const abroad = cl.filter(x => !NL(x)); const abroadSum = sum(abroad.map(x => x.sum)); const away = cl.filter(x => NL(x) && x.c !== home); const awaySum = sum(away.map(x => x.sum));
    const mx = cl[0] ? cl[0].sum : 1; const trav = d.sel.filter(t => t.tags.includes('#reis') || (t.tags.includes('#zakelijk') && ['ov', 'auto', 'fiets'].includes(t.cat)));
    return `<div class="card mapcard2">
<div class="mfl"><div class="seg3 mrange">${[[0, 'Deze periode'], [3, '3 maanden'], [12, '12 maanden']].map(([k, n]) => `<button class="${(u.mapRange || 0) === k ? 'on' : ''}" data-a="mapRange" data-id="${k}">${n}</button>`).join('')}</div><div class="seg2 msw"><button class="${U.mapMode !== 'real' ? 'on' : ''}" data-a="mapMode" data-id="schema">Schematisch</button><button class="${U.mapMode === 'real' ? 'on' : ''}" data-a="mapMode" data-id="real">Echte kaart</button></div></div>
${L.mapHost('spendmap', d.pts, { sel: u.city })}
<div class="chips scroll mchips"><button class="chip${!u.mapCat && !u.mapTag ? ' on' : ''}" data-a="mapFilter" data-k="all">Alles</button>${d.cats.map(p => `<button class="chip${u.mapCat === p ? ' on' : ''}" data-a="mapFilter" data-k="cat" data-id="${p}">${PAR[p].i} ${PAR[p].n}</button>`).join('')}${d.tags.map(g => `<button class="chip${u.mapTag === g ? ' on' : ''}" data-a="mapFilter" data-k="tag" data-id="${esc(g)}">${esc(g)}</button>`).join('')}</div>
<div class="mstats"><div><small>Vaakst</small><b>${byCount ? esc(byCount.c) : '—'}</b><em>${byCount ? byCount.n + '× betaald' : ''}</em></div><div><small>Elders</small><b>${E(awaySum + abroadSum)}</b><em>${away.length + abroad.length} plaatsen</em></div><div><small>Online</small><b>${d.online}</b><em>zonder locatie</em></div></div></div>
${abroad.length ? `<button class="card abroad" data-a="mapGoto" data-id="${esc(abroad[0].c)}"><span class="te">🌍</span><div class="tm"><b>Buitenland: ${E(abroadSum)}</b><small>${abroad.map(x => esc(x.c) + ' ' + E(x.sum)).join(' · ')}</small></div>${ic('chev', 16)}</button>` : ''}
${trav.length ? `<button class="card abroad" data-a="mapFilter" data-k="tag" data-id="#reis"><span class="te">🚆</span><div class="tm"><b>Zakelijke reiskosten: ${E(-sum(trav.map(t => t.a)))}</b><small>${trav.length} ritten · aftrekbaar · ${[...new Set(trav.filter(t => t.geo).map(t => t.geo.c))].slice(0, 4).join(', ')}</small></div>${ic('chev', 16)}</button>` : ''}
${L.sec('Per plaats', `<small class="mut">${cl.length} plaatsen · ${d.geo.length} betalingen</small>`)}
<div class="card list">${cl.slice(0, 10).map(x => `<button class="row ${u.city === x.c ? 'on' : ''}" data-a="mapcity" data-id="${esc(x.c)}"><span class="logo emo" style="--sz:42px;background:color-mix(in srgb, var(--ac) 16%, transparent)">${NL(x) ? (x.c === home ? '🏠' : ic('pin', 20)) : '🌍'}</span><span class="rm"><b>${esc(x.c)}</b><small>${x.n} betaling${x.n === 1 ? '' : 'en'} · gem. ${E(x.sum / x.n)}</small><span class="sbar"><i style="width:${x.sum / mx * 100}%;background:var(--ac)"></i></span></span><span class="ra">${E(x.sum)}</span></button>`).join('') || '<p class="empty">Geen betalingen met locatie voor dit filter</p>'}</div>`;
  };
  L.mapTabAfter = (root, f, to) => { const d = mapData(f, to); L.mapMount(root, 'spendmap', d.pts); };
  A.mapGoto = d => { const h = $('#spendmap'); if (h && h.classList.contains('real') && h._goto) { h._goto(d.id); h.scrollIntoView({ block: 'center', behavior: 'smooth' }); } else A.mapcity({ id: d.id }); };
  A.mapRange = d => { U.spend.mapRange = +d.id || 0; L.tap(); L.render(true); };
  A.mapFilter = d => { const u = U.spend; if (d.k === 'all') { u.mapCat = null; u.mapTag = null; } else if (d.k === 'cat') { u.mapCat = u.mapCat === d.id ? null : d.id; u.mapTag = null; } else { u.mapTag = u.mapTag === d.id ? null : d.id; u.mapCat = null; } u.tab = 'map'; L.tap(); if (S.route !== 'spend') L.go('spend'); else L.render(true); };

  /* transactie-detail: kleine kaart met pin */
  L.txMapHTML = t => L.mapHost('txmap', [Object.assign({ amount: 1 }, t.geo)], { mini: true });
  L.txMapAfter = (root, t) => { if (t && t.geo) L.mapMount(root, 'txmap', [Object.assign({ amount: 1 }, t.geo)], { mini: true }); };

  /* Vraag Lumo: locaties */
  L.locQuestion = function () {
    const [f] = L.fmBounds(TODAY, -2); const items = api.SearchTransactions({ from: f, to: TODAY, dir: 'out', limit: 3000 }).items.filter(L.isSpend);
    const pts = items.filter(t => t.geo).map(t => Object.assign({ amount: -t.a }, t.geo)); const cl = clusters(pts); if (!cl.length) return null;
    const home = S.cfg.city; const most = cl.slice().sort((a, b) => b.n - a.n)[0]; const out = cl.filter(x => x.c !== home); const ab = cl.filter(x => !NL(x));
    const online = items.filter(t => !t.geo).length;
    return { q: 'Waar geef ik mijn geld uit?', a: `De afgelopen 3 maanden het vaakst in ${most.c} (${most.n}×, ${E(most.sum)}). Buiten ${home}: ${E(sum(out.map(x => x.sum)))} in ${out.length} plaatsen${out[0] ? ', vooral ' + out[0].c : ''}.${ab.length ? ' Buitenland: ' + ab.map(x => x.c + ' ' + E(x.sum)).join(', ') + '.' : ''} ${online} betalingen waren online.`, svc: ['SearchTransactions', 'AmountsByCategory'], cta: { label: 'Op de kaart', a: 'mapOpen' } };
  };
  A.mapOpen = () => { L.closeAllSheets(); U.spend.tab = 'map'; L.go('spend'); };
})();
