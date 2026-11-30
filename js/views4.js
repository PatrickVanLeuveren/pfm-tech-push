/* Lumo — daily banking-laag: Bank-scherm, betalen/overboeken, persona-vragen, push-simulatie, inbox, swipe & pull gestures */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, logo, ic } = L; const { addD, diffD, pD, TODAY } = L.dt;
  const A = L.A, V = L.V, U = L.U, IN = L.IN; const api = L.api; const M = L.M, CATS = L.CATS;
  const sum = a => a.reduce((x, y) => x + y, 0); const $ = (s, r) => (r || document).querySelector(s);
  M.xfer = { id: 'xfer', n: 'Eigen overboeking', t: '⇄', c: '#64748B', cat: 'interne', person: true };
  S.notifs = S.notifs || [];

  /* ================================================================
     Tekort-detectie + gesimuleerde push
     ================================================================ */
  L.shortfall = function () {
    const ub = api.UpcomingBalances({ days: 7 }); const items = ub.items.filter(i => i.amount < 0 && i.state !== 'refused' && i.state !== 'missed' && !i.suggestion && i.cat !== 'interne' && i.date >= TODAY && !i.transfer);
    for (const p of ub.points) if (p.balance < 0 && p.delta < 0) { const it = items.filter(i => i.date === p.date).sort((a, b) => a.amount - b.amount)[0]; if (!it) continue; const mn = Math.min(...ub.points.map(x => x.balance)); return { item: it, date: p.date, balance: p.balance, need: Math.ceil((-mn + 40) / 10) * 10 }; }
    return null;
  };
  L.notify = function (n) {
    if (S.notifs.some(x => x.id === n.id)) return false; n.t = Date.now(); n.read = false; S.notifs.unshift(n); showPush(n); badge(); return true;
  };
  function badge() { const c = S.notifs.filter(n => !n.read).length; $$('.bellb').forEach(e => { e.textContent = c; e.style.display = c ? '' : 'none'; }); }
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  function showPush(n) {
    const el = $('#push'); if (!el) return; el._n = n;
    el.innerHTML = `<div class="pn"><div class="pi">l.</div><div class="pb"><small>LUMO · nu</small><b>${esc(n.title)}</b><p>${esc(n.body)}</p><div class="pacts">${(n.actions || []).map(a => `<button class="btn sm${a.ghost ? ' ghost' : ''}" data-a="${a.a}" ${a.id ? `data-id="${a.id}"` : ''} ${a.amt ? `data-amt="${a.amt}"` : ''}>${a.label}</button>`).join('')}<button class="btn sm ghost" data-a="pushClose">Later</button></div></div></div>`;
    el.classList.add('on'); L.tap(); try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (e) { } clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 9000);
  }
  A.pushClose = () => $('#push').classList.remove('on');
  L.pushCheck = function () {
    if (L.autoTopUp && L.autoTopUp()) return true;
    const sf = L.shortfall(); let fired = false;
    if (sf) fired = L.notify({ id: 'sf-' + sf.item.id, kind: 'shortfall', title: '⚠️ Afschrijving kan niet betaald worden', body: `${sf.item.name} (${eur(-sf.item.amount)}) wordt ${L.rel(sf.date)} afgeschreven, maar je saldo is dan ${eur(sf.balance)}. Schuif ${eur0(sf.need)} van je spaarrekening om een mislukte betaling te voorkomen.`, actions: [{ label: 'Schuif ' + eur0(sf.need), a: 'topUp', amt: sf.need }, { label: 'Altijd automatisch', a: 'topupRule', ghost: 1 }].concat(sf.item.kind === 'directdebit' ? [{ label: 'Weiger incasso', a: 'refuseDD', id: sf.item.id, ghost: 1 }] : []) });
    return fired;
  };
  L.simulateShortfall = function () {
    const ub = api.UpcomingBalances({ days: 6 }); const it = ub.items.filter(i => i.amount < 0 && i.state !== 'refused' && !i.suggestion && i.cat !== 'interne' && i.date > TODAY).sort((a, b) => a.date.localeCompare(b.date))[0]; if (!it) { L.toast('Geen komende afschrijving gevonden'); return; }
    const pt = ub.points.find(p => p.date === it.date); const drain = Math.max(20, pt.balance + 0.35 * -it.amount); const pay = S.data.accounts.find(a => a.type === 'payment').id;
    S.data.tx.unshift({ id: 'sim' + Date.now(), d: TODAY, a: -Math.round(drain), m: 'bol', acc: pay, cat: 'online', note: 'Onverwachte uitgave (simulatie)', geo: null, tags: [] });
    L.render(true); setTimeout(() => { if (!L.pushCheck()) L.toast('Geen tekort ontstaan'); L.render(true); }, 600);
  };
  A.simPush = () => { L.closeAllSheets(); L.simulateShortfall(); };
  A.topUp = d => {
    const sa = S.data.accounts.find(a => a.type === 'savings'); const pay = S.data.accounts.find(a => a.type === 'payment'); const amt = +d.amt || 100; if (!sa) return;
    S.data.tx.unshift({ id: 'tu' + Date.now(), d: TODAY, a: amt, m: 'xfer', acc: pay.id, cat: 'interne', transfer: true, note: 'Aangevuld vanuit ' + sa.name, geo: null, tags: [] }, { id: 'tv' + Date.now(), d: TODAY, a: -amt, m: 'xfer', acc: sa.id, cat: 'interne', transfer: true, geo: null, tags: [] });
    S.notifs.forEach(n => { if (n.kind === 'shortfall') n.read = true; }); badge(); A.pushClose(); L.closeAllSheets(true); L.confetti(70); L.tap(); L.toast(`✅ ${eur0(amt)} verplaatst — de afschrijving gaat gewoon door`); L.render(true);
  };

  /* inbox */
  A.inbox = () => { S.notifs.forEach(n => n.read = true); badge(); L.openSheet(() => `<div class="sh2"><h2>Berichten</h2><p class="mut">Pushberichten en nudges van Lumo. Alleen als het ertoe doet.</p></div>
${S.notifs.length ? S.notifs.map(n => `<article class="nudge k-${n.kind === 'shortfall' ? 'risk' : n.kind === 'topup' ? 'celebrate' : 'fraud'}" style="width:100%;margin-bottom:10px"><div class="ni">${n.title.slice(0, 2)}</div><div class="nb"><b>${esc(n.title.replace(/^\S+\s/, ''))}</b><p>${esc(n.body)}</p><div class="nacts">${(n.actions || []).map(a => `<button class="btn sm${a.ghost ? ' ghost' : ''}" data-a="${a.a}" ${a.id ? `data-id="${a.id}"` : ''} ${a.amt ? `data-amt="${a.amt}"` : ''}>${a.label}</button>`).join('')}</div></div></article>`).join('') : '<p class="empty">Geen berichten. Rustig aan 🙌</p>'}
<button class="btn block ghost" data-a="simPush">🔔 Simuleer: afschrijving kan niet betaald worden</button><p class="mut sm c">Demo: Lumo controleert elke keer dat er iets verandert of een komende afschrijving betaalbaar is, en stuurt dan een push.</p>`); };

  /* ================================================================
     Vragen per persona — beantwoord met de services
     ================================================================ */
  L.questions = function () {
    const id = S.pid; const sts = L.safeToSpend(); const g = n => S.pots.find(p => p.id === n);
    const goalLine = p => { if (!p) return ''; const st = L.goalStatus(p); return st.onTrack ? `Op koers: ${eur0(p.current)} van ${eur0(p.target)}, klaar ${st.eta ? L.dshort(st.eta) : '—'}.` : `Loopt achter: je haalt ${eur0(st.projected)} van ${eur0(p.target)}. Leg ${eur0(st.required)}/mnd in om op tijd te zijn.`; };
    const minLine = () => { const ub = api.UpcomingBalances({ days: 30 }); return { ub, ok: ub.min.balance >= 0, txt: ub.min.balance >= 0 ? `Ja. Het laagste punt is ${eur0(ub.min.balance)} op ${L.dshort(ub.min.date)}.` : `Let op: rond ${L.dshort(ub.min.date)} zit je ${eur0(-ub.min.balance)} in de min.` }; };
    const received = (m, label) => { const got = api.SearchTransactions({ merchant: m, dir: 'in', from: addD(TODAY, -45), limit: 1 }).items[0]; const ex = S.expected.find(e => e.m === m && e.status === 'open'); const pt = S.patterns.find(p => p.m === m && p.dir > 0); if (ex && (!got || got.d < ex.date) && ex.date <= TODAY) return `Nog niet. Je verwachtte ${eur(ex.a)} rond ${L.dshort(ex.date)}. Het mag nog een paar dagen duren; je krijgt een seintje.`; if (got) return `Ja, ${eur(got.a)} op ${L.dshort(got.d)}.` + (pt ? ` Volgende: ${L.dshort(pt.next)}.` : ''); if (ex) return `Nog onderweg: ${eur(ex.a)} op ${L.dshort(ex.date)}.`; return `Geen betaling van ${label} gezien in 45 dagen.`; };
    const week = () => { const up = api.UpcomingPayments({ to: addD(TODAY, 7) }).filter(i => i.amount < 0 && !i.suggestion && i.state !== 'refused' && i.cat !== 'interne'); return { up, tot: -sum(up.map(i => i.amount)) }; };
    const unknown = () => S.dds.filter(d => d.flag === 'unknown' && d.status === 'announced');
    const Q = [];
    const q = (qq, a, svc, cta) => Q.push({ q: qq, a, svc, cta });
    const catTop = () => { const [f] = L.fmBounds(TODAY, 0); const c = api.AmountsByCategory({ from: f, to: TODAY }); return c; };
    const subs = L.subscriptions(); const sy = sum(subs.map(s => s.yearly));
    if (id === 'sem') {
      q('Hoeveel kan ik vandaag uitgeven?', `${eur0(Math.max(0, sts.perDay))} per dag tot ${L.dshort(sts.nextPay)}. Vandaag al ${eur(sts.spentToday)}, dus nog ${eur(Math.max(0, sts.perDay - sts.spentToday))} over.`, ['UpcomingBalances', 'UpcomingPayments']);
      q('Kom ik rond tot de volgende storting?', minLine().txt, ['UpcomingBalances']);
      q('Is de bijdrage van pa & ma al binnen?', received('mama', 'pa & ma'), ['SearchTransactions', 'Predictions']);
      q('Heb ik geld van mijn fiets (Marktplaats) gekregen?', received('marktplaats', 'Marktplaats'), ['SearchTransactions', 'UpcomingPayments']);
      q('Welke abonnementen kan ik opzeggen?', `Je betaalt ${eur0(sy / 12)} per maand (${eur0(sy)} per jaar) aan ${subs.length} abonnementen. Grootste: ${subs[0] ? subs[0].name + ' (' + eur(subs[0].monthly) + ')' : '—'}.`, ['Predictions'], { label: 'Bekijk', a: 'go', r: 'subs' });
      q('Wanneer is mijn Interrail-potje vol?', goalLine(g('rail')), ['LifeGoal'], { label: 'Potjes', a: 'go', r: 'goals' });
      q('Gaat er iets af dat ik niet herken?', unknown().length ? `Ja: ${unknown().map(d => d.m && M[d.m].n + ' ' + eur(-d.a)).join(', ')}. Je kunt de incasso met één tik weigeren.` : 'Nee, alles wat eraan komt herkennen we.', ['UpcomingPayments', 'Insights'], unknown().length ? { label: 'Naar agenda', a: 'go', r: 'upcoming' } : null);
    } else if (id === 'noor') {
      q('Hoeveel kan ik nu uitgeven?', `${eur0(sts.safe)} vrij tot ${L.dshort(sts.nextPay)}, ongeveer ${eur0(sts.perDay)} per dag. Alle vaste lasten zijn al verrekend.`, ['UpcomingBalances', 'UpcomingPayments']);
      const cf = L.cashflow(); q('Kan ik een fiets van €2.000 over 6 maanden betalen?', `Dat is ${eur0(2000 / 6)} per maand. Je houdt gemiddeld ${eur0(cf.headroom)} over. ${cf.headroom >= 2000 / 6 ? 'Dat past!' : 'Niet zonder aanpassing, maar met 2 hefbomen lukt het wel.'}`, ['LifeGoal', 'AmountsByCategory'], { label: 'Plan het', a: 'afford' });
      q('Heb ik al geld van Vinted gekregen?', received('vinted', 'Vinted'), ['SearchTransactions', 'UpcomingPayments']);
      q('Ben ik op koers voor Bali?', goalLine(g('bali')), ['LifeGoal'], { label: 'Pas aan', a: 'openPot', id: 'bali' });
      const w = week(); q('Wat gaat er deze week van mijn rekening?', `${eur0(w.tot)} in ${w.up.length} betalingen${w.up[0] ? ', eerst ' + w.up[0].name + ' ' + L.dgroup(w.up[0].date).toLowerCase() : ''}.`, ['UpcomingPayments']);
      const c = catTop(); q('Waar gaat mijn geld heen?', c.rows.length ? `Deze periode ${eur0(c.total)}. Grootste: ${c.rows.slice(0, 3).map(r => r.name + ' ' + eur0(r.amount)).join(', ')}.` : 'Nog weinig uitgaven deze periode.', ['AmountsByCategory', 'TransactionSeries'], { label: 'Uitgaven', a: 'go', r: 'spend' });
    } else if (id === 'daan') {
      const inc = -0; const [f] = L.fmBounds(TODAY, 0); const rcv = sum(api.SearchTransactions({ dir: 'in', from: f, to: TODAY, limit: 999 }).items.filter(L.isIncome).map(t => t.a)); const bd = S.patterns.find(p => p.m === 'bd');
      q('Hoeveel btw moet ik opzij zetten?', `Over de ${eur0(rcv)} die deze periode binnenkwam is dat 21% = ${eur0(rcv * 0.21)}.${bd ? ' De volgende btw-aangifte (±' + eur0(bd.amount) + ') is op ' + L.dshort(bd.next) + '.' : ''}`, ['SearchTransactions', 'Predictions']);
      const ex = S.expected.find(e => e.status === 'open' && e.a > 1000); const inv = S.patterns.filter(p => p.dir > 0 && p.cat === 'salaris').sort((a, b) => a.next.localeCompare(b.next));
      q('Wanneer komen mijn volgende facturen binnen?', (ex ? `${ex.label}: ${eur0(ex.a)} verwacht ${L.dshort(ex.date)}. ` : '') + inv.slice(0, 3).map(p => `${M[p.m].n.replace('Klant: ', '')} ±${L.dshort(p.next)} (${Math.round(p.conf * 100)}%)`).join(' · '), ['UpcomingPayments', 'Predictions']);
      const zak = S.data.accounts.find(a => a.id === 'zak'); const tax = g('tax'); const free = L.balanceOf(zak) - 3200 - (bd ? bd.amount : 0);
      q('Hoeveel kan ik privé opnemen?', `Zakelijk staat ${eur0(L.balanceOf(zak))}. Na vaste kosten en btw-aangifte kun je ongeveer ${eur0(Math.max(0, free))} veilig opnemen.`, ['UpcomingBalances', 'UpcomingPayments'], { label: 'Overboeken', a: 'transfer' });
      q('Is mijn belastingreserve op koers?', goalLine(tax), ['LifeGoal'], { label: 'Potjes', a: 'go', r: 'goals' });
      const zk = -sum(api.SearchTransactions({ tag: '#zakelijk', dir: 'out', from: f, to: TODAY, limit: 999 }).items.map(t => t.a)); q('Wat gaat er zakelijk af?', `Deze periode ${eur0(zk)} aan zakelijke kosten (tag #zakelijk).`, ['SearchTransactions']);
    } else if (id === 'marieke') {
      const h = L.healthScore(); const fixed = sum(S.patterns.filter(p => p.dir < 0 && !p.transfer && p.status !== 'rejected' && p.freq === 'monthly' && (L.accById(p.acc) || {}).type !== 'savings' && ['wonen', 'financieel', 'gezondheid', 'gezin'].includes(CATS[p.cat].p)).map(p => p.amount)); const cf = L.cashflow(); const pen = S.cfg.pension; const pct = (pen.aow + pen.pension) / pen.nowNet;
      q('Hoe staan we ervoor?', `Gezondheidsscore ${h.score}/100. Buffer ${h.parts[0].t}, spaarquote ${h.parts[1].t}.`, ['AmountsByCategory', 'LifeGoal', 'RetrieveHistory'], { label: 'Uitleg', a: 'health' });
      q('Wat zijn onze vaste lasten per maand?', `Ongeveer ${eur0(fixed)} per maand (wonen, zorg, verzekeringen, kinderopvang). Dat is ${Math.round(fixed / Math.max(1, cf.income) * 100)}% van jullie inkomen.`, ['Predictions', 'UpcomingPayments']);
      q('Wat kost ons gezin per maand?', `Gemiddeld ${eur0(cf.spend)} uitgegeven, ${eur0(cf.saved)} gespaard en ${eur0(cf.headroom)} over.`, ['TransactionSeries']);
      const s2 = L.mortgageSim(200); q('Moeten we extra aflossen op de hypotheek?', `€200 extra per maand scheelt ${eur0(s2.saved)} rente en ${String(s2.yearsSaved).replace('.', ',')} jaar. Je rente staat vast tot 2031.`, ['LifeGoal'], { label: 'Simulator', a: 'go', r: 'wealth' });
      q('Hoeveel eigen risico is er gebruikt?', '€232 van €385. Nog €153 te gaan dit jaar.', ['SearchTransactions']);
      q('Zijn we op koers voor ons pensioen?', `Straks ${eur0(pen.aow + pen.pension)} per maand = ${Math.round(pct * 100)}% van jullie huidig netto. Doel ${Math.round(pen.target * 100)}%.`, ['Insights'], { label: 'Vermogen', a: 'go', r: 'wealth' });
    } else {
      const ub = minLine(); const w = week();
      q('Is mijn AOW al binnen?', received('svb', 'de SVB'), ['SearchTransactions', 'Predictions']);
      q('Kan ik alles betalen deze maand?', ub.ok ? 'Ja, ruim. U hoeft zich geen zorgen te maken.' : ub.txt, ['UpcomingBalances']);
      q('Wat gaat er deze week van mijn rekening?', w.up.length ? `${eur0(w.tot)} in ${w.up.length} betaling${w.up.length > 1 ? 'en' : ''}: ${w.up.slice(0, 3).map(i => i.name).join(', ')}.` : 'Niets deze week.', ['UpcomingPayments']);
      q('Is deze incasso betrouwbaar?', unknown().length ? `Pas op: ${unknown().map(d => M[d.m].n + ' (' + eur(-d.a) + ')').join(', ')} kennen wij niet. Weiger deze incasso en bel bij twijfel de bank.` : 'Alle incasso\'s die eraan komen kennen wij.', ['UpcomingPayments', 'Insights'], unknown().length ? { label: 'Weiger incasso', a: 'refuseDD', id: unknown()[0].id } : null);
      q('Hoeveel geld heb ik nog?', `Op uw rekening staat ${eur0(sts.bal)}. Na alle vaste lasten kunt u nog ${eur0(sts.safe)} uitgeven tot ${L.dlong(sts.nextPay)}.`, ['UpcomingBalances']);
      const c = catTop(); q('Wat heb ik deze maand uitgegeven?', `${eur0(c.total)}. Het meeste aan ${c.rows[0] ? c.rows[0].name.toLowerCase() + ' (' + eur0(c.rows[0].amount) + ')' : '—'}.`, ['AmountsByCategory']);
    }
    return Q;
  };
  A.ask = d => L.openSheet(() => { const Q = L.questions(); return `<div class="sh2"><h2>Vraag Lumo ✨</h2><p class="mut">De vragen die ${esc(S.cfg.name)} het vaakst heeft, direct beantwoord.</p></div><div class="qas">${Q.map((x, i) => `<article class="qa${d && +d.i === i ? ' hi' : ''}" id="qa${i}"><b>${esc(x.q)}</b><p>${esc(x.a)}</p><div class="qf"><span class="svcs2">${x.svc.map(s => `<i>${s}</i>`).join('')}</span>${x.cta ? `<button class="btn sm" data-a="${x.cta.a}" ${x.cta.id ? `data-id="${x.cta.id}"` : ''} ${x.cta.r ? `data-r="${x.cta.r}"` : ''}>${x.cta.label}</button>` : ''}</div></article>`).join('')}</div><button class="btn block ghost" data-a="search">${ic('search', 16)} Iets anders vragen</button>`; }, { full: true, after: b => { if (d && d.i != null) { const e = $('#qa' + d.i, b); e && setTimeout(() => e.scrollIntoView({ block: 'start', behavior: 'smooth' }), 400); } } });
  A.askLumo = A.ask;

  /* ================================================================
     BANK — daily banking home
     ================================================================ */
  V.bank = {
    render() {
      const cfg = S.cfg; const accs = S.data.accounts.filter(a => a.type !== 'mortgage' && S.selected.has(a.id)); const tot = sum(accs.map(L.balanceOf)); const sts = L.safeToSpend();
      const ins = api.Insights({ limit: 2 }); const up = api.UpcomingPayments({ to: addD(TODAY, 10) }).filter(i => i.state !== 'refused' && !i.suggestion && i.cat !== 'interne').slice(0, 3); const rec = api.SearchTransactions({ limit: 8 }).items; const Q = L.questions();
      const cards = accs.map((a, k) => { const hist = (a.type === 'payment' || a.type === 'external' || a.type === 'savings') ? api.RetrieveHistory({ accounts: [a.id], days: 30, types: [a.type] }) : null; const bg = a.color ? `linear-gradient(135deg,${a.color},${a.color}99)` : a.type === 'savings' ? 'linear-gradient(135deg,#0f9d77,#2b6cb0)' : a.type === 'invest' ? 'linear-gradient(135deg,#1E3A8A,#4C1D95)' : `linear-gradient(135deg,${cfg.ac},${cfg.ac2})`; const fg = a.type === 'payment' || !a.color ? (cfg.onac && a.type === 'payment' ? cfg.onac : '#fff') : '#fff';
        return `<button class="acard" data-a="accountOpen" data-id="${a.id}" style="background:${bg};color:${fg}"><span class="at1"><b>${esc(a.bank)}</b><i>${a.type === 'external' ? 'PSD2' : a.type === 'savings' ? 'Sparen' : a.type === 'invest' ? 'Beleggen' : 'Betalen'}</i></span><span class="an">${esc(a.name)}</span><span class="ab2">${eur(L.balanceOf(a), { dec: a.type === 'invest' ? 0 : 2 })}</span>${hist ? `<span class="asp">${L.spark(hist, { h: 40, w: 220, pad: 2, color: '#fff', id: 'ac' + k })}</span>` : ''}<small>${esc(a.iban)}</small></button>`; }).join('');
      return `${L.topbar()}
<section class="card bankhero"><div class="hl"><span>Totaal op je rekeningen</span><button class="lnk" data-a="accounts" style="color:inherit;opacity:.8">Beheer</button></div><div class="hamt sm"><span data-count="${tot}" data-fmt="eur" data-dec="0">${eur0(tot)}</span></div>
<button class="lumostrip" data-a="explainSafe"><span class="ls1">✨</span><span><b>Vrij te besteden: ${eur0(Math.max(0, sts.safe))}</b><small>tot ${L.dshort(sts.nextPay)} · ${eur0(Math.max(0, sts.perDay))} per dag · vaste lasten al verrekend</small></span>${ic('chev', 16)}</button></section>
<div class="hscroll acards">${cards}</div>
<section class="quick q4"><button data-a="pay">${ic('wallet', 22)}<span>Betalen</span></button><button data-a="transfer">${ic('repeat', 22)}<span>Overboeken</span></button><button data-a="split">${ic('split', 22)}<span>Verzoek</span></button><button data-a="freeze" class="${U.frozen ? 'on' : ''}">${ic('lock', 22)}<span>${U.frozen ? 'Pas geblokkeerd' : 'Pas blokkeren'}</span></button></section>
${L.topupCard ? L.topupCard() : ''}
${ins.length ? `${L.sec('Lumo kijkt mee', `<button class="lnk" data-a="go" data-r="home">Alle inzichten</button>`)}<div class="stack">${ins.map(n => L.nudge(n)).join('')}</div>` : ''}
${L.sec('Vraag Lumo', `<button class="lnk" data-a="ask">Alles ${ic('chev', 14)}</button>`)}<div class="chips scroll qchips2">${Q.map((x, i) => `<button class="chip" data-a="ask" data-i="${i}">${esc(x.q)}</button>`).join('')}</div>
${L.sec('Binnenkort', L.link('Agenda', 'go" data-r="upcoming'))}<div class="card list">${up.map(i => L.upRow(i)).join('') || '<p class="empty">Niets de komende 10 dagen</p>'}</div>
${L.sec('Recente transacties', L.link('Zoeken', 'search'))}<div class="card list">${rec.map(L.txRow).join('')}</div>
<p class="mut sm c" style="padding:8px 0 4px">${ic('code', 12)} Tip: swipe naar links of rechts voor andere schermen · sleep omlaag voor <b>Vraag Lumo</b></p>`;
    }
  };
  A.accountOpen = d => { const a = L.accById(d.id); if (!a) return; L.openSheet(() => { const r = api.SearchTransactions({ accounts: [a.id], limit: 40, transfers: true }); return `<div class="sh2"><h2>${esc(a.name)}</h2><p class="mut">${esc(a.iban)} · ${eur(L.balanceOf(a))}</p></div><div class="list">${L.txGroups(r.items) || '<p class="empty">Geen transacties</p>'}</div>`; }, { full: true }); };
  A.pay = () => A.form({ k: 'sched', pref: JSON.stringify({ date: TODAY }) });
  A.freeze = () => { U.frozen = !U.frozen; L.tap(); L.toast(U.frozen ? '🔒 Je pas is geblokkeerd — betalingen worden geweigerd' : '🔓 Je pas is weer actief'); L.render(true); };

  /* overboeken tussen eigen rekeningen */
  A.transfer = () => { U.xf = { from: (S.data.accounts.find(a => a.type === 'payment') || {}).id, to: (S.data.accounts.find(a => a.type === 'savings') || {}).id, amt: 100 }; L.openSheet(xfHTML); };
  function xfHTML() {
    const u = U.xf; const opts = S.data.accounts.filter(a => ['payment', 'external', 'savings'].includes(a.type)); const o = id => opts.map(a => `<option value="${a.id}" ${a.id === id ? 'selected' : ''}>${esc(a.name)} · ${eur0(L.balanceOf(a))}</option>`).join('');
    return `<div class="sh2"><h2>Geld overboeken</h2><p class="mut">Tussen je eigen rekeningen, direct.</p></div><div class="form2"><label>Van</label><select class="txt" data-in="xfFrom">${o(u.from)}</select><label>Naar</label><select class="txt" data-in="xfTo">${o(u.to)}</select><label>Bedrag <b id="xf-a">${eur0(u.amt)}</b></label><input type="range" min="10" max="3000" step="10" value="${u.amt}" data-in="xfAmt"></div><button class="btn block big" data-a="xfGo">Overboeken</button>`;
  }
  IN.xfFrom = v => { U.xf.from = v; }; IN.xfTo = v => { U.xf.to = v; }; IN.xfAmt = v => { U.xf.amt = +v; $('#xf-a').textContent = eur0(+v); };
  A.xfGo = () => { const u = U.xf; if (u.from === u.to) { L.toast('Kies twee verschillende rekeningen'); return; } S.data.tx.unshift({ id: 'xa' + Date.now(), d: TODAY, a: -u.amt, m: 'xfer', acc: u.from, cat: 'interne', transfer: true, note: 'Overboeking', geo: null, tags: [] }, { id: 'xb' + Date.now(), d: TODAY, a: u.amt, m: 'xfer', acc: u.to, cat: 'interne', transfer: true, note: 'Overboeking', geo: null, tags: [] }); L.closeSheet(); L.confetti(40); L.toast(`✅ ${eur0(u.amt)} overgeboekt`); L.render(true); L.pushCheck(); };

  /* ================================================================
     Gestures: swipe tussen schermen + omlaag slepen = Vraag Lumo
     ================================================================ */
  L.pager = () => { const g = S.cfg.group; return g === 'young' ? ['bank', 'home', 'spend', 'upcoming', 'goals', 'discover'] : g === 'family' ? ['bank', 'home', 'spend', 'upcoming', 'wealth', 'more'] : ['home', 'upcoming', 'spend', 'goals', 'help']; };
  L.swipe = dir => { const o = L.pager(); const i = o.indexOf(S.route); if (i < 0) return; const n = o[i + dir]; if (n) { L.tap(); L.go(n, { dir: dir > 0 ? 'l' : 'r' }); } else { const v = $('#view'); v.classList.remove('bump'); void v.offsetWidth; v.classList.add('bump'); } };
  function gestures() {
    const v = $('#view'); const pull = $('#pull'); let sx = 0, sy = 0, dx = 0, dy = 0, mode = null, ign = false, on = false;
    const IGN = '.hscroll,.nudges,.chips.scroll,.bars,input,select,.spark,.mrow2,.banks,.fcard,.cgrid';
    v.addEventListener('touchstart', e => { if (L.sheets.length || $('#story') || !S.cfg) { on = false; return; } on = true; const t = e.touches[0]; sx = t.clientX; sy = t.clientY; dx = dy = 0; mode = null; ign = !!e.target.closest(IGN); }, { passive: true });
    v.addEventListener('touchmove', e => {
      if (!on) return; const t = e.touches[0]; dx = t.clientX - sx; dy = t.clientY - sy;
      if (!mode && (Math.abs(dx) > 12 || Math.abs(dy) > 12)) mode = Math.abs(dx) > Math.abs(dy) * 1.5 ? (ign ? 'none' : 'x') : (dy > 0 && v.scrollTop <= 0 ? 'pull' : 'none');
      if (mode === 'pull') { e.preventDefault(); const p = Math.min(dy * 0.55, 150); v.style.transition = 'none'; v.style.transform = `translateY(${p}px)`; pull.style.opacity = Math.min(1, dy / 90); pull.classList.toggle('ready', dy > 100); pull.querySelector('b').textContent = dy > 100 ? 'Laat los voor je vragen ✨' : 'Sleep door voor Vraag Lumo'; }
      else if (mode === 'x') { v.style.transition = 'none'; v.style.transform = `translateX(${dx * 0.35}px)`; v.style.opacity = 1 - Math.min(0.35, Math.abs(dx) / 500); }
    }, { passive: false });
    const end = () => { if (!on) return; on = false; const m = mode; mode = null; v.style.transition = 'transform .35s cubic-bezier(.2,.9,.3,1), opacity .3s'; v.style.transform = ''; v.style.opacity = ''; pull.style.opacity = 0; pull.classList.remove('ready'); if (m === 'pull' && dy > 100) A.ask(); else if (m === 'x' && Math.abs(dx) > 70) L.swipe(dx < 0 ? 1 : -1); };
    v.addEventListener('touchend', end); v.addEventListener('touchcancel', end);
    document.addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '') || L.sheets.length || $('#story')) return; if (e.key === 'ArrowRight') L.swipe(1); if (e.key === 'ArrowLeft') L.swipe(-1); if (e.key === 'ArrowDown' && v.scrollTop <= 0 && e.altKey) A.ask(); });
  }
  const init4 = () => { gestures(); badge(); }; if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', init4); else init4();
  L.badge = badge;
})();
