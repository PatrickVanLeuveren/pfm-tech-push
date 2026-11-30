/* Lumo — schermen deel 1: gedeelde componenten, home, uitgaven */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, logo, catIcon, parIcon } = L; const { addD, diffD, pD, TODAY, addM } = L.dt;
  const A = (L.A = {}), V = (L.V = {}), IN = (L.IN = {});
  const api = L.api; const M = L.M, CATS = L.CATS, PAR = L.PARENTS;
  const sum = a => a.reduce((x, y) => x + y, 0);
  const U = (L.U = { spend: { gran: 'fmonth', off: 0, tab: 'cat', sel: null, city: null }, up: { mode: 'list', filter: 'all', incl: false, calOff: 0, day: null }, afford: { amount: 2000, months: 6, label: 'Nieuwe fiets', icon: '🚲', lev: {} }, cut: { cat: null, pct: 25 }, mtg: { extra: 200 }, newpot: { n: '', i: '🎯', target: 1500, months: 10, initial: 0, inlay: 100 } });

  /* ---------- iconen ---------- */
  const IC = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', pie: '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', chev: '<path d="M9 6l6 6-6 6"/>', back: '<path d="M15 6l-6 6 6 6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4"/>', share: '<path d="M12 15V3M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>', more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    code: '<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', volume: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8a5 5 0 0 1 0 8"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    repeat: '<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>', flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-9z"/>', tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1"/>',
    pin: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', split: '<path d="M6 3v6a6 6 0 0 0 6 6 6 6 0 0 1 6 6M18 3v6"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    bank: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>', trend: '<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    play: '<path d="M7 4l13 8-13 8z"/>', briefcase: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>', map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>', car: '<path d="M5 16l1.5-5a2 2 0 0 1 2-1.5h7a2 2 0 0 1 2 1.5L19 16M4 16h16v3H4zM7 19v2M17 19v2"/>', heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>'
  };
  L.ic = (n, sz) => `<svg class="ic" viewBox="0 0 24 24" width="${sz || 22}" height="${sz || 22}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[n] || ''}</svg>`;
  const ic = L.ic;

  /* ---------- gedeelde bouwstenen ---------- */
  const hello = () => { const h = new Date().getHours(); return h < 6 ? 'Nog wakker' : h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond'; };
  L.hello = hello;
  const accCtx = () => { const all = S.data.accounts.filter(a => a.type !== 'mortgage'); const sel = all.filter(a => S.selected.has(a.id)); return { all, sel }; };
  L.topbar = function (opts) {
    opts = opts || {}; const { all, sel } = accCtx(); const label = sel.length === all.length ? 'Alle rekeningen' : sel.length === 1 ? sel[0].name : sel.length + ' van ' + all.length + ' rekeningen';
    const dots = sel.slice(0, 4).map(a => `<i style="background:${a.color || (a.type === 'savings' ? 'var(--ac2)' : 'var(--ac)')}"></i>`).join('');
    return `<header class="top"><button class="who" data-a="avatar" aria-label="Profiel">${L.avatar(S.cfg, 38)}</button><button class="accsel" data-a="accounts"><span class="adots">${dots}</span><b>${esc(label)}</b>${ic('chev', 14)}</button><button class="ib bell" data-a="inbox" aria-label="Berichten">${ic('bell', 20)}<i class="bellb" style="display:${(S.notifs || []).some(n => !n.read) ? '' : 'none'}">${(S.notifs || []).filter(n => !n.read).length}</i></button><button class="ib" data-a="search" aria-label="Zoeken">${ic('search', 21)}</button></header>`;
  };
  L.subhead = (title, o) => { o = o || {}; return `<header class="top sub"><button class="ib" data-a="back" aria-label="Terug">${ic('back', 22)}</button><h2>${esc(title)}</h2>${o.right || '<span class="ib"></span>'}</header>`; };
  const sec = (title, right, id) => `<div class="sechead"><h3>${title}</h3>${right || ''}</div>`;
  L.sec = sec;
  const link = (label, a, extra) => `<button class="lnk" data-a="${a}" ${extra || ''}>${label}${ic('chev', 14)}</button>`;
  L.link = link;

  L.txRow = t => {
    const m = M[t.m] || { n: t.m }; const where = t.geo ? t.geo.c : (m.online ? 'Online' : '');
    const sub = [(CATS[t.cat] || {}).n, where].filter(Boolean).join(' · ');
    const tags = t.tags.length ? `<span class="tgs">${t.tags.slice(0, 2).map(x => `<i>${esc(x)}</i>`).join('')}</span>` : '';
    return `<button class="row" data-a="openTx" data-id="${t.id}">${logo(t.m, 42)}<span class="rm"><b>${esc(t.note && m.person ? m.n : m.n)}</b><small>${esc(sub)}</small>${tags}</span><span class="ra ${t.a > 0 ? 'pos' : ''}">${eur(t.a, { plus: true })}</span></button>`;
  };
  L.txGroups = list => {
    let cur = '', out = '';
    list.forEach(t => { if (t.d !== cur) { cur = t.d; const day = sum(list.filter(x => x.d === cur && L.isSpend(x)).map(x => -x.a)); out += `<div class="dayh"><span>${L.dgroup(cur)}</span>${day ? `<em>${eur0(day)}</em>` : ''}</div>`; } out += L.txRow(t); });
    return out;
  };
  const statusPill = it => {
    if (it.state === 'late') return `<span class="pill warn">Nog niet binnen</span>`;
    if (it.inv && (it.state === 'missed' || it.state === 'late')) return `<span class="pill bad">Klant betaalt te laat</span>`;
    if (it.state === 'missed') return `<span class="pill bad">Gemist?</span>`;
    if (it.state === 'refused') return `<span class="pill bad">Geweigerd</span>`;
    if (it.kind === 'directdebit') return it.flag === 'unknown' ? `<span class="pill bad">Onbekend</span>` : `<span class="pill ac">Incasso</span>`;
    if (it.kind === 'scheduled' && it.adaptive) return `<span class="pill ac">Slimme inleg · rekent mee</span>`;
    if (it.kind === 'scheduled') return `<span class="pill">${it.freq === 'once' ? 'Gepland' : it.freq === 'weekly' ? 'Wekelijks' : 'Maandelijks'}</span>`;
    if (it.kind === 'expected') return `<span class="pill dash">Verwacht</span>`;
    if (it.suggestion) return `<span class="pill sug">Suggestie</span>`;
    return `<span class="pill cert">Zeker</span>`;
  };
  L.upRow = (it, o) => {
    o = o || {}; const when = it.state === 'late' ? `Verwacht ${L.dshort(it.date)} · kan nog t/m ${L.dshort(addD(it.date, it.late))}` : it.state === 'missed' ? `Verwacht ${L.dshort(it.date)} · niet gezien` : o.noDate ? '' : L.dgroup(it.date);
    const sub = [when, it.note && it.kind !== 'prediction' ? it.note : it.ref].filter(Boolean).join(' · ');
    const lg = it.m && M[it.m] ? logo(it.m, 42) : catIcon(it.cat, 42);
    const conf = it.kind === 'prediction' && it.conf != null ? `<span class="conf" title="Zekerheid ${Math.round(it.conf * 100)}%"><i style="width:${it.conf * 100}%"></i></span>` : '';
    return `<button class="row up ${it.state}" data-a="openUp" data-id="${it.id}">${lg}<span class="rm"><b>${esc(it.name)}</b><small>${esc(sub)}</small>${statusPill(it)}${conf}</span><span class="ra ${it.amount > 0 ? 'pos' : ''}">${eur(it.amount, { plus: true, dec: Math.abs(it.amount) >= 1000 ? 0 : 2 })}</span></button>`;
  };
  L.nudge = (n, o) => {
    o = o || {}; const b = (c, cls) => c ? `<button class="${cls}" data-a="${c.a}" ${c.id ? `data-id="${c.id}"` : ''} ${c.amt ? `data-amt="${c.amt}"` : ''} ${c.r ? `data-r="${c.r}"` : ''} ${c.k ? `data-k="${c.k}"` : ''} ${c.msg ? `data-msg="${esc(c.msg)}"` : ''}>${c.label}</button>` : '';
    return `<article class="nudge k-${n.kind}"><button class="nx" data-a="dismissNudge" data-id="${n.id}" aria-label="Sluiten">${ic('x', 16)}</button><div class="ni">${n.icon}</div><div class="nb"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><div class="nacts">${b(n.cta, 'btn sm')}${b(n.cta2, 'btn sm ghost')}</div></div></article>`;
  };
  L.potCard = (g, o) => {
    o = o || {}; const st = L.goalStatus(g); const chip = g.adaptive && st.plan.status === 'done' ? '<span class="pill cert">Doel bereikt</span>' : g.adaptive && !st.onTrack ? '<span class="pill warn">Actie nodig</span>' : st.onTrack ? (st.aheadDays > 40 ? '<span class="pill cert">Voor op schema</span>' : '<span class="pill cert">Op koers</span>') : '<span class="pill warn">Loopt achter</span>';
    return `<button class="pot ${o.mini ? 'mini' : ''}" data-a="openPot" data-id="${g.id}"><span class="pr">${L.ring(st.pct, { size: o.mini ? 64 : 72, th: 8, c1: g.c, c2: g.c, id: g.id })}<em>${g.i}</em></span><span class="pm"><b>${esc(g.n)}</b><small>${eur0(g.current)} <s>van ${eur0(g.target)}</s></small>${chip}${o.mini ? '' : g.adaptive ? `<small class="sub2">${st.plan.status === 'ok' ? `<i class="smb">${ic('repeat', 11)} slim</i> ${eur0(st.plan.next.amount)} op de ${g.day}e · klaar ${L.dshort(st.plan.doneDate)} ${pD(st.plan.doneDate).getFullYear()}` : st.plan.status === 'done' ? 'Doel bereikt' : 'Inhaalbedrag ' + eur0(st.plan.catchUp)}</small>` : `<small class="sub2">${eur0(g.inlay)}/mnd vast · klaar ${st.eta ? L.dshort(st.eta) + ' ' + pD(st.eta).getFullYear() : '—'}</small>`}</span></button>`;
  };

  /* ================================================================
     HOME — jong
     ================================================================ */
  V.homeYoung = {
    render() {
      const cfg = S.cfg, sts = L.safeToSpend(), ins = api.Insights({ limit: 6 });
      const ub = api.UpcomingBalances({ days: 30 }); const up = api.UpcomingPayments({ to: addD(TODAY, 14) }).filter(i => i.state !== 'refused' && !i.suggestion && i.accTypeOk !== false).slice(0, 4);
      const [f, t] = L.fmBounds(TODAY, 0); const cur = api.AmountsByCategory({ from: f, to: TODAY });
      const el = Math.max(1, diffD(TODAY, f)); const [pf] = L.fmBounds(TODAY, -1); const prev = api.AmountsByCategory({ from: pf, to: addD(pf, el) });
      const delta = prev.total ? cur.total / prev.total - 1 : 0; const pots = api.LifeGoal({ action: 'list' });
      const recent = api.SearchTransactions({ limit: 6 }).items;
      const ratio = sts.perDay > 0 ? sts.spentToday / sts.perDay : 1; const minI = ub.points.indexOf(ub.min);
      const sub = cfg.id === 'sem' ? 'Student-modus: elke euro telt' : cfg.id === 'daan' ? 'Privé & zakelijk in één blik' : cfg.gentle ? (sts.safe > 0 ? 'vaste lasten al apart gezet' : 'krappe week — we kijken samen') : 'Alles onder controle';
      const days = diffD(sts.nextPay, TODAY);
      return `${L.topbar()}
<section class="greet"><div><small>${hello()},</small><h1>${esc(cfg.name)} <span class="wave">👋</span></h1></div><button class="chip payd" data-a="go" data-r="upcoming">${ic('cal', 15)} ${cfg.horizon ? 'Komende ' + days + ' dagen' : (L.salaryKnown && !L.salaryKnown() ? 'Salaris: nog onbekend' : 'Salaris over ' + days + ' dagen')}</button></section>
<section class="card hero" data-a="explainSafe">
  <div class="hl"><span>Vrij te besteden</span><span class="info">${ic('info', 16)}</span></div>
  <div class="hamt"><span data-count="${Math.max(0, Math.round(sts.safe))}" data-fmt="eur" data-dec="0">${eur0(sts.safe)}</span></div>
  <div class="hsub">tot ${L.dshort(sts.nextPay)} · <b>${eur0(Math.max(0, sts.perDay))}</b> per dag · ${sub}${sts.prelim ? ' · <b class="warnt">voorlopig</b>' : ''}</div>
  <div class="today"><div class="tl"><span>Vandaag besteed</span><b>${eur(sts.spentToday)} <s>van ${eur0(Math.max(0, sts.perDay))}</s></b></div><div class="bar"><i class="${ratio > 1 ? 'over' : ratio > .75 ? 'warn' : ''}" style="width:${Math.min(100, ratio * 100)}%"></i></div></div>
  <div class="fc" id="fc" onclick="event.stopPropagation()">${L.spark(ub.points, { minIdx: minI > 0 ? minI : null, nowIdx: 0, id: 'h' })}<div class="fcap"><span id="fcl">Verwacht saldo komende 30 dagen</span><b id="fcv">laagste ${eur0(ub.min.balance)} · ${L.dshort(ub.min.date)}</b></div></div>
</section>
${cfg.gentle ? `<section class="quick">
  <button data-a="go" data-r="calm">${ic('shield', 22)}<span>Eerst dit</span></button>
  <button data-a="search">${ic('search', 22)}<span>Al binnen?</span></button>
  <button data-a="kimFive">${ic('target', 22)}<span>+ € 5</span></button>
  <button data-a="kimHelp">${ic('heart', 22)}<span>Hulp</span></button>
  <button data-a="ask">${ic('spark', 22)}<span>Vraag</span></button>
</section>` : `<section class="quick">
  <button data-a="afford">${ic('target', 22)}<span>Kan ik dit?</span></button>
  <button data-a="search">${ic('search', 22)}<span>Al binnen?</span></button>
  <button data-a="wrapped">${ic('play', 22)}<span>Wrapped</span></button>
  <button data-a="split">${ic('split', 22)}<span>Splits</span></button>
  <button data-a="go" data-r="discover">${ic('spark', 22)}<span>Ontdek</span></button>
</section>`}
${cfg.biz && L.biz ? bizCard() : ''}
${L.coldCard ? L.coldCard() : ''}${ins.length ? `${sec('Voor jou', `<small class="mut">${ins.length} nudges</small>`)}<div class="nudges">${ins.map(n => L.nudge(n)).join('')}</div>` : ''}
${sec('Binnenkort', link('Alles', 'go" data-r="upcoming'))}
<div class="card list">${up.length ? up.map(i => L.upRow(i)).join('') : '<p class="empty">Niets de komende 2 weken 🎉</p>'}</div>
${sec('Deze ' + (cfg.payday === 1 ? 'maand' : 'salarismaand'), link('Details', 'go" data-r="spend'))}
<button class="card mini-spend" data-a="go" data-r="spend"><div class="ms1"><b data-count="${cur.total}" data-fmt="eur" data-dec="0">${eur0(cur.total)}</b><span class="delta ${delta > 0.02 ? 'up' : delta < -0.02 ? 'down' : ''}">${delta > 0 ? '▲' : '▼'} ${Math.abs(Math.round(delta * 100))}% vs vorige periode</span></div><div class="seg">${cur.rows.slice(0, 7).map(r => `<i style="flex:${r.amount};background:${r.color}"></i>`).join('')}</div><div class="legend">${cur.rows.slice(0, 4).map(r => `<span><i style="background:${r.color}"></i>${r.name} <b>${eur0(r.amount)}</b></span>`).join('')}</div></button>
${sec('Potjes & doelen', link('Alles', 'go" data-r="goals'))}
<div class="hscroll">${pots.map(g => L.potCard(g, { mini: true })).join('')}</div>
${sec('Laatste transacties', link('Zoeken', 'search'))}
<div class="card list">${recent.map(L.txRow).join('')}</div>`;
    },
    after(root) { const pts = api.UpcomingBalances({ days: 30 }).points; L.bindScrub($('#fc', root), pts, (p) => { $('#fcl').textContent = p ? L.dgroup(p.date) : 'Verwacht saldo komende 30 dagen'; $('#fcv').textContent = p ? eur0(p.balance) + (p.delta ? ' (' + eur(p.delta, { plus: true, dec: 0 }) + ')' : '') : $('#fcv').dataset.d; }); const fv = $('#fcv'); fv.dataset.d = fv.textContent; }
  };
  const $ = (s, r) => (r || document).querySelector(s);
  function bizCard() {
    const b = L.biz(); if (!b) return ''; const tr = sum(b.toReserve.map(i => i.btw + Math.round(i.excl * 0.2)));
    return `${sec('Je zaak', link('Zaak', 'go" data-r="biz'))}<button class="card bizmini" data-a="go" data-r="biz"><span><small>Openstaand</small><b>${eur0(sum(b.open.map(i => i.incl)))}</b><em class="${b.overdue.length ? 'neg' : ''}">${b.open.length} facturen${b.overdue.length ? ' · ' + b.overdue.length + ' te laat' : ''}</em></span><span><small>Opzij te zetten</small><b class="${tr ? 'warnt' : ''}">${eur0(tr)}</b><em>btw + IB</em></span><span><small>Veilig op te nemen</small><b>${eur0(b.safeOut)}</b><em>naar privé</em></span></button>`;
  }

  /* ================================================================
     HOME — gezin (40–60)
     ================================================================ */
  function healthScore() {
    const cf = L.cashflow(); const cash = L.cashBalance() + sum(S.data.accounts.filter(a => a.type === 'savings' && S.selected.has(a.id)).map(L.balanceOf));
    const months = cf.spend ? cash / cf.spend : 0; const rate = cf.income ? (cf.saved + cf.headroom) / cf.income : 0; const fixed = sum(S.patterns.filter(p => p.dir < 0 && !p.transfer && p.status !== 'rejected' && ['wonen', 'financieel', 'gezondheid'].includes(CATS[p.cat].p)).filter(p => ['monthly'].includes(p.freq) && S.data.accounts.find(a => a.id === p.acc).type !== 'savings').map(p => p.amount)); const fr = cf.income ? fixed / cf.income : 1;
    const a = Math.min(40, months / 6 * 40), b = Math.min(30, rate / 0.2 * 30), c = Math.max(0, Math.min(20, (0.6 - fr) / 0.25 * 20)), d = Math.min(10, S.pots.filter(g => L.goalStatus(g).onTrack).length / Math.max(1, S.pots.length) * 10);
    return { score: Math.round(a + b + c + d), parts: [{ n: 'Buffer', v: a / 40, t: months.toFixed(1).replace('.', ',') + ' mnd uitgaven' }, { n: 'Spaarquote', v: b / 30, t: Math.round(rate * 100) + '% van inkomen' }, { n: 'Vaste lasten', v: c / 20, t: Math.round(fr * 100) + '% van inkomen' }, { n: 'Doelen op koers', v: d / 10, t: S.pots.filter(g => L.goalStatus(g).onTrack).length + ' van ' + S.pots.length }] };
  }
  L.healthScore = healthScore;
  V.homeFamily = {
    render() {
      const cfg = S.cfg, sts = L.safeToSpend(), ins = api.Insights({ limit: 4 }); const [f, t] = L.fmBounds(TODAY, 0);
      const hs = healthScore(); const ub = api.UpcomingBalances({ days: 30 });
      const paid = -sum(S.data.tx.filter(x => x.rid && x.a < 0 && !x.transfer && x.d >= f && x.d <= TODAY && S.selected.has(x.acc)).map(x => x.a));
      const up = api.UpcomingPayments({ to: t }).filter(i => i.amount < 0 && !i.suggestion && i.state !== 'refused' && i.kind !== 'expected' && !i.transfer); const rest = -sum(up.map(i => i.amount)); const tot = paid + rest;
      const nw = netWorth(); const next = api.UpcomingPayments({ to: addD(TODAY, 14) }).filter(i => !i.suggestion && i.state !== 'refused').slice(0, 5);
      const cur = api.AmountsByCategory({ from: f, to: TODAY });
      return `${L.topbar()}
<section class="greet"><div><small>${hello()},</small><h1>${esc(cfg.name)}</h1></div><button class="chip payd" data-a="go" data-r="upcoming">${ic('cal', 15)} Salaris over ${diffD(sts.nextPay, TODAY)} dagen</button></section>
<div class="grid2">
 <section class="card hero fam" data-a="explainSafe"><div class="hl"><span>Vrij te besteden</span><span class="info">${ic('info', 16)}</span></div><div class="hamt sm"><span data-count="${Math.max(0, Math.round(sts.safe))}" data-fmt="eur" data-dec="0">${eur0(sts.safe)}</span></div><div class="hsub">tot ${L.dshort(sts.nextPay)} · ${eur0(Math.max(0, sts.perDay))}/dag</div></section>
 <section class="card fixd"><div class="hl"><span>Vaste lasten</span></div><div class="hamt sm"><span>${eur0(paid)}</span> <s>/ ${eur0(tot)}</s></div><div class="bar"><i style="width:${Math.min(100, paid / Math.max(1, tot) * 100)}%"></i></div><div class="hsub">nog ${eur0(rest)} te gaan</div></section>
</div>
<button class="card health" data-a="health"><div class="hring">${L.ring(hs.score / 100, { size: 108, th: 11, id: 'hs' })}<b data-count="${hs.score}">${hs.score}</b></div><div class="hb"><h3>Financiële gezondheid</h3><p>${hs.score >= 75 ? 'Je staat er sterk voor.' : hs.score >= 55 ? 'Goed op weg — nog een paar slimme stappen.' : 'Er is ruimte voor verbetering.'}</p><div class="hparts">${hs.parts.map(p => `<span><i style="width:${p.v * 100}%"></i><em>${p.n}</em></span>`).join('')}</div></div></button>
${S.data.accounts.some(a => a.type === 'invest') ? `<button class="card networth" data-a="go" data-r="wealth"><div class="hl"><span>Netto vermogen</span>${ic('chev', 16)}</div><div class="hamt sm"><span data-count="${nw.net}" data-fmt="eur" data-dec="0">${eur0(nw.net)}</span></div><span class="delta">▲ ${eur0(nw.delta)} in 12 maanden</span>${L.spark(nw.series, { h: 70, id: 'nw', pad: 4 })}<div class="legend">${nw.parts.map(p => `<span><i style="background:${p.c}"></i>${p.n} <b>${eur0(p.v)}</b></span>`).join('')}</div></button>` : (L.familyExtra ? L.familyExtra() : '')}
${ins.length ? `${sec('Aandachtspunten')}<div class="stack">${ins.slice(0, 3).map(n => L.nudge(n)).join('')}</div>` : ''}
${sec('Agenda komende 2 weken', link('Alles', 'go" data-r="upcoming'))}
<div class="card list">${next.map(i => L.upRow(i)).join('')}</div>
${sec('Uitgaven deze periode', link('Details', 'go" data-r="spend'))}
<button class="card mini-spend" data-a="go" data-r="spend"><div class="ms1"><b>${eur0(cur.total)}</b></div><div class="seg">${cur.rows.slice(0, 8).map(r => `<i style="flex:${r.amount};background:${r.color}"></i>`).join('')}</div><div class="legend">${cur.rows.slice(0, 5).map(r => `<span><i style="background:${r.color}"></i>${r.name} <b>${eur0(r.amount)}</b></span>`).join('')}</div></button>`;
    },
    after() { }
  };
  function netWorth() {
    const acc = S.data.accounts; const cash = sum(acc.filter(a => a.type === 'payment' || a.type === 'external' || a.type === 'savings').map(L.balanceOf)); const inv = (acc.find(a => a.type === 'invest') || {}).value || 0; const m = acc.find(a => a.type === 'mortgage'); const house = m ? m.house : 0, debt = m ? m.debt : 0;
    const net = cash + inv + house - debt; const ser = (acc.find(a => a.type === 'invest') || { series: [] }).series; const off = ser.length ? net - ser[ser.length - 1].v : 0;
    const series = ser.map((s, i) => ({ date: s.d, balance: Math.round(s.v + off - (ser.length - 1 - i) * 650) })); const delta = series.length > 12 ? net - series[series.length - 13].balance : 0;
    return { net, cash, inv, house, debt, delta: Math.max(0, delta), series, parts: [{ n: 'Woning', v: house - debt, c: '#0E7C5A' }, { n: 'Beleggen', v: inv, c: '#1E3A8A' }, { n: 'Sparen & betalen', v: cash, c: '#F59E0B' }] };
  }
  L.netWorth = netWorth;

  /* ================================================================
     UITGAVEN
     ================================================================ */
  const GR = [['week', 'Week'], ['month', 'Maand'], ['fmonth', 'Salarismaand']];
  function periodLabel(gran, off) { const [f, t] = L.periodRange(gran, off); if (gran === 'month') { const d = pD(f); return L.cap(L.MONL[d.getMonth()]) + ' ' + d.getFullYear(); } return L.dshort(f) + ' – ' + L.dshort(t); }
  V.spend = {
    render() {
      const u = U.spend; const [f, t] = L.periodRange(u.gran, u.off); const [pf, pt] = L.periodRange(u.gran, u.off - 1); const to = u.off === 0 ? TODAY : t;
      const cur = api.AmountsByCategory({ from: f, to }); const elapsed = u.off === 0 ? diffD(TODAY, f) : diffD(t, f); const prev = api.AmountsByCategory({ from: pf, to: addD(pf, elapsed) });
      const series = api.TransactionSeries({ granularity: u.gran, count: 6, keys: 'parent' }); const selIdx = 5 + u.off; const prevMap = {}; prev.rows.forEach(r => prevMap[r.id] = r.amount);
      const delta = prev.total ? cur.total / prev.total - 1 : 0; const gl = u.gran === 'week' ? 'week' : u.gran === 'month' ? 'maand' : 'salarismaand';
      let body = '';
      if (u.tab === 'cat') {
        const sel = u.sel; const c = sel ? cur.rows.find(r => r.id === sel) : null;
        body = `<div class="donutwrap">${L.donut(cur.rows, { size: 230, th: 30, sel, act: 'spendSel' })}<div class="dc">${c ? `<small>${c.name}</small><b>${eur0(c.amount)}</b><em>${Math.round(c.share * 100)}%</em>` : `<small>Totaal</small><b data-count="${cur.total}" data-fmt="eur" data-dec="0">${eur0(cur.total)}</b><em>${cur.rows.reduce((a, r) => a + r.count, 0)} betalingen</em>`}</div></div>
<div class="card list cats">${cur.rows.map(r => { const pv = prevMap[r.id] || 0; const d = pv > 15 ? r.amount / pv - 1 : null; return `<button class="row cat${sel === r.id ? ' on' : ''}" data-a="openCat" data-id="${r.id}">${parIcon(r.id, 42)}<span class="rm"><b>${r.name}</b><small>${r.count} betalingen · ${Math.round(r.share * 100)}% van totaal</small><span class="sbar"><i style="width:${r.share * 100}%;background:${r.color}"></i></span></span><span class="ra">${eur0(r.amount)}${d != null ? `<small class="dl ${d > 0.1 ? 'up' : d < -0.1 ? 'down' : ''}">${d > 1.5 ? '▲ ' + (d + 1).toFixed(1).replace('.', ',') + '×' : (d > 0 ? '▲ ' : '▼ ') + Math.abs(Math.round(d * 100)) + '%'}</small>` : '<small class="dl">nieuw</small>'}</span></button>`; }).join('')}</div>${cutCard(cur, f, to)}`;
      } else if (u.tab === 'shop') {
        const m = api.AmountsByMerchant({ from: f, to, limit: 14 }); const mx = m.rows[0] ? m.rows[0].amount : 1;
        body = `<div class="card list">${m.rows.map(r => `<button class="row" data-a="openMerchant" data-id="${r.id}">${logo(r.id, 42)}<span class="rm"><b>${esc(r.name)}</b><small>${r.count}× · gem. ${eur(r.amount / r.count)}</small><span class="sbar"><i style="width:${r.amount / mx * 100}%;background:${M[r.id].c}"></i></span></span><span class="ra">${eur0(r.amount)}</span></button>`).join('') || '<p class="empty">Geen uitgaven in deze periode</p>'}</div>`;
      } else if (u.tab === 'map') {
        body = L.mapTab(f, to);
      } else {
        const ts = api.TransactionSeries({ granularity: u.gran, count: 1, keys: 'tag' }); const tags = Object.entries(ts.buckets[0].by); const cur0 = u.off ? api.TransactionSeries({ granularity: u.gran, count: 1 + 0, keys: 'tag' }) : ts;
        const tagTot = {}; api.SearchTransactions({ from: f, to, dir: 'out' }).items.filter(L.isSpend).forEach(x => x.tags.forEach(g => tagTot[g] = (tagTot[g] || 0) - x.a));
        const rows = Object.entries(tagTot).sort((a, b) => b[1] - a[1]);
        body = `<div class="card pad"><p class="mut sm">Geef transacties je eigen tags, bv. <b>#vakantie</b> of <b>#declarabel</b>, en zie meteen wat een project of reis kostte.</p><div class="tagcloud">${rows.map(([g, v]) => `<button class="tagbig" data-a="openTag" data-id="${esc(g)}"><b>${esc(g)}</b><span>${eur0(v)}</span></button>`).join('') || '<p class="empty">Nog geen tags deze periode</p>'}</div></div><div class="card pad"><h4>Alle tags</h4><div class="chips">${S.data.tagList.map(g => `<button class="chip" data-a="openTag" data-id="${esc(g)}">${esc(g)}</button>`).join('')}</div></div>`;
      }
      return `${L.topbar()}
<div class="titlebar"><h1>Uitgaven</h1></div>
<div class="seg3" role="tablist">${GR.map(([k, n]) => `<button class="${u.gran === k ? 'on' : ''}" data-a="spendGran" data-id="${k}">${n}</button>`).join('')}</div>
<div class="pernav"><button data-a="spendOff" data-d="-1" aria-label="Vorige">${ic('back', 20)}</button><div><b>${periodLabel(u.gran, u.off)}</b>${u.off === 0 ? `<small>${diffD(L.periodRange(u.gran, 0)[1], TODAY)} dagen te gaan</small>` : ''}</div><button data-a="spendOff" data-d="1" ${u.off >= 0 ? 'disabled' : ''} aria-label="Volgende">${ic('chev', 20)}</button></div>
<section class="card bigtotal"><div class="bt1"><small>Uitgegeven deze ${gl}</small><b data-count="${cur.total}" data-fmt="eur" data-dec="0">${eur0(cur.total)}</b><span class="delta ${delta > 0.02 ? 'up' : delta < -0.02 ? 'down' : ''}">${delta > 0 ? '▲' : '▼'} ${Math.abs(Math.round(delta * 100))}% ${u.off === 0 ? 'vs zelfde punt vorige ' + gl : 'vs eerdere ' + gl}</span></div>${L.bars(series.buckets, { sel: selIdx, act: 'spendBar' })}</section>
<div class="seg4" role="tablist">${[['cat', 'Categorieën'], ['shop', 'Winkels'], ['map', 'Kaart'], ['tag', 'Tags']].map(([k, n]) => `<button class="${u.tab === k ? 'on' : ''}" data-a="spendTab" data-id="${k}">${n}</button>`).join('')}</div>
${body}`;
    },
    after(root) { const u = U.spend; if (u.tab === 'map') { const [f, t] = L.periodRange(u.gran, u.off); L.mapTabAfter(root, f, u.off === 0 ? TODAY : t); } }
  };
  /* besparings-calculator */
  function cutCard(cur, f, to) {
    const cand = cur.rows.length ? api.AmountsByCategory({ from: f, to, level: 'category' }).rows.filter(r => ['restaurant', 'bezorgen', 'uitgaan', 'koffie', 'kleding', 'online', 'elektronica', 'hobby', 'cadeaus', 'supermarkt'].includes(r.id)).slice(0, 5) : [];
    if (!cand.length) return '';
    const u = U.cut; if (!u.cat || !cand.find(c => c.id === u.cat)) u.cat = cand[0].id; const c = cand.find(x => x.id === u.cat);
    const [g0] = L.cutImpact(c.amount, u.pct);
    return `<section class="card cut" id="cut"><div class="cuth"><span class="ic2">✂️</span><div><h3>Slim besparen</h3><p>Waar kun je het makkelijkst op bezuinigen?</p></div></div>
<div class="chips scroll">${cand.map(r => `<button class="chip${u.cat === r.id ? ' on' : ''}" data-a="cutCat" data-id="${r.id}">${CATS[r.id].i} ${CATS[r.id].n} <b>${eur0(r.amount)}</b></button>`).join('')}</div>
<div class="cutctl"><label>Ik geef <b id="cutp">${u.pct}%</b> minder uit</label><input type="range" min="5" max="60" step="5" value="${u.pct}" data-in="cutPct"></div>
<div class="cutres" id="cutres">${cutResult(c.amount, u.pct)}</div></section>`;
  }
  L.cutImpact = (amount, pct) => { const mo = amount * pct / 100; const g = S.pots.find(x => !L.goalStatus(x).onTrack) || S.pots[0]; let wk = 0; if (g) { const base = L.goalStatus(g).eta; const tmp = Object.assign({}, g, { inlay: g.inlay + mo }); const eta = L.goalStatus(tmp).eta; wk = base && eta ? Math.round(diffD(base, eta) / 7) : 0; } return [mo, g, wk]; };
  function cutResult(amount, pct) { const [mo, g, wk] = L.cutImpact(amount, pct); return `<div class="cr"><div><small>per maand</small><b>${eur0(mo)}</b></div><div><small>per jaar</small><b>${eur0(mo * 12)}</b></div>${g && wk > 0 ? `<div><small>${esc(g.n)}</small><b>${wk} wkn eerder</b></div>` : ''}</div><button class="btn block" data-a="cutDo" data-amt="${mo.toFixed(2)}">Doe de uitdaging — zet ${eur0(mo)}/mnd opzij</button>`; }
  IN.cutPct = (v) => { U.cut.pct = +v; $('#cutp').textContent = v + '%'; const el = $('#cutres'); const [f, t] = L.periodRange(U.spend.gran, U.spend.off); const rows = api.AmountsByCategory({ from: f, to: U.spend.off === 0 ? TODAY : t, level: 'category' }).rows; const c = rows.find(r => r.id === U.cut.cat); if (c) el.innerHTML = cutResult(c.amount, +v); };
})();
