/* Lumo — nieuwe klant zonder historie ("koude start"): Emma (kan haar oude bank koppelen via PSD2) en
   Jesse (geen andere bank; eigen eerdere gegevens bij Lumo Bank of gewoon laten leren).
   Hoe ver de transacties teruggaan bepaalt hoe "koud" iemand is: weinig dagen = voorlopige cijfers + leermodus,
   na het laden van historie = voorspellingen ontgrendeld (push + nudge). */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, ic } = L; const T = L.dt; const { addD, diffD, TODAY, pD } = T;
  const A = L.A, U = L.U, IN = L.IN; const api = L.api; const M = L.M; const $ = (s, r) => (r || document).querySelector(s);
  const sum = a => a.reduce((x, y) => x + y, 0); const r2 = n => Math.round(n * 100) / 100;
  const C = () => S.cold || (S.cold = {});

  /* ================================================================
     Persona's (data)
     ================================================================ */
  const lastDay = d => { const t = pD(TODAY); let y = t.getFullYear(), m = t.getMonth(); const mk = (yy, mm) => T.fmtD(new Date(yy, mm, Math.min(d, T.dim(yy, mm)), 12)); let dt = mk(y, m); if (dt > TODAY) { const x = new Date(y, m - 1, 1, 12); dt = mk(x.getFullYear(), x.getMonth()); } return dt; };
  const salAgo = diffD(TODAY, lastDay(25));
  const openAgo = Math.max(7, salAgo + 3);                       // dagen geleden dat de nieuwe rekening is geopend
  const cap = n => Math.max(0, Math.min(n, openAgo - 1));

  L.PERSONAS.emma = {
    id: 'emma', name: 'Emma', full: 'Emma Verhoeven', age: 19, role: 'Eerste baan · net overgestapt', city: 'Breda', group: 'young', variant: 'Nieuw',
    theme: 'dark', ac: '#38E8FF', ac2: '#7C5CFF', onac: '#001A22', seed: 19, payday: 25, buffer: 60, leftover: 40, cold: true,
    tagline: 'Net bij Lumo: laat Lumo je leren kennen', age_band: 'nieuwe klant',
    blurb: 'Een nieuwe rekening en nog geen geschiedenis. Zie hoe Lumo eerlijk is over wat het nog niet weet — en hoe één koppeling met je oude bank alles in seconden ontgrendelt.',
    oldBank: { hist: 'emma' }, histAgo: openAgo,
    extraM: `bakker2|Bakkerij Van Oost|BO|#E8A33D|salaris
kamer2|Kamerverhuur Van Dijk|KD|#475569|huur`,
    acc: [
      { id: 'pay', type: 'payment', bank: 'Lumo', name: 'Lumo Betalen', iban: 'NL64 LUMO 0907 3341 28', bal: 2406.51 },
      { id: 'save', type: 'savings', bank: 'Lumo', name: 'Lumo Sparen', iban: 'NL12 LUMO 0907 3341 36', rate: 2.6 }
    ],
    pots: [{ id: 'vak', n: 'Eerste vakantie', i: '🏝️', target: 900, months: 8, inlay: 60, initial: 100, start: -1, c: '#38E8FF' }],
    rec: [], vary: [],
    oneoffs: [
      { m: 'xfer', a: 900, ago: openAgo - 1, cat: 'interne', note: 'Startbedrag van je oude rekening' },
      { m: 'bakker2', a: 1640, ago: salAgo, cat: 'salaris', note: 'Eerste salaris' },
      { m: 'ah', a: -23.4, ago: cap(5) }, { m: 'ns', a: -18.6, ago: cap(4) }, { m: 'starbucks', a: -4.2, ago: cap(3) },
      { m: 'tb', a: -21.5, ago: cap(2) }, { m: 'hm', a: -34.99, ago: cap(2) }, { m: 'bar', a: -27, ago: cap(1) }
    ],
    today: [{ m: 'coco', a: -3.8 }],
    dds: [
      { id: 'dd1', m: 'kamer2', a: -520, in: 2, ref: 'Huur december', mandate: 'MND-6102' },
      { id: 'dd2', m: 'zk', a: -138.45, in: 2, ref: 'Zorgpremie december', mandate: 'MND-3318' },
      { id: 'dd3', m: 'odido', a: -15, in: 6, ref: 'Sim-only december', mandate: 'MND-7745' }
    ],
    sched: [], expected: [], tagRules: { extra: ['#eerstebaan'] }
  };
  L.COLD_HIST = {
    emma: {
      extraM: L.PERSONAS.emma.extraM, seed: 4242, payday: 25, leftover: 60, city: 'Breda',
      rec: [
        { m: 'bakker2', a: 1640, d: 25, cat: 'salaris' }, { m: 'kamer2', a: -520, d: 1, cat: 'huur' }, { m: 'zk', a: -138.45, d: 1 },
        { m: 'odido', a: -15, d: 15 }, { m: 'netflix', a: -8.99, d: 12 }, { m: 'spotify', a: -11.99, d: 7 }, { m: 'basicfit', a: -24.99, d: 5 },
        { m: 'ns', a: [-52, -20], d: [1, 20], cat: 'ov', irregular: true }
      ],
      vary: [
        { cat: 'supermarkt', m: 170, n: [8, 11], ms: ['ah', 'jumbo', 'lidl'], w: [5, 3, 2] }, { cat: 'koffie', m: 35, n: [4, 8], ms: ['starbucks', 'coco'] },
        { cat: 'bezorgen', m: 45, n: [2, 4], ms: ['tb', 'dominos'], w: [4, 1] }, { cat: 'uitgaan', m: 75, n: [3, 5], ms: ['bar', 'club'], we: 1 }, { cat: 'kleding', m: 45, n: [1, 2], ms: ['hm', 'zara'] }
      ]
    },
    jesse: {
      extraM: `plusbaan|Plus Enschede (bijbaan)|P+|#00A651|salaris
ouders|Pa & ma (zakgeld)|PM|#F472B6|terug`, seed: 5151, payday: 28, leftover: 20, city: 'Enschede',
      rec: [
        { m: 'ouders', a: 60, d: 1, cat: 'terug', note: 'Zakgeld' }, { m: 'plusbaan', a: [255, 310], every: 28, j: 2, cat: 'salaris', note: 'Bijbaan' },
        { m: 'simyo', a: -10, d: 15 }, { m: 'spotify', a: -5.99, d: 7, note: 'Student' }
      ],
      vary: [
        { cat: 'koffie', m: 40, n: [4, 8], ms: ['mcd', 'smullers'] }, { cat: 'hobby', m: 22, n: [1, 2], ms: ['steam'] }, { cat: 'kleding', m: 35, n: [1, 2], ms: ['hm'] },
        { cat: 'uitgaan', m: 28, n: [1, 2], ms: ['pathe'] }, { cat: 'ov', m: 22, n: [2, 4], ms: ['ns'] }
      ]
    }
  };
  L.PERSONAS.jesse = {
    id: 'jesse', name: 'Jesse', full: 'Jesse Mulder', age: 18, role: 'Eerste rekening ooit', city: 'Enschede', group: 'young', variant: 'Nieuw',
    theme: 'dark', ac: '#FF9F43', ac2: '#FF5C8A', onac: '#1E0F00', seed: 18, payday: 28, buffer: 25, leftover: 20, cold: true, noPSD2: true,
    tagline: 'Net 18 · geen andere bank om te koppelen', age_band: 'nieuwe klant',
    blurb: 'Jesse heeft alleen deze rekening en niets om te koppelen. Zie hoe Lumo dan toch snel nuttig wordt: een paar vragen, zijn eigen jongerenrekening-gegevens bij Lumo Bank — of gewoon even leren.',
    ownHistory: { hist: 'jesse', label: 'Jongerenrekening bij Lumo Bank', months: 14 }, histAgo: 4,
    extraM: L.COLD_HIST.jesse.extraM,
    acc: [
      { id: 'pay', type: 'payment', bank: 'Lumo', name: 'Lumo Betalen', iban: 'NL39 LUMO 0944 5120 07', bal: 185.46 },
      { id: 'save', type: 'savings', bank: 'Lumo', name: 'Lumo Sparen', iban: 'NL81 LUMO 0944 5120 15', rate: 2.6 }
    ],
    pots: [{ id: 'rijb', n: 'Rijbewijs', i: '🚗', target: 2200, months: 14, inlay: 50, initial: 0, start: -1, c: '#FF9F43' }],
    rec: [], vary: [],
    oneoffs: [
      { m: 'ouders', a: 250, ago: 3, cat: 'terug', note: 'Zakgeld van pa & ma' }, { m: 'lidl', a: -9.8, ago: 2 }, { m: 'mcd', a: -7.4, ago: 2 },
      { m: 'steam', a: -19.99, ago: 1 }, { m: 'hm', a: -24.95, ago: 1 }
    ],
    today: [{ m: 'smullers', a: -2.9 }],
    dds: [{ id: 'dd1', m: 'simyo', a: -10, in: 4, ref: 'Sim-only december', mandate: 'MND-2204' }],
    sched: [], expected: [{ id: 'e1', label: 'Eerste loon bijbaan', m: 'plusbaan', a: 285, in: 6, note: 'Het exacte bedrag weet je nog niet' }],
    tagRules: { extra: ['#eerste'] }
  };

  /* ================================================================
     Hoe "koud" is iemand? — historiediepte uit de transacties
     ================================================================ */
  L.histDays = () => { const ds = S.data.tx.map(t => t.d); return ds.length ? diffD(TODAY, ds.reduce((a, b) => (a < b ? a : b))) : 0; };
  L.coldState = function () {
    if (!S.cfg || !S.cfg.cold) return null;
    const days = L.histDays(); const pats = S.patterns.filter(p => p.status !== 'rejected' && ((L.accById(p.acc) || {}).type !== 'savings') && !p.transfer);
    const det = pats.filter(p => !p.manual), man = pats.filter(p => p.manual);
    const unlocked = days >= 60 && det.length >= 3; const first = addD(TODAY, -days);
    const score = Math.min(1, Math.min(1, days / 120) * 0.55 + Math.min(1, man.length / 4) * 0.25 + Math.min(1, det.length / 8) * 0.2);
    return { days, first, detected: det.length, certain: det.filter(p => p.status === 'certain' || p.status === 'accepted').length, sugg: det.filter(p => p.status === 'suggested').length, manual: man.length, unlocked, score: unlocked ? 1 : score, weekly: addD(first, 21), monthly: addD(first, 90) };
  };
  L.salaryKnown = () => !S.cfg.cold || S.patterns.some(p => p.dir > 0 && p.cat === 'salaris' && p.status !== 'rejected');
  /* "vrij te besteden" is voorlopig zolang Lumo je nog niet kent: 15% extra marge */
  const _sts = L.safeToSpend;
  L.safeToSpend = function () {
    const r = _sts(); const c = L.coldState(); r.prelim = !!c && !c.unlocked;
    if (r.prelim && r.safe > 0) { r.safe = r2(r.safe * 0.85); r.perDay = r2(r.safe / Math.max(1, r.days)); }
    return r;
  };

  /* ================================================================
     Historie laden (PSD2 óf eigen bank) → patronen → ontgrendeld
     ================================================================ */
  function nextOcc(day) { let d = T.addM(TODAY, 0, day); if (d <= TODAY) d = T.addM(TODAY, 1, day); return d; }
  L.loadHistory = function (o) {
    const cfg = S.cfg; const h = L.COLD_HIST[o.hist]; const ago = cfg.histAgo || 7; const cutoff = addD(TODAY, -ago);
    const tmp = { id: '_hist', name: 'x', full: 'x', age: 19, role: 'x', city: h.city, group: 'young', theme: 'dark', ac: '#000', ac2: '#000', onac: '#fff', seed: h.seed, payday: h.payday, buffer: 0, leftover: h.leftover,
      acc: [{ id: 'pay', type: 'payment', bank: 'Oud', name: 'Oude rekening', iban: 'NL00 OUD0 0000 0000 00', bal: 1500 }], pots: [], rec: h.rec, vary: h.vary, oneoffs: [], today: [], dds: [], sched: [], expected: [], tagRules: {}, extraM: h.extraM };
    L.PERSONAS._hist = tmp; let gen; try { gen = L.generate('_hist'); } finally { delete L.PERSONAS._hist; }
    const keep = gen.tx.filter(t => t.d <= cutoff && !t.transfer); let n = 0;
    keep.forEach(t => { t.acc = 'pay'; t.id = 'h' + (++n) + (o.source === 'psd2' ? 'p' : 'o'); t.src = o.source; });
    const pay = S.data.accounts.find(a => a.id === 'pay'); pay.open = r2(pay.open - sum(keep.map(t => t.a)));
    S.data.tx.push(...keep);
    if (o.source === 'psd2') {
      const bank = o.bank; const ext = { id: 'old1', type: 'external', bank: bank.n, name: bank.n + ' Betaalrekening', iban: 'NL' + (20 + (bank.n.length * 7) % 60) + ' ' + bank.id.toUpperCase().padEnd(4, 'X').slice(0, 4) + ' 0412 5567 89', color: bank.c, selected: true, open: 912.4, hist: true };
      S.data.accounts.push(ext); S.selected.add('old1');
      S.data.tx.push({ id: 'hx1', d: cutoff, a: -900, m: 'xfer', acc: 'old1', cat: 'interne', transfer: true, note: 'Startbedrag naar je nieuwe rekening', geo: null, tags: [], src: 'psd2' });
    }
    S.data.tx.sort((a, b) => b.d.localeCompare(a.d));
    L.detect();
    // handmatige patronen en verwachtingen die nu zijn "ingehaald" door echte patronen: opruimen
    const real = S.patterns.filter(p => !p.manual);
    S.patterns = S.patterns.filter(p => !(p.manual && real.some(q => q.dir === p.dir && q.cat === p.cat && Math.abs(q.amount - p.amount) / Math.max(1, p.amount) < 0.25)));
    S.expected = S.expected.filter(e => !(e.m && real.some(q => q.m === e.m && q.dir > 0)));
    C().loaded = { source: o.source, bank: o.bank ? o.bank.n : o.label, n, at: Date.now() };
    return { n, patterns: real.length };
  };
  L.checkUnlock = function (explicit) {
    const c = L.coldState(); const st = C(); if (!c || !c.unlocked || st.notified) return false;
    st.notified = true; st.readyAt = Date.now(); const months = Math.max(1, Math.round(c.days / 30)); const subs = L.subscriptions().length;
    L.notify({ id: 'cold-ready', kind: 'ready', title: '🔓 Je gegevens zijn gereed — voorspellingen ontgrendeld', body: `${months} maanden aan transacties zijn verwerkt. Lumo kent nu ${c.certain} vaste lasten${c.sugg ? `, heeft ${c.sugg} suggestie${c.sugg > 1 ? 's' : ''} om te bevestigen` : ''} en ${subs} abonnement${subs === 1 ? '' : 'en'}. Je ‘vrij te besteden’ is niet meer voorlopig.`, actions: [{ label: 'Bekijk agenda', a: 'coldGoUp' }, { label: 'Abonnementen', a: 'coldGoSubs', ghost: 1 }] });
    if (explicit) setTimeout(() => L.openSheet(unlockHTML), 500);
    return true;
  };
  A.coldGoUp = () => { A.pushClose && A.pushClose(); L.closeAllSheets(true); L.go('upcoming'); };
  A.coldGoSubs = () => { A.pushClose && A.pushClose(); L.closeAllSheets(true); L.go('subs'); };
  function unlockHTML() {
    const c = L.coldState(); const sts = L.safeToSpend(); const st = C().loaded || {}; const subs = L.subscriptions();
    return `<div class="unlock"><div class="ulk">🔓</div><h2>Voorspellingen ontgrendeld</h2><p class="mut">${st.n ? st.n + ' transacties' : 'Je gegevens'} verwerkt${st.bank ? ' · ' + esc(st.bank) : ''}. Lumo kent je nu — dit verandert er:</p>
<div class="mt1"><div><small>Vaste lasten</small><b>${c.certain}</b></div><div><small>Suggesties</small><b>${c.sugg}</b></div><div><small>Abonnementen</small><b>${subs.length}</b></div></div>
<div class="card list"><div class="row"><span class="te">🔮</span><span class="rm"><b>Agenda met voorspellingen</b><small>Zekere betalingen en suggesties om te bevestigen</small></span></div><div class="row"><span class="te">✅</span><span class="rm"><b>Vrij te besteden: ${eur0(Math.max(0, sts.safe))}</b><small>Niet langer voorlopig — gebaseerd op ${Math.round(c.days / 30)} maanden</small></span></div><div class="row"><span class="te">🔁</span><span class="rm"><b>Abonnementen en prijsverhogingen</b><small>Herkend uit je geschiedenis</small></span></div></div>
<button class="btn block big" data-a="coldGoUp">Bekijk mijn agenda</button><button class="btn block ghost" data-a="closeSheet">Later</button></div>`;
  }

  /* ---------- PSD2-flow (Emma) en eigen-bank-flow (Jesse) ---------- */
  A.coldBank = () => { U.cb = { mode: 'psd2', step: 0, bank: null, p: 0 }; if (L.sheets.length) L.closeSheet(true); L.openSheet(cbHTML, { full: true }); };
  A.coldOwn = () => { U.cb = { mode: 'own', step: 1, p: 0 }; if (L.sheets.length) L.closeSheet(true); L.openSheet(cbHTML, { full: true }); };
  function cbHTML() {
    const u = U.cb; const cfg = S.cfg;
    if (u.mode === 'psd2') {
      if (u.step === 0) return `<div class="sh2"><h2>Haal je geschiedenis op</h2><p class="mut">Kies je oude bank. Je logt veilig in bij die bank; Lumo kijkt alleen mee (PSD2, alleen-lezen) en ziet nooit je wachtwoord.</p></div><div class="banks">${L.BANKS.map(b => `<button class="bank" data-a="coldPick" data-id="${b.id}"><i style="background:${b.c}">${b.n[0]}</i><span>${b.n}</span></button>`).join('')}</div>`;
      const b = L.BANKS.find(x => x.id === u.bank);
      if (u.step === 1) return `<div class="consent"><div class="cb" style="background:${b.c}">${b.n[0]}</div><h2>${b.n} → Lumo</h2><p class="mut">Lumo vraagt toestemming voor:</p><ul><li>${ic('check', 16)} Saldo en rekeninggegevens inzien</li><li>${ic('check', 16)} <b>Transacties van de afgelopen 24 maanden</b></li><li>${ic('check', 16)} Vaste lasten, abonnementen en inkomsten herkennen</li></ul><div class="card pad"><small class="mut">${ic('lock', 14)} Alleen-lezen · geldig 180 dagen · altijd in te trekken. Lumo kan geen geld overmaken van deze rekening.</small></div><button class="btn block big" data-a="coldConsent">Toestemming geven</button><button class="btn block ghost" data-a="closeSheet">Annuleren</button></div>`;
    }
    if (u.mode === 'own' && u.step === 1) { const oh = cfg.ownHistory; return `<div class="consent"><div class="cb" style="background:var(--ac);color:var(--onac)">L</div><h2>${esc(oh.label)}</h2><p class="mut">Je had al een rekening bij Lumo Bank voordat je 18 werd. Mogen wij die gegevens gebruiken om je beter te helpen?</p><ul><li>${ic('check', 16)} <b>${oh.months} maanden</b> aan eerdere transacties</li><li>${ic('check', 16)} Zakgeld, bijbaan en vaste lasten herkennen</li><li>${ic('check', 16)} Blijft binnen Lumo Bank — niets gaat naar derden</li></ul><div class="card pad"><small class="mut">${ic('lock', 14)} Je kunt dit altijd intrekken onder Meer → Privacy. Zonder toestemming blijft Lumo gewoon leren van nu af aan.</small></div><button class="btn block big" data-a="coldConsent">Ja, gebruik mijn gegevens</button><button class="btn block ghost" data-a="closeSheet">Liever niet</button></div>`; }
    const steps = u.mode === 'psd2' ? ['Beveiligde verbinding', 'Tot 24 maanden transacties ophalen', 'Winkels & locaties herkennen', 'Patronen en abonnementen zoeken'] : ['Oude rekening gevonden', `${cfg.ownHistory.months} maanden transacties ophalen`, 'Winkels & locaties herkennen', 'Patronen en abonnementen zoeken'];
    const bn = u.mode === 'psd2' ? (L.BANKS.find(x => x.id === u.bank) || {}).n : 'Lumo Bank';
    return `<div class="connecting"><div class="spinner"></div><h2>${u.mode === 'psd2' ? 'Verbinden met ' + esc(bn) : 'Gegevens verwerken'}…</h2><ul class="steps">${steps.map((s, i) => `<li class="${u.p > i ? 'done' : u.p === i ? 'now' : ''}">${u.p > i ? ic('check', 14) : '○'} ${s}</li>`).join('')}</ul></div>`;
  }
  A.coldPick = d => { U.cb.bank = d.id; U.cb.step = 1; L.refreshSheet(); };
  A.coldConsent = () => {
    const u = U.cb; u.step = 2; u.p = 0; L.refreshSheet();
    const tick = () => {
      if (!U.cb || U.cb.step !== 2) return; u.p++;
      if (u.p >= 4) {
        const bank = u.mode === 'psd2' ? L.BANKS.find(x => x.id === u.bank) : null; const cfg = S.cfg;
        L.loadHistory(u.mode === 'psd2' ? { source: 'psd2', bank, hist: cfg.oldBank.hist } : { source: 'own', label: cfg.ownHistory.label, hist: cfg.ownHistory.hist });
        U.cb = null; L.closeSheet(true); L.confetti(140); L.tap(); L.render(true); L.checkUnlock(true); return;
      }
      L.refreshSheet(); setTimeout(tick, 650);
    };
    setTimeout(tick, 650);
  };

  /* ---------- kennismaken: profiel → handmatige patronen ---------- */
  A.coldProfile = () => { U.prof = U.prof || { sal: '', salDay: 25, emp: '', rent: '', rentDay: 1, zk: '', zkDay: 1, tel: '', telDay: 15 }; if (L.sheets.length) L.closeSheet(true); L.openSheet(profHTML, { full: true }); };
  const ROWS = [['sal', '💼', 'Salaris (netto per maand)', 'salDay', 'Dag dat het binnenkomt'], ['rent', '🔑', 'Huur of kamer', 'rentDay', 'Dag dat het eraf gaat'], ['zk', '🩺', 'Zorgverzekering', 'zkDay', 'Dag dat het eraf gaat'], ['tel', '📶', 'Telefoon / internet', 'telDay', 'Dag dat het eraf gaat']];
  function profHTML() {
    const p = U.prof;
    return `<div class="sh2"><h2>Even kennismaken</h2><p class="mut">Vul in wat je weet. Lumo maakt er <b>vaste patronen</b> van die meteen 100% zeker zijn — zo kan het je saldo al voorspellen, zonder geschiedenis. Alles is optioneel.</p></div>
${ROWS.map(([k, e, lab, dk, dl]) => `<div class="card prow"><div class="pr1"><span class="te">${e}</span><b>${lab}</b></div><div class="pr2"><label>€<input class="txt" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0,00" value="${esc(p[k])}" data-in="prof" data-k="${k}"></label><label>dag <input class="txt sm" type="number" inputmode="numeric" min="1" max="31" value="${p[dk]}" data-in="prof" data-k="${dk}"></label></div>${k === 'sal' ? `<input class="txt" placeholder="Werkgever (optioneel)" value="${esc(p.emp)}" data-in="prof" data-k="emp">` : ''}</div>`).join('')}
<button class="btn block big" data-a="profSave">Lumo laten onthouden</button><p class="mut sm c">Je kunt dit later altijd aanpassen in je agenda.</p>`;
  }
  IN.prof = (v, el) => { U.prof[el.dataset.k] = v; };
  A.profSave = () => {
    const p = U.prof; const num = v => Math.abs(parseFloat(String(v).replace(',', '.'))) || 0; const day = v => Math.max(1, Math.min(31, parseInt(v, 10) || 1));
    S.patterns = S.patterns.filter(x => x.src !== 'profile'); let n = 0;
    const mk = (label, amount, d, cat, m) => { if (!amount) return; const x = api.Predictions({ action: 'create', m, label, amount, freq: 'monthly', next: nextOcc(d), cat, acc: 'pay' }); if (x) { x.src = 'profile'; n++; } };
    mk(p.emp.trim() || 'Mijn salaris', num(p.sal), day(p.salDay), 'salaris');
    mk('Huur', -num(p.rent), day(p.rentDay), 'huur'); mk('Zorgverzekering', -num(p.zk), day(p.zkDay), 'zorg'); mk('Telefoon / internet', -num(p.tel), day(p.telDay), 'internet');
    if (!n) { L.toast('Vul minstens één bedrag in'); return; }
    C().profileDone = true; L.closeSheet(); L.confetti(60); L.tap(); L.toast(`🧠 ${n} vaste last${n > 1 ? 'en' : ''} onthouden — Lumo voorspelt nu al`); L.render(true);
  };
  A.coldRemember = d => {
    const dd = S.dds.find(x => x.id === d.id); if (!dd) return; const x = api.Predictions({ action: 'create', m: dd.m, label: M[dd.m].n, amount: dd.a, freq: 'monthly', next: dd.date, cat: M[dd.m].cat, acc: dd.acc || 'pay' }); if (x) x.src = 'remember';
    L.dismissInsight('rem-' + dd.id); L.tap(); L.toast(`🔁 ${M[dd.m].n} onthouden als vaste last`); L.render(true);
  };

  /* ================================================================
     "Lumo leert je kennen"-kaart
     ================================================================ */
  L.coldCard = function () {
    const c = L.coldState(); if (!c || c.unlocked) return ''; const cfg = S.cfg; const st = C(); const prof = st.profileDone || c.manual >= 3;
    const steps = [
      { ok: prof, t: 'Salaris en vaste lasten invullen', s: prof ? `${c.manual} vaste last${c.manual === 1 ? '' : 'en'} onthouden` : '2 minuten — dan voorspelt Lumo al', a: 'coldProfile', b: prof ? 'Aanpassen' : 'Invullen' },
      cfg.oldBank ? { ok: !!st.loaded, t: 'Geschiedenis ophalen bij je oude bank', s: 'PSD2 · tot 24 maanden · binnen seconden patronen', a: 'coldBank', b: 'Ophalen' }
        : cfg.ownHistory ? { ok: !!st.loaded, t: 'Eerdere gegevens bij Lumo Bank gebruiken', s: 'Je jongerenrekening van vóór je 18e', a: 'coldOwn', b: 'Gebruiken' } : null,
      { ok: S.pots.length > 0, t: 'Eerste spaardoel', s: S.pots[0] ? S.pots[0].n : '', a: 'go" data-r="goals', b: 'Bekijk' }
    ].filter(Boolean);
    const dW = diffD(c.weekly, TODAY), dM = diffD(c.monthly, TODAY);
    const tl = [['Nu', 'Winkels, logo’s en locaties · aangekondigde incasso’s · jouw eigen vaste lasten', true], [dW > 0 ? `Over ${dW} dagen` : 'Nu', 'Wekelijkse patronen (na 3 weken aan transacties)', dW <= 0], [dM > 0 ? `Over ${dM} dagen` : 'Nu', 'Maandelijkse voorspellingen en abonnementen (na 3 maanden)', dM <= 0]];
    const skip = cfg.oldBank ? 'Of sla de wachttijd over: haal je geschiedenis op bij je oude bank.' : cfg.noPSD2 ? 'Geen andere bank? Geen probleem — Lumo leert vanzelf en wordt elke week slimmer.' : '';
    return `<section class="card cold"><div class="ch"><div class="cring">${L.ring(c.score, { size: 72, th: 8, id: 'cold' })}<b>${Math.round(c.score * 100)}%</b></div><div><h3>Lumo leert je kennen</h3><p>${c.days} dag${c.days === 1 ? '' : 'en'} aan transacties · ${c.manual + c.detected} vaste last${c.manual + c.detected === 1 ? '' : 'en'} bekend. Cijfers zijn nog <b>voorlopig</b>.</p></div></div>
<div class="csteps">${steps.map(x => `<div class="cs${x.ok ? ' ok' : ''}"><span class="cx">${x.ok ? ic('check', 14) : ''}</span><span class="cm2"><b>${x.t}</b><small>${esc(x.s)}</small></span>${x.ok && x.a !== 'coldProfile' ? '' : `<button class="btn sm${x.ok ? ' ghost' : ''}" data-a="${x.a}">${x.b}</button>`}</div>`).join('')}</div>
<div class="ctl"><h4>Wat komt wanneer</h4>${tl.map(([w, t, ok]) => `<div class="tr${ok ? ' ok' : ''}"><i></i><b>${w}</b><span>${t}</span></div>`).join('')}</div>${skip ? `<p class="mut sm cskip">${skip}</p>` : ''}</section>`;
  };

  /* ================================================================
     Nudges en vragen voor de nieuwe klanten
     ================================================================ */
  const coldInsights = (add, h) => {
    const c = L.coldState(); if (!c) return; const cfg = S.cfg; const st = C();
    if (c.unlocked) { if (st.readyAt) add({ id: 'cold-ready', kind: 'celebrate', icon: '🔓', title: 'Voorspellingen ontgrendeld', body: `Lumo kent je nu: ${c.certain} vaste lasten en ${c.sugg} suggestie${c.sugg === 1 ? '' : 's'} om te bevestigen. Je ‘vrij te besteden’ is niet langer voorlopig.`, cta: { label: 'Bekijk agenda', a: 'go', r: 'upcoming' }, svc: ['Predictions', 'UpcomingPayments'] }); return; }
    if (!(st.profileDone || c.manual >= 3)) add({ id: 'cold-profile', kind: 'opportunity', icon: '📝', title: 'Vertel Lumo je salaris en vaste lasten', body: 'Dan kan Lumo je saldo al voorspellen, ook zonder geschiedenis. Het duurt 2 minuten.', cta: { label: 'Invullen', a: 'coldProfile' }, svc: ['Predictions'] });
    if (cfg.oldBank && !st.loaded) add({ id: 'cold-bank', kind: 'opportunity', icon: '🏦', title: 'Haal je geschiedenis op bij je oude bank', body: 'Via PSD2 (alleen-lezen) kijkt Lumo tot 24 maanden terug. Binnen seconden herkent het je vaste lasten en abonnementen.', cta: { label: 'Geschiedenis ophalen', a: 'coldBank' }, svc: ['SearchTransactions', 'Predictions'] });
    if (cfg.ownHistory && !st.loaded) add({ id: 'cold-own', kind: 'opportunity', icon: '🗂️', title: 'Gebruik je eerdere gegevens bij Lumo Bank', body: 'Je had al een jongerenrekening bij ons. Met jouw toestemming gebruikt Lumo die om je sneller te leren kennen.', cta: { label: 'Bekijk', a: 'coldOwn' }, svc: ['Predictions'] });
    if (c.days <= 14) { const [f] = L.fmBounds(TODAY, 0); const cur = api.AmountsByCategory({ from: addD(TODAY, -Math.max(1, c.days)), to: TODAY }); if (cur.rows.length) add({ id: 'cold-week', kind: 'info', icon: '👀', title: 'Je eerste dagen met Lumo', body: `${h.E(cur.total)} uitgegeven in ${cur.rows.length} categorie${cur.rows.length === 1 ? '' : 'ën'}, het meest aan ${cur.rows[0].name.toLowerCase()} (${h.E(cur.rows[0].amount)}). Meer inzicht volgt zodra Lumo je patronen kent.`, cta: { label: 'Uitgaven', a: 'go', r: 'spend' }, svc: ['AmountsByCategory'] }); }
    S.dds.filter(d => d.status === 'announced' && d.flag !== 'unknown' && !S.patterns.some(p => p.m === d.m && p.status !== 'rejected')).slice(0, 2).forEach(d => add({ id: 'rem-' + d.id, kind: 'opportunity', icon: '🔁', title: M[d.m].n + ': elke maand?', body: `Dit is de eerste keer dat Lumo ${M[d.m].n} ziet (${h.E(-d.a)} op ${h.D(d.date)}). Is dit een vaste last? Dan houdt Lumo er elke maand rekening mee.`, cta: { label: 'Ja, onthoud als vaste last', a: 'coldRemember', id: d.id }, svc: ['Predictions', 'UpcomingPayments'] }));
  };
  L.personaInsights.emma = coldInsights; L.personaInsights.jesse = coldInsights;
  const coldQ = () => {
    const c = L.coldState(); const sts = L.safeToSpend(); const cfg = S.cfg; const E = eur0; const st = C();
    const up = api.UpcomingPayments({ to: addD(TODAY, 10) }).filter(i => i.amount < 0 && !i.suggestion && i.state !== 'refused' && i.cat !== 'interne');
    return [
      { q: 'Hoeveel kan ik uitgeven?', a: `${E(Math.max(0, sts.safe))} tot ${L.dshort(sts.nextPay)}, ongeveer ${E(Math.max(0, sts.perDay))} per dag.` + (sts.prelim ? ' Dit is nog voorlopig: Lumo kent je pas ' + c.days + ' dagen en houdt 15% extra marge.' : ''), svc: ['UpcomingBalances', 'UpcomingPayments'], cta: { label: 'Uitleg', a: 'explainSafe' } },
      { q: 'Waarom zie ik nog weinig voorspellingen?', a: c.unlocked ? `Je ziet ze nu wel: Lumo kent ${c.certain} vaste lasten en ${c.sugg} suggesties.` : `Een patroon heeft minstens 3 waarnemingen nodig. Wekelijkse patronen verschijnen over ${Math.max(0, diffD(c.weekly, TODAY))} dagen, maandelijkse over ${Math.max(0, diffD(c.monthly, TODAY))} dagen. Tot dan voorspelt Lumo met wat je invult en met aangekondigde incasso’s.`, svc: ['Predictions'] },
      { q: 'Wat gaat er de komende dagen af?', a: up.length ? `${E(-sum(up.map(i => i.amount)))} in ${up.length} betaling${up.length > 1 ? 'en' : ''}: ${up.slice(0, 3).map(i => i.name + ' ' + L.dshort(i.date)).join(', ')}.` : 'Niets de komende 10 dagen.', svc: ['UpcomingPayments'], cta: { label: 'Agenda', a: 'go', r: 'upcoming' } },
      { q: 'Hoe krijg ik sneller een beter beeld?', a: c.unlocked ? 'Dat is al gelukt — Lumo kent je nu.' : (!(st.profileDone || c.manual >= 3) ? 'Vul je salaris en vaste lasten in (2 minuten). ' : '') + (cfg.oldBank ? 'Haal daarna je geschiedenis op bij je oude bank: dan ontgrendelt Lumo alle voorspellingen in seconden.' : cfg.ownHistory ? 'Gebruik daarna je eerdere gegevens bij Lumo Bank (met jouw toestemming).' : ''), svc: ['Predictions'], cta: !(st.profileDone || c.manual >= 3) ? { label: 'Invullen', a: 'coldProfile' } : cfg.oldBank && !st.loaded ? { label: 'Ophalen', a: 'coldBank' } : cfg.ownHistory && !st.loaded ? { label: 'Gebruiken', a: 'coldOwn' } : null },
      { q: 'Kan ik dit weekend €150 uitgeven?', a: sts.safe >= 150 ? `Ja, dat past: je houdt dan ongeveer ${E(sts.safe - 150)} over tot ${L.dshort(sts.nextPay)}.` + (sts.prelim ? ' (voorlopig)' : '') : `Krap: je hebt ${E(Math.max(0, sts.safe))} vrij tot ${L.dshort(sts.nextPay)}.`, svc: ['UpcomingBalances'] }
    ];
  };
  L.personaQ.emma = coldQ; L.personaQ.jesse = coldQ;

  /* na koppelen van een andere bank via het gewone pad ook ontgrendelen */
  const _add = L.addAccount; L.addAccount = function (b) { const a = _add(b); setTimeout(() => L.checkUnlock(false), 300); return a; };
})();
