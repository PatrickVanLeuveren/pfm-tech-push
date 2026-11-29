/* Lumo — schermen deel 2: agenda (komende betalingen), potjes & doelen, ontdekken, abonnementen */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, logo, catIcon, ic } = L; const { addD, diffD, pD, TODAY, addM, fmtD, dim } = L.dt;
  const A = L.A, V = L.V, U = L.U, IN = L.IN; const api = L.api; const M = L.M, CATS = L.CATS, PAR = L.PARENTS; const sec = L.sec, link = L.link;
  const sum = a => a.reduce((x, y) => x + y, 0);
  const $ = (s, r) => (r || document).querySelector(s);

  /* ================================================================
     AGENDA — UpcomingPayments + UpcomingBalances + Predictions
     ================================================================ */
  V.upcoming = {
    render() {
      const u = U.up; const to = addD(TODAY, 75);
      const ub = api.UpcomingBalances({ days: 35, includeSuggestions: u.incl });
      const all = api.UpcomingPayments({ to }); L._lastUp = all;
      const sugg = []; const seen = new Set(); all.filter(i => i.suggestion).forEach(i => { if (!seen.has(i.pid)) { seen.add(i.pid); sugg.push(i); } });
      const attention = all.filter(i => !i.suggestion && (i.state === 'late' || i.state === 'missed' || (i.flag === 'unknown' && i.state !== 'refused')));
      const f = u.filter; let list = all.filter(i => !i.suggestion);
      if (f === 'directdebit' || f === 'prediction' || f === 'scheduled' || f === 'expected') list = list.filter(i => i.kind === f); if (f === 'in') list = list.filter(i => i.amount > 0);
      if (f === 'sugg') list = [];
      const minI = ub.points.indexOf(ub.min); const up30 = list.filter(i => i.date <= addD(TODAY, 30));
      const out30 = -sum(all.filter(i => !i.suggestion && i.amount < 0 && i.state !== 'refused' && i.date <= addD(TODAY, 30) && !(i.cat === 'interne')).map(i => i.amount)), in30 = sum(all.filter(i => !i.suggestion && i.amount > 0 && i.date <= addD(TODAY, 30) && i.state !== 'refused' && !(i.cat === 'interne')).map(i => i.amount));
      let body = '';
      if (u.mode === 'cal') body = calendar(all);
      else {
        const groups = {}; list.filter(i => !(attention.includes(i) && f === 'all')).forEach(i => { const k = i.state === 'late' || i.state === 'missed' ? 'Eerder verwacht' : i.date; (groups[k] = groups[k] || []).push(i); });
        const keys = Object.keys(groups).sort((a, b) => a === 'Eerder verwacht' ? -1 : b === 'Eerder verwacht' ? 1 : a.localeCompare(b));
        body = (f === 'all' && attention.length ? `<div class="attn"><h4>${ic('bell', 16)} Heeft je aandacht</h4><div class="card list">${attention.map(i => L.upRow(i)).join('')}</div></div>` : '') + (f === 'sugg' ? suggBlock(sugg, true) : '') +
          keys.map(k => `<div class="dayh"><span>${k === 'Eerder verwacht' ? k : L.dgroup(k)}</span><em>${k === 'Eerder verwacht' ? '' : eur0(sum(groups[k].filter(i => i.state !== 'refused' && i.cat !== 'interne').map(i => i.amount)))}</em></div><div class="card list">${groups[k].map(i => L.upRow(i, { noDate: true })).join('')}</div>`).join('') || (f !== 'sugg' ? '<p class="empty">Niets gevonden voor dit filter.</p>' : '');
      }
      const chips = [['all', 'Alles'], ['directdebit', 'Incasso\'s'], ['prediction', 'Voorspeld'], ['scheduled', 'Gepland'], ['expected', 'Verwacht'], ['in', 'Binnenkomend']].concat(sugg.length ? [['sugg', 'Suggesties ' + sugg.length]] : []);
      return `${L.topbar()}
<div class="titlebar"><h1>${S.cfg.group === 'senior' ? 'Wat komt eraan' : 'Agenda'}</h1><div class="seg2"><button class="${u.mode === 'list' ? 'on' : ''}" data-a="upMode" data-id="list">Lijst</button><button class="${u.mode === 'cal' ? 'on' : ''}" data-a="upMode" data-id="cal">Kalender</button></div></div>
<section class="card fcard"><div class="fh"><div><small>Verwacht saldo</small><b id="fb">${eur0(ub.end.balance)}</b><em id="fd">over 35 dagen</em></div><label class="sw"><input type="checkbox" ${u.incl ? 'checked' : ''} data-a="upIncl"><i></i><span>Incl. suggesties</span></label></div>
 <div id="fcu">${L.spark(ub.points, { minIdx: minI > 0 ? minI : null, nowIdx: 0, id: 'u', h: 120, zero: true })}</div>
 <div class="fstats"><div><small>Laagste punt</small><b class="${ub.min.balance < (S.cfg.buffer || 50) ? 'neg' : ''}">${eur0(ub.min.balance)}</b><em>${minI > 0 ? L.dshort(ub.min.date) : 'nu'}</em></div><div><small>Eruit (30 dgn)</small><b>${eur0(out30)}</b></div><div><small>Erin (30 dgn)</small><b class="pos">${eur0(in30)}</b></div></div></section>
${f === 'all' && u.mode === 'list' && sugg.length ? suggBlock(sugg) : ''}
${u.mode === 'list' ? `<div class="chips scroll flt">${chips.map(([k, n]) => `<button class="chip${f === k ? ' on' : ''}" data-a="upFilter" data-id="${k}">${n}</button>`).join('')}</div>` : ''}
${body}
<button class="fab" data-a="newPay" aria-label="Nieuw">${ic('plus', 26)}</button>`;
    },
    after(root) { const pts = api.UpcomingBalances({ days: 35, includeSuggestions: U.up.incl }).points; const fb = $('#fb'), fd = $('#fd'); const b0 = fb.textContent, d0 = fd.textContent; L.bindScrub($('#fcu', root), pts, p => { fb.textContent = p ? eur0(p.balance) : b0; fd.textContent = p ? L.dlong(p.date) + (p.delta ? ' · ' + eur(p.delta, { plus: true, dec: 0 }) : '') : d0; }); }
  };
  function suggBlock(sugg, plain) {
    return `<section class="card sugg"><div class="sh"><span class="ic2">🔮</span><div><h3>We zien ${sugg.length} nieuw${sugg.length > 1 ? 'e' : ''} patro${sugg.length > 1 ? 'nen' : 'on'}</h3><p>Klopt dit? Dan houden we er rekening mee in je saldo.</p></div></div>
${sugg.map(i => `<div class="sg">${i.m && M[i.m] ? logo(i.m, 38) : catIcon(i.cat, 38)}<div class="sm"><b>${esc(i.name)}</b><small>${i.approx ? 'ca. ' : ''}${eur(Math.abs(i.amount), { dec: 0 })} · volgende ${L.dshort(i.date)} · ${Math.round(i.conf * 100)}% zeker</small><span class="conf"><i style="width:${i.conf * 100}%"></i></span></div><button class="rb ok" data-a="predAccept" data-id="${i.pid}" aria-label="Klopt">${ic('check', 18)}</button><button class="rb no" data-a="predReject" data-id="${i.pid}" aria-label="Klopt niet">${ic('x', 18)}</button></div>`).join('')}</section>`;
  }
  function calendar(all) {
    const u = U.up; const first = addM(addD(TODAY, 0), u.calOff, 1).slice(0, 8) + '01'; const fd = pD(first); const startWd = (fd.getDay() + 6) % 7; const n = dim(fd.getFullYear(), fd.getMonth());
    const day = u.day || TODAY; const items = L._upcoming({ to: addD(first, 40 + 31) }).filter(i => !i.suggestion && i.state !== 'refused');
    const by = {}; items.forEach(i => { (by[i.date] = by[i.date] || []).push(i); });
    let cells = ''; for (let k = 0; k < startWd; k++) cells += '<i class="e"></i>';
    for (let d = 1; d <= n; d++) { const ds = first.slice(0, 8) + String(d).padStart(2, '0'); const it = by[ds] || []; const out = sum(it.filter(x => x.amount < 0 && x.cat !== 'interne').map(x => -x.amount)), inn = sum(it.filter(x => x.amount > 0 && x.cat !== 'interne').map(x => x.amount));
      cells += `<button class="cd${ds === TODAY ? ' today' : ''}${ds === day ? ' sel' : ''}${ds < TODAY ? ' past' : ''}" data-a="calDay" data-id="${ds}"><b>${d}</b><span>${out ? `<u class="o"></u>` : ''}${inn ? `<u class="i"></u>` : ''}${it.length > 2 ? `<u class="m"></u>` : ''}</span></button>`; }
    const sel = by[day] || [];
    return `<section class="card cal"><div class="calh"><button data-a="calNav" data-d="-1" ${u.calOff <= 0 ? 'disabled' : ''}>${ic('back', 18)}</button><b>${L.cap(L.MONL[fd.getMonth()])} ${fd.getFullYear()}</b><button data-a="calNav" data-d="1" ${u.calOff >= 2 ? 'disabled' : ''}>${ic('chev', 18)}</button></div><div class="wds">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map(w => `<i>${w}</i>`).join('')}</div><div class="cgrid">${cells}</div><div class="calleg"><span><u class="o"></u>uitgaand</span><span><u class="i"></u>inkomend</span></div></section>
<div class="dayh"><span>${L.dgroup(day)}</span><em>${eur0(sum(sel.filter(i => i.cat !== 'interne').map(i => i.amount)))}</em></div><div class="card list">${sel.length ? sel.map(i => L.upRow(i, { noDate: true })).join('') : '<p class="empty">Niets gepland op deze dag</p>'}</div>`;
  }

  /* ================================================================
     POTJES & DOELEN — LifeGoal
     ================================================================ */
  V.goals = {
    render() {
      const pots = api.LifeGoal({ action: 'list' }); const sa = S.data.accounts.find(a => a.type === 'savings'); const bal = L.balanceOf(sa); const cf = L.cashflow();
      const tot = sum(pots.map(g => g.current)); const behind = pots.filter(g => !g.status.onTrack).length;
      const presets = [['🚲', 'Nieuwe fiets', 2000, 6], ['✈️', 'Weekendje weg', 600, 3], ['💻', 'Nieuwe laptop', 1400, 4], ['🛋️', 'Nieuwe bank', 1800, 8]];
      return `${L.topbar()}
<div class="titlebar"><h1>Potjes & doelen</h1></div>
<section class="card savhero"><div class="hl"><span>${esc(sa.name)}</span><span class="pill cert">${sa.rate.toString().replace('.', ',')}% rente</span></div><div class="hamt sm"><span data-count="${bal}" data-fmt="eur" data-dec="0">${eur0(bal)}</span></div><div class="hsub">${pots.length} potjes · ${eur0(tot)} verdeeld${behind ? ` · <b class="warnt">${behind} loopt achter</b>` : ' · alles op koers 🎉'}</div></section>
<section class="card afford-cta"><div class="ac1"><span class="ic2">🤔</span><div><h3>Kan ik dit betalen?</h3><p>Zie meteen of een grote aankoop past — en plan hem.</p></div></div><div class="chips scroll">${presets.map(p => `<button class="chip" data-a="afford" data-i="${p[0]}" data-n="${p[1]}" data-amt="${p[2]}" data-m="${p[3]}">${p[0]} ${p[1]} <b>${eur0(p[2])}</b></button>`).join('')}</div><div class="foot mut sm">Jij houdt gemiddeld <b>${eur0(cf.headroom)}</b> per maand over na vaste lasten en sparen.</div></section>
${sec('Mijn potjes', `<button class="lnk" data-a="newPot">+ Nieuw potje</button>`)}
<div class="stack">${pots.map(g => L.potCard(g)).join('')}</div>`;
    }
  };
  A.afford = d => { const u = U.afford; if (d && d.amt) { u.amount = +d.amt; u.months = +d.m; u.label = d.n; u.icon = d.i; u.lev = {}; } L.openSheet(affordHTML, { full: true, cls: 'afford', after: affordAfter }); };
  function levers(u) {
    const cf = L.cashflow(); const [f, t] = L.fmBounds(TODAY, -1); const rows = api.AmountsByCategory({ from: f, to: t, level: 'category' }).rows.filter(r => ['restaurant', 'bezorgen', 'uitgaan', 'koffie', 'kleding', 'online', 'hobby'].includes(r.id)).slice(0, 2);
    const out = []; const need = u.amount / u.months;
    if (cf.headroom > 15) { const m2 = Math.ceil(u.amount / cf.headroom); if (m2 > u.months && m2 <= 30) out.push({ id: 'ext', t: `Verleng naar ${m2} maanden`, d: 'Dan past het binnen je ruimte', v: 0, months: m2 }); }
    if (rows.length) out.push({ id: 'cut', t: `−25% op ${rows.map(r => CATS[r.id].n.toLowerCase()).join(' & ')}`, d: `Je gaf vorige periode ${eur0(sum(rows.map(r => r.amount)))} uit`, v: sum(rows.map(r => r.amount)) * 0.25 });
    const p = S.pots.filter(g => g.inlay > 0 && L.goalStatus(g).onTrack).sort((a, b) => b.inlay - a.inlay)[0]; if (p) out.push({ id: 'pause', t: `Pauzeer potje ‘${p.n}’`, d: `Dat is ${eur0(p.inlay)}/mnd extra ruimte`, v: p.inlay, pot: p.id });
    const sts = L.safeToSpend(); if (sts.safe > 200) out.push({ id: 'free', t: 'Gebruik vrije ruimte', d: `Je hebt nu ${eur0(sts.safe)} vrij — eenmalig ${eur0(Math.min(sts.safe * 0.4, u.amount * 0.3))} inleggen`, v: 0, once: Math.min(sts.safe * 0.4, u.amount * 0.3) });
    return out;
  }
  function affordCalc(u) {
    const cf = L.cashflow(); const lv = levers(u); let months = u.months, extraMo = 0, once = 0;
    lv.forEach(l => { if (!u.lev[l.id]) return; if (l.months) months = l.months; extraMo += l.v; once += l.once || 0; });
    const chk = api.LifeGoal({ action: 'check', target: u.amount, initial: once, inlay: Math.max(0, (u.amount - once) / months), months });
    const avail = cf.headroom + extraMo; const need = (u.amount - once) / months; const ok = need <= avail + 0.5; const near = !ok && need <= avail * 1.2 + 5;
    return { lv, months, extraMo, once, need, avail, ok, near, chk, cf, date: addM(TODAY, months, 1), pctUse: Math.min(1.4, need / Math.max(1, avail)) };
  }
  function affordHTML() {
    const u = U.afford; const c = affordCalc(u);
    const verdict = c.ok ? ['yes', '✅', 'Ja, dat lukt!', `Je houdt ${eur0(c.avail)}/mnd over en hebt ${eur0(c.need)}/mnd nodig. Klaar op ${L.dshort(c.date)}.`] : c.near ? ['near', '🟡', 'Bijna — met een kleine aanpassing', `Je hebt ${eur0(c.need)}/mnd nodig, je ruimte is ${eur0(c.avail)}. Kies hieronder een slimme hefboom.`] : ['no', '🔴', 'Nu nog niet — maar er is een weg', `Je hebt ${eur0(c.need)}/mnd nodig, maar houdt ${eur0(c.avail)} over. Kies hieronder wat je wilt aanpassen.`];
    return `<div class="sh2"><h2>${u.icon} ${esc(u.label)}</h2><p class="mut">Kan ik dit betalen? Lumo rekent het met je echte cashflow door.</p></div>
<div class="form2"><label>Bedrag <b id="a-amt">${eur0(u.amount)}</b></label><input type="range" min="100" max="10000" step="50" value="${u.amount}" data-in="affAmt"><label>Binnen <b id="a-mo">${u.months} maanden</b></label><input type="range" min="1" max="36" value="${u.months}" data-in="affMo"></div>
<div id="aff-res">${affordRes(c, verdict)}</div>`;
  }
  function affordRes(c, verdict) {
    const u = U.afford;
    return `<div class="verdict ${verdict[0]}"><span class="vi">${verdict[1]}</span><div><b>${verdict[2]}</b><p>${verdict[3]}</p></div></div>
<div class="meter"><div class="mrow"><span>Nodig per maand</span><b>${eur0(c.need)}</b></div><div class="mbar"><i class="${c.ok ? '' : 'over'}" style="width:${Math.min(100, c.pctUse * 100 / 1.4)}%"></i><u style="left:${100 / 1.4}%"></u></div><div class="mrow sm"><span>Jouw ruimte</span><b>${eur0(c.avail)}</b></div></div>
${c.lv.length ? `<h4 class="mt">Maak ruimte</h4><div class="levers">${c.lv.map(l => `<button class="lev${u.lev[l.id] ? ' on' : ''}" data-a="affLev" data-id="${l.id}"><span class="lc">${u.lev[l.id] ? ic('check', 16) : ''}</span><span><b>${l.t}</b><small>${l.d}</small></span>${l.v ? `<em>+${eur0(l.v)}/mnd</em>` : l.once ? `<em>${eur0(l.once)} eenmalig</em>` : ''}</button>`).join('')}</div>` : ''}
<div class="tl"><div class="tld"><b>Nu</b><small>${eur0(c.once)}</small></div><div class="tlb"><i style="width:${c.ok ? 100 : 100 * c.avail / Math.max(1, c.need)}%"></i></div><div class="tld r"><b>${L.dshort(c.date)}</b><small>${eur0(u.amount)}</small></div></div>
<button class="btn block big" data-a="affGo">${c.ok ? `Maak potje & plan ${eur0(c.need)}/mnd` : `Maak potje met ${eur0(Math.max(10, Math.floor(c.avail)))}/mnd`}</button><p class="mut sm c">Lumo zet automatisch een maandelijkse overboeking klaar — te wijzigen in je agenda.</p>`;
  }
  function affordAfter() { }
  IN.affAmt = v => { U.afford.amount = +v; U.afford.lev = {}; $('#a-amt').textContent = eur0(+v); affRefresh(); };
  IN.affMo = v => { U.afford.months = +v; U.afford.lev = {}; $('#a-mo').textContent = v + ' maanden'; affRefresh(); };
  function affRefresh() { const c = affordCalc(U.afford); const v = c.ok ? ['yes', '✅', 'Ja, dat lukt!', `Je houdt ${eur0(c.avail)}/mnd over en hebt ${eur0(c.need)}/mnd nodig. Klaar op ${L.dshort(c.date)}.`] : c.near ? ['near', '🟡', 'Bijna — met een kleine aanpassing', `Je hebt ${eur0(c.need)}/mnd nodig, je ruimte is ${eur0(c.avail)}. Kies hieronder een slimme hefboom.`] : ['no', '🔴', 'Nu nog niet — maar er is een weg', `Je hebt ${eur0(c.need)}/mnd nodig, maar houdt ${eur0(c.avail)} over. Kies hieronder wat je wilt aanpassen.`]; $('#aff-res').innerHTML = affordRes(c, v); }
  A.affLev = d => { const u = U.afford; u.lev[d.id] = !u.lev[d.id]; if (d.id === 'ext') { /* verleng: update maanden */ } affRefresh(); };
  A.affGo = () => {
    const u = U.afford; const c = affordCalc(u); const inlay = c.ok ? Math.ceil(c.need) : Math.max(10, Math.floor(c.avail)); const months = c.ok ? c.months : Math.ceil((u.amount - c.once) / inlay);
    const g = api.LifeGoal({ action: 'create', n: u.label, i: u.icon, target: u.amount, date: addM(TODAY, months, 1), initial: Math.round(c.once), inlay, c: S.cfg.ac });
    c.lv.forEach(l => { if (u.lev[l.id] && l.pot) api.LifeGoal({ action: 'update', id: l.pot, patch: { inlay: 0 } }); });
    L.closeSheet(); L.confetti(160); L.tap(); L.toast(`${u.icon} Potje ‘${u.label}’ staat klaar — ${eur0(inlay)}/mnd`); L.go('goals');
  };
  A.newPot = () => { U.newpot = { n: '', i: '🎯', target: 1500, months: 10, initial: 0, inlay: 100 }; L.openSheet(newPotHTML, { full: true }); };
  function newPotHTML() {
    const u = U.newpot; const em = ['🎯', '🌴', '🚲', '🏠', '🎓', '🎁', '🐶', '🎸', '💍', '🚗', '🛟', '📷'];
    return `<div class="sh2"><h2>Nieuw potje</h2><p class="mut">Een potje hoort bij je spaarrekening, met een doel en een datum.</p></div><div class="form2">
<label>Naam</label><input class="txt" id="np-n" placeholder="Bijv. Eerste huis" value="${esc(u.n)}" data-in="npName"><label>Icoon</label><div class="emoji">${em.map(e => `<button class="${u.i === e ? 'on' : ''}" data-a="npIcon" data-id="${e}">${e}</button>`).join('')}</div>
<label>Doelbedrag <b id="np-t">${eur0(u.target)}</b></label><input type="range" min="100" max="25000" step="100" value="${u.target}" data-in="npTarget"><label>Doeldatum <b id="np-m">over ${u.months} maanden (${L.dshort(addM(TODAY, u.months, 1))} ${pD(addM(TODAY, u.months, 1)).getFullYear()})</b></label><input type="range" min="1" max="60" value="${u.months}" data-in="npMonths"><label>Startbedrag <b id="np-i">${eur0(u.initial)}</b></label><input type="range" min="0" max="5000" step="50" value="${u.initial}" data-in="npInit"><label>Periodieke inleg <b id="np-l">${eur0(u.inlay)}/mnd</b></label><input type="range" min="0" max="1500" step="10" value="${u.inlay}" data-in="npInlay"></div><div id="np-res">${npRes()}</div><button class="btn block big" data-a="npCreate">Potje aanmaken</button>`;
  }
  function npRes() {
    const u = U.newpot; const c = api.LifeGoal({ action: 'check', target: u.target, initial: u.initial, inlay: u.inlay, date: addM(TODAY, u.months, 1) });
    return `<div class="verdict ${c.feasible ? 'yes' : 'no'} sm"><span class="vi">${c.feasible ? '✅' : '⚠️'}</span><div><b>${c.feasible ? 'Haalbaar met deze inleg' : 'Met deze inleg haal je ' + eur0(c.projected)}</b><p>Nodig: ${eur0(c.required)}/mnd. ${c.feasible ? '' : `Eerder klaar? Leg ${eur0(c.required)}/mnd in${c.earliest ? ` of wacht tot ${L.dshort(c.earliest)} ${pD(c.earliest).getFullYear()}` : ''}.`} ${c.affordable ? '<span class="pos">Past binnen je maandruimte.</span>' : `<span class="warnt">Je ruimte is ${eur0(c.headroom)}/mnd.</span>`}</p></div></div>`;
  }
  const npU = () => { $('#np-res').innerHTML = npRes(); };
  IN.npName = v => { U.newpot.n = v; }; IN.npTarget = v => { U.newpot.target = +v; $('#np-t').textContent = eur0(+v); npU(); };
  IN.npMonths = v => { U.newpot.months = +v; const d = addM(TODAY, +v, 1); $('#np-m').textContent = `over ${v} maanden (${L.dshort(d)} ${pD(d).getFullYear()})`; npU(); };
  IN.npInit = v => { U.newpot.initial = +v; $('#np-i').textContent = eur0(+v); npU(); }; IN.npInlay = v => { U.newpot.inlay = +v; $('#np-l').textContent = eur0(+v) + '/mnd'; npU(); };
  A.npIcon = d => { U.newpot.i = d.id; $$('.emoji button').forEach(b => b.classList.toggle('on', b.dataset.id === d.id)); };
  A.npCreate = () => { const u = U.newpot; if (!u.n.trim()) { L.toast('Geef je potje eerst een naam'); const i = $('#np-n'); i && i.focus(); return; } api.LifeGoal({ action: 'create', n: u.n.trim(), i: u.i, target: u.target, date: addM(TODAY, u.months, 1), initial: u.initial, inlay: u.inlay, c: S.cfg.ac }); L.closeSheet(); L.confetti(120); L.toast(`${u.i} ‘${u.n}’ aangemaakt`); L.render(); };
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  A.openPot = d => { U.potId = d.id; L.openSheet(potHTML, { full: false }); };
  function potHTML() {
    const g = S.pots.find(x => x.id === U.potId); if (!g) return '<p>Niet gevonden</p>'; const st = L.goalStatus(g); const sim = U.potInlay != null ? U.potInlay : g.inlay; const ck = api.LifeGoal({ action: 'check', target: g.target, initial: g.current, inlay: sim, date: g.date });
    return `<div class="potd"><div class="pbig">${L.ring(st.pct, { size: 150, th: 14, c1: g.c, c2: g.c, id: 'pb' })}<em>${g.i}</em></div><h2>${esc(g.n)}</h2><p class="mut">${eur0(g.current)} van ${eur0(g.target)} · doel ${L.dshort(g.date)} ${pD(g.date).getFullYear()}</p>
<div id="pot-res">${potVerdict(g, sim)}</div>
<div class="form2"><label>Maandelijkse inleg <b id="pi-v">${eur0(sim)}</b></label><input type="range" min="0" max="${Math.max(800, Math.ceil(ck.required * 1.5 / 50) * 50)}" step="5" value="${sim}" data-in="potInlay"></div>
<div class="btnrow"><button class="btn" data-a="potSave">Inleg opslaan</button><button class="btn ghost" data-a="potDeposit" data-id="${g.id}">+ €100 storten</button></div><button class="btn ghost danger block" data-a="potDelete" data-id="${g.id}">${ic('trash', 16)} Potje verwijderen</button></div>`;
  }
  function potVerdict(g, sim) { const ck = api.LifeGoal({ action: 'check', target: g.target, initial: g.current, inlay: sim, date: g.date }); return `<div class="verdict ${ck.feasible ? 'yes' : 'no'} sm"><span class="vi">${ck.feasible ? '✅' : '⚠️'}</span><div><b>${ck.feasible ? 'Op koers' : 'Loopt achter'}</b><p>Met ${eur0(sim)}/mnd verwacht je ${eur0(ck.projected)} op de doeldatum${ck.feasible ? '' : ` — ${eur0(ck.gap)} tekort. Nodig: ${eur0(ck.required)}/mnd.`}</p></div></div>`; }
  IN.potInlay = v => { U.potInlay = +v; const g = S.pots.find(x => x.id === U.potId); $('#pi-v').textContent = eur0(+v); $('#pot-res').innerHTML = potVerdict(g, +v); };
  A.potSave = () => { const g = S.pots.find(x => x.id === U.potId); if (U.potInlay != null) api.LifeGoal({ action: 'update', id: g.id, patch: { inlay: U.potInlay } }); U.potInlay = null; L.closeSheet(); L.toast('Inleg bijgewerkt — agenda is aangepast'); L.render(); };
  A.potDeposit = d => { const g = S.pots.find(x => x.id === d.id); const pay = S.data.accounts.find(a => a.type === 'payment').id; S.data.tx.unshift({ id: 'dep' + Date.now(), d: TODAY, a: -100, m: 'pot_' + g.id, acc: pay, cat: 'sparen', transfer: true, pot: g.id, geo: null, tags: [] }, { id: 'dem' + Date.now(), d: TODAY, a: 100, m: 'pot_' + g.id, acc: 'save', cat: 'sparen', transfer: true, pot: g.id, geo: null, tags: [] }); g.current += 100; L.tap(); L.toast('€ 100 gestort in ' + g.n); L.confetti(40); L.refreshSheet(); L.render(true); };
  A.potDelete = d => { api.LifeGoal({ action: 'remove', id: d.id }); L.closeSheet(); L.toast('Potje verwijderd'); L.render(); };

  /* ================================================================
     ONTDEKKEN (jong): wrapped, challenges, abonnementen, splits
     ================================================================ */
  L.personality = function () {
    const [f] = L.fmBounds(TODAY, 0); const cur = api.AmountsByCategory({ from: f, to: TODAY }); const [pf] = L.fmBounds(TODAY, -1); const prev = api.AmountsByCategory({ from: pf, to: addD(pf, Math.max(1, diffD(TODAY, f))) });
    const share = id => (cur.rows.find(r => r.id === id) || { share: 0 }).share; const d = prev.total ? cur.total / prev.total - 1 : 0;
    if (share('eten') > 0.3) return { n: 'De Foodie', e: '🍜', d: 'Je geld gaat voor een groot deel naar lekker eten — geen spijt, wel inzicht.', traits: ['Vaste klant bij de AH', 'Bezorger kent je adres', 'Brunch-expert'] };
    if (share('vrijetijd') > 0.17) return { n: 'De Nachtraaf', e: '🦉', d: 'Uitgaan en leuke dingen hebben bij jou voorrang. Leef het leven!', traits: ['Weekend-warrior', 'Altijd in voor een borrel', 'Collectioneur van ervaringen'] };
    if (d < -0.1) return { n: 'De Slimme Sparrier', e: '🧠', d: 'Je geeft duidelijk minder uit dan vorige periode. Dat valt op.', traits: ['Houdt het hoofd koel', 'Dagbudget-held', 'Plant vooruit'] };
    if (share('winkelen') > 0.15) return { n: 'De Shopper', e: '🛍️', d: 'Een mooi pakketje op de mat is jouw guilty pleasure.', traits: ['Bol-bezorger kent je', 'Retourneren is een sport', 'Sale-radar aan'] };
    return { n: 'De Evenwichtskunstenaar', e: '⚖️', d: 'Een mooie balans tussen vast, vrij en sparen. Nette cijfers!', traits: ['Stabiel patroon', 'Weinig verrassingen', 'Spaart op de automatische piloot'] };
  };
  function challenges() {
    const wk = L.periodRange('week', 0); const spent = (cat) => -sum(api.SearchTransactions({ category: cat, from: wk[0], to: TODAY, dir: 'out' }).items.map(t => t.a));
    const cof = spent('koffie'), bez = api.SearchTransactions({ category: 'bezorgen', from: wk[0], to: TODAY }).total, st = L.streak();
    return [
      { id: 'c1', e: '☕', n: 'Koffie-challenge', d: 'Max €10 aan koffie & snacks deze week', p: Math.min(1, cof / 10), txt: eur0(cof) + ' / €10', ok: cof <= 10 },
      { id: 'c2', e: '🛵', n: 'Bezorgvrije week', d: 'Geen enkele bezorgmaaltijd tot zondag', p: bez ? 1 : 0.4, txt: bez ? bez + '× besteld' : 'Nog schoon ✔', ok: !bez },
      { id: 'c3', e: '🔥', n: 'Dagbudget-streak', d: '7 dagen onder je dagbudget', p: Math.min(1, st.days / 7), txt: st.days + ' / 7 dagen', ok: st.days >= 3 },
      { id: 'c4', e: '🧘', n: 'No-spend weekend', d: 'Een heel weekend niets uitgeven', p: 0, txt: 'Start zaterdag', ok: true }
    ];
  }
  V.discover = {
    render() {
      const p = L.personality(); const ch = challenges(); const subs = L.subscriptions(); const sy = sum(subs.map(s => s.yearly));
      const spends = api.SearchTransactions({ from: addD(TODAY, -30), dir: 'out' }).items.filter(L.isSpend); const round = sum(spends.map(t => Math.ceil(-t.a) - (-t.a)));
      const [f] = L.fmBounds(TODAY, 0); const MN = L.MONL[pD(TODAY).getMonth()];
      return `${L.topbar()}
<div class="titlebar"><h1>Ontdek</h1></div>
<button class="wrapcard" data-a="wrapped"><div class="wc1"><small>Nieuw</small><h2>Lumo Wrapped<br>${L.cap(MN)}</h2><span class="btn sm light">Bekijk je verhaal ${ic('play', 14)}</span></div><div class="wc2"><i>🎧</i><i>🛒</i><i>☕</i><i>🚆</i></div></button>
<section class="card pers"><div class="pe">${p.e}</div><div><small>Jouw geld-persoonlijkheid</small><h3>${p.n}</h3><p>${p.d}</p><div class="chips">${p.traits.map(t => `<span class="chip">${t}</span>`).join('')}</div></div></section>
${sec('Challenges', `<small class="mut">${ch.filter(c => c.ok && c.p >= 1).length} gehaald</small>`)}
<div class="stack">${ch.map(c => `<button class="card chal" data-a="joinChal" data-id="${c.id}"><span class="ce">${c.e}</span><span class="cm"><b>${c.n}</b><small>${c.d}</small><span class="bar"><i class="${c.ok ? '' : 'over'}" style="width:${Math.max(4, c.p * 100)}%"></i></span></span><em class="${U.joined && U.joined[c.id] ? 'pos' : ''}">${U.joined && U.joined[c.id] ? 'Je doet mee ✓' : c.txt}</em></button>`).join('')}</div>
${sec('Abonnementen')}
<button class="card subsc" data-a="go" data-r="subs"><div class="sc1"><b data-count="${sy}" data-fmt="eur" data-dec="0">${eur0(sy)}</b><small>per jaar aan ${subs.length} abonnementen</small></div><div class="slogos">${subs.slice(0, 7).map(s => logo(s.m, 34)).join('')}</div>${subs.some(s => s.up) ? '<span class="pill warn">Prijsverhoging gespot</span>' : ''}</button>
${sec('Slim sparen')}
<section class="card toggles"><label class="trow"><span class="te">🐷</span><span class="tm"><b>Afronden naar potje</b><small>Afgelopen 30 dagen had je ${eur(round)} bij elkaar geveegd</small></span><span class="sw"><input type="checkbox" ${U.round ? 'checked' : ''} data-a="toggleRound"><i></i></span></label>
<label class="trow"><span class="te">🔥</span><span class="tm"><b>Roast-modus</b><small>Eerlijke (en grappige) opmerkingen over je uitgaven</small></span><span class="sw"><input type="checkbox" ${S.roast ? 'checked' : ''} data-a="toggleRoast"><i></i></span></label>
<button class="trow" data-a="split"><span class="te">🧾</span><span class="tm"><b>Kosten splitsen</b><small>Stuur een betaalverzoek en volg wie al betaald heeft</small></span>${ic('chev', 18)}</button></section>`;
    }
  };
  A.joinChal = d => { U.joined = U.joined || {}; U.joined[d.id] = !U.joined[d.id]; L.tap(); if (U.joined[d.id]) { L.confetti(60); L.toast('Challenge gestart — we houden je op de hoogte 💪'); } L.render(true); };
  A.toggleRound = () => { U.round = !U.round; L.toast(U.round ? 'Afronden staat aan — €' + '0,' + '4x per betaling naar je potje' : 'Afronden uit'); };
  A.toggleRoast = () => { S.roast = !S.roast; L.toast(S.roast ? 'Roast-modus aan 🔥 — niet huilen' : 'Roast-modus uit'); };

  /* ================================================================
     ABONNEMENTEN
     ================================================================ */
  V.subs = {
    render() {
      const subs = L.subscriptions().filter(s => s.status !== 'rejected'); const mo = sum(subs.map(s => s.monthly)); const up = subs.filter(s => s.up);
      const ended = L.S.patterns.filter(p => p.sub && p.status === 'rejected');
      return `${L.subhead('Abonnementen')}
<section class="card subhero"><small>Je betaalt per maand</small><b data-count="${mo}" data-fmt="eur" data-dec="2">${eur(mo)}</b><span>${eur0(mo * 12)} per jaar · ${subs.length} abonnementen</span><div class="seg">${subs.map(s => `<i style="flex:${s.monthly};background:${M[s.m].c}"></i>`).join('')}</div></section>
${up.length ? `<div class="stack">${up.map(s => `<div class="nudge k-warn"><div class="ni">📈</div><div class="nb"><b>${esc(s.name)} werd ${eur(s.up.to - s.up.from)} duurder</b><p>${eur(s.up.from)} → ${eur(s.up.to)} per maand sinds ${L.dshort(s.up.date)}. Dat is ${eur0(s.up.perYear)} extra per jaar.</p></div></div>`).join('')}</div>` : ''}
<div class="card list">${subs.map(s => `<button class="row" data-a="openSub" data-id="${s.id}">${logo(s.m, 44)}<span class="rm"><b>${esc(s.name)}</b><small>volgende ${L.dshort(s.next)} · sinds ${pD(s.since).getFullYear()}</small>${s.up ? '<span class="pill warn">▲ duurder</span>' : s.late ? '<span class="pill warn">Nog niet binnen</span>' : ''}</span><span class="ra">${eur(s.monthly)}<small class="dl">${eur0(s.yearly)}/jr</small></span></button>`).join('')}</div>
${ended.length ? `${sec('Opgezegd')}<div class="card list">${ended.map(p => `<button class="row dim" data-a="subRestore" data-id="${p.id}">${logo(p.m, 40)}<span class="rm"><b>${esc(M[p.m].n)}</b><small>We letten op of dit toch nog wordt afgeschreven</small></span><span class="ra mut">Herstel</span></button>`).join('')}</div>` : ''}
<p class="mut sm c">Abonnementen worden herkend uit je transacties én voorspellingen (service: Predictions + SearchTransactions).</p>`;
    }
  };
  A.openSub = d => { const s = L.subscriptions().find(x => x.id === d.id); if (!s) return; L.openSheet(() => `<div class="potd">${logo(s.m, 72)}<h2>${esc(s.name)}</h2><p class="mut">${eur(s.monthly)} per maand · ${eur0(s.yearly)} per jaar</p>${s.up ? `<div class="verdict no sm"><span class="vi">📈</span><div><b>Prijsverhoging</b><p>Van ${eur(s.up.from)} naar ${eur(s.up.to)}. ${eur0(s.up.perYear)} extra per jaar.</p></div></div>` : ''}<div class="kv"><span>Volgende betaling</span><b>${L.dlong(s.next)}</b></div><div class="kv"><span>Klant sinds</span><b>${L.dshort(s.since)} ${pD(s.since).getFullYear()}</b></div><div class="kv"><span>Betaald tot nu toe</span><b>${eur0(sum(api.SearchTransactions({ merchant: s.m }).items.map(t => -t.a)))}</b></div><div class="btnrow"><button class="btn danger" data-a="subCancel" data-id="${s.id}">Opzeggen</button><button class="btn ghost" data-a="openMerchant" data-id="${s.m}">Betalingen</button></div><p class="mut sm c">Wij zeggen niet voor je op, maar markeren hem als opgezegd en waarschuwen als er toch nog wordt afgeschreven.</p></div>`); };
  A.subCancel = d => { api.Predictions({ action: 'reject', id: d.id }); L.closeSheet(); L.toast('Gemarkeerd als opgezegd 👋', { undo: () => { api.Predictions({ action: 'restore', id: d.id }); L.render(); } }); L.render(); };
  A.subRestore = d => { api.Predictions({ action: 'restore', id: d.id }); L.render(); };
})();
