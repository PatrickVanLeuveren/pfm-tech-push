/* Lumo — meebewegend spaardoel: potdetail met slimme inleg, storten/opnemen met preview, notificaties, nieuw potje */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, ic } = L; const { addD, diffD, pD, TODAY, addM } = L.dt;
  const A = L.A, V = L.V, U = L.U, IN = L.IN; const api = L.api; const M = L.M; const G = L.GoalCalc;
  const $ = (s, r) => (r || document).querySelector(s); const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const E = eur0; const yr = d => L.dshort(d) + ' ' + pD(d).getFullYear();
  const cashAccs = () => S.data.accounts.filter(a => a.type === 'payment' || a.type === 'external');
  const pot = () => S.pots.find(x => x.id === U.potId);
  const defDay = () => { const p = S.cfg.payday || 1; return p >= 28 ? 1 : p + 1; };
  const senior = () => S.cfg.group === 'senior';
  const you = (a, b) => senior() ? a : b; // u / je

  /* ---------- gedeelde bouwstenen ---------- */
  const AFF = { green: ['Past ruim', '✓'], orange: ['Krap', '!'], red: ['Niet betaalbaar', '✕'] };
  L.affText = aff => {
    if (!aff || aff.none) return '';
    const d = pD(aff.date).getDate();
    if (aff.level === 'green') return `${you('Op', 'Op')} ${L.dshort(aff.date)} staat er naar verwachting ${E(aff.balance)} op ${aff.accName}. Na de inleg blijft er ruim genoeg over.`;
    if (aff.level === 'orange') return `${you('Uw', 'Je')} saldo op de ${d}e is naar verwachting ${E(aff.balance)}. Na de inleg blijft er maar ${E(Math.max(0, aff.margin))} over tot de volgende inkomsten.`;
    return `${you('Uw', 'Je')} saldo op de ${d}e is naar verwachting ${E(aff.balance)}${aff.margin < 0 ? ` — er komt ${E(-aff.margin)} tekort` : ''}.`;
  };
  L.affHTML = (aff, o) => { o = o || {}; if (!aff || aff.none) return ''; const [lbl, sym] = AFF[aff.level]; return `<div class="aff ${aff.level}${o.sm ? ' sm' : ''}"><span class="ad">${sym}</span><div><b>${lbl}${o.amount ? ' · ' + E(aff.amount) + ' op ' + L.dshort(aff.date) : ''}</b><small>${esc(L.affText(aff))}</small></div></div>`; };
  const fixesHTML = (fx, gid) => fx.length ? `<div class="fixes"><h4>${ic('spark', 14)} Zo los ${you('u', 'je')} het op</h4>${fx.map(f => `<button class="fix" data-a="${f.a}" data-id="${gid}" ${f.fix ? `data-fix='${JSON.stringify(f.fix)}'` : ''} ${f.amt ? `data-amt="${f.amt}"` : ''}><span class="fe">${f.icon}</span><span class="fm"><b>${esc(f.t)}</b><small>${esc(f.d)}</small></span>${ic('chev', 16)}</button>`).join('')}</div>` : '';
  const sharedHTML = (accId, amount) => {
    const sh = L.accShared(accId); if (!sh) return ''; const parts = G.split(amount, sh);
    return `<div class="shared"><div class="shh">${ic('user', 14)} Gedeelde rekening · beiden dragen bij</div>${parts.map(p => `<div class="shp"><span class="sav" style="background:${p.c}">${esc(p.n[0])}</span><span class="shm"><b>${esc(p.n)}</b><small>${esc(p.how)}</small></span><span class="sha">${E(p.amount)}<small>${Math.round(p.share * 100)}%</small></span></div>`).join('')}</div>`;
  };
  const HK = { create: '🌱', deposit: '💶', withdraw: '💸', recalc: '🔁', target: '🎯', date: '🗓️', day: '📆', source: '🏦', toggle: '🔄', inlay: '✏️' };
  function histRow(h, g) {
    const t = { create: h.note || 'Potje aangemaakt', deposit: 'Extra storting van ' + E(h.amt), withdraw: E(h.amt) + ' opgenomen', recalc: 'Inleg herberekend', target: 'Doelbedrag aangepast', date: 'Doeldatum aangepast', day: 'Andere overboekdag', source: 'Andere bronrekening', toggle: g.adaptive ? 'Meebewegend aangezet' : 'Vaste inleg ingesteld', inlay: 'Vaste inleg aangepast' }[h.kind] || h.kind;
    const why = { deposit: 'Inleg daalt doordat er al meer in zit', withdraw: 'Inleg stijgt om toch op tijd klaar te zijn', recalc: 'Kleine afronding verrekend', target: 'Nieuw doel: ' + E(g.target), date: 'Klaar op ' + yr(g.date), day: 'Nu op de ' + g.day + 'e', source: 'Van ' + ((L.accById(g.from) || {}).name || '') }[h.kind];
    const sub = [L.dgroup(h.d), h.kind === 'deposit' || h.kind === 'withdraw' ? h.note : null, h.kind !== 'create' ? why : null].filter(Boolean).join(' · ');
    const ch = h.from != null && h.to != null && Math.round(h.from) !== Math.round(h.to) ? `<span class="hchg ${h.to < h.from ? 'down' : 'up'}"><s>${E(h.from)}</s> → <b>${E(h.to)}</b></span>` : h.to != null && h.kind === 'create' ? `<span class="hchg"><b>${E(h.to)}</b><small>/mnd</small></span>` : '';
    return `<div class="hrow"><span class="hi2">${HK[h.kind] || '•'}</span><span class="hm"><b>${esc(t)}</b><small>${esc(sub)}</small></span>${ch}</div>`;
  }

  /* groeiend potje: na elke overboeking het verwachte saldo t.o.v. het doel */
  function track(g, pl) {
    let cum = g.current; const n = pl.dates.length; const show = n > 14 ? Math.ceil(n / 14) : 1;
    return `<div class="smtrack" aria-hidden="true"><i class="now" style="--h:${Math.max(.08, g.current / g.target)}"><u></u><s>nu</s></i>${pl.dates.map((x, i) => { cum += x.amount; return `<i class="${i === 0 ? 'first' : ''}" style="--h:${Math.min(1, cum / g.target)};--i:${i}"><u></u><s>${i % show === 0 || i === n - 1 ? L.MON[pD(x.date).getMonth()] : '&nbsp;'}</s></i>`; }).join('')}</div>`;
  }

  /* ================================================================
     Potdetail
     ================================================================ */
  A.openPot = d => {
    const same = U.potId === d.id && L.sheets.length && $('.potd2', L.sheets[L.sheets.length - 1].body);
    U.potId = d.id; U.potMove = null; U.potEdit = null; U.potInlay = null;
    if (same) { L.refreshSheet(); return; }
    L.openSheet(potHTML, { full: true, cls: 'potsheet', onClose: () => { U.potMove = null; U.potEdit = null; } });
  };
  function potHTML() {
    const g = pot(); if (!g) return '<p class="empty">Dit potje bestaat niet meer</p>';
    const st = L.goalStatus(g); const pl = st.plan; const acc = L.accById(g.from) || {};
    const chip = g.adaptive ? (pl.status === 'done' ? '<span class="pill cert">Doel bereikt 🎉</span>' : st.onTrack ? '<span class="pill cert">Op koers</span>' : '<span class="pill warn">Actie nodig</span>') : (st.onTrack ? '<span class="pill cert">Op koers</span>' : '<span class="pill warn">Loopt achter</span>');
    let main = '';
    if (g.adaptive) {
      const aff = pl.status === 'ok' ? api.LifeGoal({ action: 'afford', id: g.id, amount: pl.next.amount }) : null;
      const fx = aff && aff.level !== 'green' ? L.potFixes(g, aff) : [];
      const smart = pl.status === 'ok' ? `<section class="card smart">
<div class="smh"><span>${ic('repeat', 15)} Slimme inleg</span><span class="pill ac">rekent mee</span></div>
<div class="smamt"><b data-count="${pl.next.amount}" data-fmt="eur" data-dec="0">${E(pl.next.amount)}</b><span>per maand</span></div>
<div class="smsub">op de <b>${g.day}e</b> van ${esc(acc.name || '')}${acc.shared ? ' <span class="pill">gedeeld</span>' : ''}</div>
<div class="smgrid"><div><small>Volgende</small><b>${L.dshort(pl.next.date)}</b><em>${E(pl.next.amount)}</em></div><div><small>Nog te gaan</small><b>${pl.n}× </b><em>${E(pl.remaining)}</em></div><div><small>Laatste</small><b>${L.dshort(pl.doneDate)}</b><em>${E(pl.last)}</em></div></div>
${track(g, pl)}
${sharedHTML(g.from, pl.next.amount)}
${L.affHTML(aff)}${fixesHTML(fx, g.id)}</section>`
        : pl.status === 'done' ? `<section class="card smart done"><div class="smh"><span>${ic('check', 15)} Doel bereikt</span></div><p class="mut">Er gaat niets meer automatisch naar dit potje. ${you('Uw', 'Je')} doel van ${E(g.target)} is gehaald${g.current > g.target ? ` (zelfs ${E(g.current - g.target)} extra)` : ''}.</p></section>`
        : `<section class="card smart warnc"><div class="smh"><span>⏰ ${pl.status === 'overdue' ? 'Doeldatum verstreken' : 'Doeldatum vóór de volgende overboeking'}</span></div><div class="smamt"><b>${E(pl.catchUp)}</b><span>inhaalbedrag</span></div><p class="mut sm">${pl.status === 'overdue' ? `De doeldatum (${yr(g.date)}) is voorbij` : `Vóór ${yr(g.date)} komt er geen overboeking op de ${g.day}e meer`}. Stort het verschil eenmalig bij, of kies een latere datum — dan rekent Lumo de inleg opnieuw uit.</p><div class="btnrow"><button class="btn sm" data-a="potDepositOpen" data-id="${g.id}" data-amt="${Math.ceil(pl.catchUp)}">Stort ${E(pl.catchUp)}</button><button class="btn sm ghost" data-a="potFix" data-id="${g.id}" data-fix='${JSON.stringify({ date: addM(TODAY, 3, pD(g.date).getDate()) })}'>3 maanden later</button></div></section>`;
      main = smart + moveBlock(g) + editBlock(g);
    } else {
      const sim = U.potInlay != null ? U.potInlay : g.inlay; const ck = api.LifeGoal({ action: 'check', target: g.target, initial: g.current, inlay: sim, date: g.date });
      main = `<section class="card smart fixed"><div class="smh"><span>${ic('lock', 15)} Vaste inleg</span><span class="pill">handmatig</span></div><div id="pot-res">${potVerdict(g, sim)}</div><div class="form2"><label>Maandelijkse inleg <b id="pi-v">${E(sim)}</b></label><input type="range" min="0" max="${Math.max(800, Math.ceil(ck.required * 1.5 / 50) * 50)}" step="5" value="${sim}" data-in="potInlay"></div><button class="btn block" data-a="potSave">Inleg opslaan</button><p class="mut sm">Tip: zet <b>Meebewegend</b> aan, dan rekent Lumo elke maand uit wat er nodig is.</p></section>` + moveBlock(g);
    }
    const hist = (g.history || []).slice(0, 8);
    return `<div class="potd2"><div class="phead"><div class="pbig">${L.ring(st.pct, { size: 132, th: 12, c1: g.c, c2: g.c, id: 'pb' })}<em>${g.i}</em></div><h2>${esc(g.n)}</h2><p class="mut"><b>${E(g.current)}</b> van ${E(g.target)} · doel ${yr(g.date)}</p>${chip}</div>
<label class="card trow mbtog"><span class="te">🔄</span><span class="tm"><b>Meebewegend</b><small>${g.adaptive ? 'De inleg past zich automatisch aan als ' + you('u', 'je') + ' stort of opneemt' : 'Uit: elke maand hetzelfde bedrag'}</small></span><span class="sw"><input type="checkbox" ${g.adaptive ? 'checked' : ''} data-a="potToggle" data-id="${g.id}" aria-label="Meebewegend"><i></i></span></label>
${main}
${hist.length ? `<div class="sechead"><h3>Aanpassingen</h3><small class="mut">${g.history.length}×</small></div><div class="card hist">${hist.map(h => histRow(h, g)).join('')}</div>` : ''}
${g.adaptive && pl.status === 'ok' ? `<section class="card demo"><b>🎬 Demo in 1 minuut</b><small>Zie hoe de inleg meebeweegt, inclusief pushbericht.</small><div class="btnrow"><button class="btn sm" data-a="potDemo" data-id="${g.id}" data-k="deposit">Doe een extra storting</button><button class="btn sm ghost" data-a="potDemo" data-id="${g.id}" data-k="withdraw">Neem geld op</button></div></section>` : ''}
<button class="btn ghost danger block" data-a="potDelete" data-id="${g.id}">${ic('trash', 16)} Potje verwijderen</button></div>`;
  }
  function potVerdict(g, sim) { const ck = api.LifeGoal({ action: 'check', target: g.target, initial: g.current, inlay: sim, date: g.date }); return `<div class="verdict ${ck.feasible ? 'yes' : 'no'} sm"><span class="vi">${ck.feasible ? '✅' : '⚠️'}</span><div><b>${ck.feasible ? 'Op koers' : 'Loopt achter'}</b><p>Met ${E(sim)}/mnd verwacht ${you('u', 'je')} ${E(ck.projected)} op de doeldatum${ck.feasible ? '' : ` — ${E(ck.gap)} tekort. Nodig: ${E(ck.required)}/mnd.`}</p></div></div>`; }
  IN.potInlay = v => { U.potInlay = +v; const g = pot(); $('#pi-v').textContent = E(+v); $('#pot-res').innerHTML = potVerdict(g, +v); };
  A.potSave = () => { const g = pot(); if (U.potInlay != null) api.LifeGoal({ action: 'update', id: g.id, patch: { inlay: U.potInlay } }); U.potInlay = null; L.toast('Inleg bijgewerkt — de agenda is aangepast'); L.refreshSheet(); L.render(true); };
  A.potDelete = d => { api.LifeGoal({ action: 'remove', id: d.id }); L.closeSheet(); L.toast('Potje verwijderd'); L.render(); };
  A.potToggle = (d, el) => { const g = S.pots.find(x => x.id === d.id); const r = api.LifeGoal({ action: 'update', id: d.id, patch: { adaptive: el.checked } }); L.tap(); L.toast(el.checked ? `🔄 Meebewegend aan — inleg nu ${E(r.to)} per maand` : '🔒 Vaste inleg van ' + E(g.inlay) + ' per maand'); L.refreshSheet(); L.render(true); };

  /* ---------- storten / opnemen met preview ---------- */
  function moveBlock(g) {
    const mv = U.potMove;
    if (!mv) return `<div class="btnrow mv"><button class="btn" data-a="potDepositOpen" data-id="${g.id}">${ic('plus', 18)} Extra storten</button><button class="btn ghost" data-a="potWithdrawOpen" data-id="${g.id}" ${g.current <= 0 ? 'disabled' : ''}>Opnemen</button></div>`;
    const dep = mv.kind === 'deposit'; const acc = L.accById(g.from) || {}; const quick = dep ? [50, 100, 250, 500] : [50, 100, 150, 250].filter(x => x <= g.current);
    return `<section class="card move ${dep ? 'dep' : 'wd'}"><div class="mvh"><b>${dep ? 'Extra storten in ' + esc(g.n) : 'Opnemen uit ' + esc(g.n)}</b><button class="ib sm" data-a="potMoveCancel" aria-label="Annuleren">${ic('x', 16)}</button></div>
<div class="amtin"><span>€</span><input id="mv-amt" type="number" inputmode="decimal" min="1" step="1" value="${mv.amt || ''}" placeholder="0" data-in="potMoveAmt" aria-label="Bedrag"></div>
<div class="chips">${quick.map(q => `<button class="chip${+mv.amt === q ? ' on' : ''}" data-a="potMoveQuick" data-amt="${q}">${E(q)}</button>`).join('')}${!dep && g.current > 0 ? `<button class="chip" data-a="potMoveQuick" data-amt="${Math.floor(g.current)}">Alles (${E(g.current)})</button>` : ''}</div>
<small class="mut">${dep ? 'Van ' : 'Naar '}${esc(acc.name || '')} · ${dep ? 'saldo' : 'nu'} ${E(L.balanceOf(acc))}</small>
<div id="mv-prev">${movePreview(g, mv)}</div>
<button class="btn block big" data-a="potMoveGo" id="mv-go" ${+mv.amt > 0 ? '' : 'disabled'}>${dep ? 'Stort' : 'Neem op'} ${+mv.amt > 0 ? E(+mv.amt) : ''}</button></section>`;
  }
  function movePreview(g, mv) {
    const amt = +mv.amt || 0; if (!amt) return `<p class="mut sm prevh">Vul een bedrag in — ${you('u', 'je')} ziet meteen wat er met ${you('uw', 'je')} inleg gebeurt.</p>`;
    const dep = mv.kind === 'deposit'; const acc = L.accById(g.from) || {};
    if (!dep && amt > g.current + 0.001) return `<div class="verdict no sm"><span class="vi">⚠️</span><div><b>Er zit ${E(g.current)} in dit potje</b><p>${you('U', 'Je')} kunt niet meer opnemen dan dat.</p></div></div>`;
    if (dep && amt > L.balanceOf(acc)) return `<div class="verdict no sm"><span class="vi">⚠️</span><div><b>Niet genoeg saldo</b><p>Op ${esc(acc.name)} staat ${E(L.balanceOf(acc))}.</p></div></div>`;
    if (!g.adaptive) return `<div class="verdict yes sm"><span class="vi">${dep ? '⬆️' : '⬇️'}</span><div><b>${dep ? 'Potje groeit naar ' + E(g.current + amt) : 'Potje daalt naar ' + E(g.current - amt)}</b><p>Vaste inleg blijft ${E(g.inlay)} per maand.</p></div></div>`;
    const pv = api.LifeGoal({ action: 'plan', id: g.id, change: dep ? amt : -amt }); const a = pv.after; const same = a.status === 'ok' && pv.before.doneDate === a.doneDate;
    let head, body, cls;
    if (a.status === 'done') { head = dep ? 'Doel bereikt na deze storting 🎉' : 'Doel blijft bereikt'; body = 'Er hoeft niets meer automatisch naar dit potje.'; cls = 'yes'; }
    else if (dep) { head = `${you('Uw', 'Je')} inleg daalt naar ${E(a.amount)}`; body = `Nu ${E(pv.from)} per maand — ${same ? 'klaar op dezelfde datum (' + yr(a.doneDate) + ')' : 'klaar op ' + yr(a.doneDate)}.`; cls = 'yes'; }
    else { head = `${you('Uw', 'Je')} inleg stijgt naar ${E(a.amount)}`; body = `Nu ${E(pv.from)} per maand — zo ${you('bent u', 'ben je')} toch op tijd klaar (${yr(a.doneDate || g.date)}).`; cls = 'near'; }
    let extra = '';
    if (dep) { const sts = L.safeToSpend(); extra = `<p class="mut sm prevx">${ic('info', 13)} Daarna nog ${E(Math.max(0, sts.safe - amt))} vrij te besteden tot ${L.dshort(sts.nextPay)}.</p>`; }
    else if (a.status === 'ok') { const af = L.potAfford(g, a.next.amount, { current: g.current - amt, plan: a, quiet: true }); extra = L.affHTML(af, { sm: 1, amount: 1 }); }
    return `<div class="verdict ${cls} sm prevv"><span class="vi">${dep ? '📉' : '📈'}</span><div><b>${head}</b><p>${body}</p></div></div>${extra}`;
  }
  const openMove = (kind, d) => {
    const g = S.pots.find(x => x.id === (d.id || U.potId)); if (!g) return;
    const open = U.potId === g.id && L.sheets.length && $('.potd2', L.sheets[L.sheets.length - 1].body);
    U.potId = g.id; U.potMove = { kind, amt: d.amt ? +d.amt : '' };
    if (open) L.refreshSheet(); else L.openSheet(potHTML, { full: true, cls: 'potsheet', onClose: () => { U.potMove = null; U.potEdit = null; } });
    setTimeout(() => { const s = L.sheets[L.sheets.length - 1]; const el = $('.move', s && s.body); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, 120);
  };
  A.potDepositOpen = d => openMove('deposit', d || {}); A.potWithdrawOpen = d => openMove('withdraw', d || {});
  A.potMoveCancel = () => { U.potMove = null; L.refreshSheet(); };
  A.potMoveQuick = d => { U.potMove.amt = +d.amt; const i = $('#mv-amt'); if (i) i.value = d.amt; IN.potMoveAmt(d.amt); };
  IN.potMoveAmt = v => { U.potMove.amt = Math.max(0, Math.round(+String(v).replace(',', '.') || 0)); const g = pot(); $('#mv-prev').innerHTML = movePreview(g, U.potMove); const b = $('#mv-go'); const amt = U.potMove.amt; const bad = !amt || (U.potMove.kind === 'withdraw' && amt > g.current + 0.001) || (U.potMove.kind === 'deposit' && amt > L.balanceOf(L.accById(g.from))); b.disabled = bad; b.textContent = (U.potMove.kind === 'deposit' ? 'Stort ' : 'Neem op ') + (amt ? E(amt) : ''); $$('.move .chip').forEach(c => c.classList.toggle('on', +c.dataset.amt === amt)); };
  A.potMoveGo = () => { const g = pot(); const mv = U.potMove; if (!g || !mv || !(+mv.amt > 0)) return; doMove(g, mv.kind, +mv.amt); };
  function doMove(g, kind, amt, note) {
    const r = api.LifeGoal({ action: kind, id: g.id, amount: amt, note }); if (!r) return;
    U.potMove = null; L.tap(); if (kind === 'deposit') L.confetti(50);
    L.refreshSheet(); L.render(true);
    if (g.adaptive) setTimeout(() => L.potNotify(g, r, { kind, amt: r.amt }), 380); else L.toast(kind === 'deposit' ? `💶 ${E(amt)} gestort in ${g.n}` : `${E(amt)} opgenomen uit ${g.n}`);
  }
  A.potDemo = d => { const g = S.pots.find(x => x.id === d.id); if (!g) return; const dep = d.k === 'deposit'; const amt = dep ? (g.target - g.current > 1500 ? 300 : Math.max(25, Math.round((g.target - g.current) * 0.2 / 5) * 5)) : Math.min(150, Math.floor(g.current)); if (!amt) return; doMove(g, dep ? 'deposit' : 'withdraw', amt, dep ? 'Demo: extra storting' : 'Demo: opname'); };
  /* vanaf het potjes-scherm: open het potje en speel de demo af */
  A.potDemoGo = d => { const g = S.pots.find(x => x.adaptive && L.goalStatus(x).plan.status === 'ok'); if (!g) return; L.closeAllSheets(); A.pushClose && A.pushClose(); A.openPot({ id: g.id }); setTimeout(() => A.potDemo({ id: g.id, k: d.k }), 650); };

  /* ---------- doel, termijn, dag en bron aanpassen ---------- */
  function editBlock(g) {
    const e = U.potEdit;
    if (!e) return `<button class="card trow edrow" data-a="potEditOpen"><span class="te">⚙️</span><span class="tm"><b>Doel, termijn & overboekdag</b><small>${E(g.target)} · ${yr(g.date)} · de ${g.day}e · ${esc((L.accById(g.from) || {}).name || '')}</small></span>${ic('chev', 18)}</button>`;
    const months = Math.max(1, Math.round(diffD(e.date, TODAY) / 30.44));
    return `<section class="card edit"><div class="mvh"><b>Doel aanpassen</b><button class="ib sm" data-a="potEditCancel" aria-label="Sluiten">${ic('x', 16)}</button></div><div class="form2">
<label>Doelbedrag <b id="ed-t">${E(e.target)}</b></label><input type="range" min="${Math.max(100, Math.ceil(g.current / 50) * 50)}" max="${Math.max(25000, g.target * 2)}" step="50" value="${e.target}" data-in="edTarget">
<label>Doeldatum <b id="ed-d">${yr(e.date)}</b></label><input type="range" min="1" max="60" value="${months}" data-in="edMonths">
<label>Overboeken op de <b id="ed-day">${e.day}e</b></label>${dayPicker(e.day, 'edDay')}
<label>Vanaf rekening</label>${srcPicker(e.from, 'edFrom')}</div><div id="ed-prev">${editPreview(g, e)}</div><button class="btn block big" data-a="potEditSave">Opslaan</button></section>`;
  }
  const dayPicker = (day, act) => { const pd = defDay(); return `<div class="days" role="listbox">${Array.from({ length: 31 }, (_, i) => i + 1).map(d => `<button class="dch${d === day ? ' on' : ''}${d === pd ? ' pay' : ''}" data-a="${act}" data-id="${d}" aria-label="De ${d}e">${d}${d === pd ? '<i>na salaris</i>' : d > 28 ? '<i>of laatste</i>' : ''}</button>`).join('')}</div>`; };
  const srcPicker = (from, act) => `<div class="srcs">${cashAccs().map(a => `<button class="src${a.id === from ? ' on' : ''}" data-a="${act}" data-id="${a.id}"><span class="bk" style="background:${a.color || 'var(--ac)'}">${a.shared ? '🤝' : esc(a.bank[0])}</span><span><b>${esc(a.name)}</b><small>${a.shared ? 'Gedeeld · ' + a.shared.map(x => x.n).join(' & ') : E(L.balanceOf(a))}</small></span></button>`).join('')}</div>`;
  L.dayPicker = dayPicker; L.srcPicker = srcPicker;
  function editPreview(g, e) {
    const p = L.potPlan(g, { target: e.target, until: e.date, day: e.day }); const tmp = Object.assign({}, g, { target: e.target, date: e.date, day: e.day, from: e.from });
    if (p.status !== 'ok') return `<div class="verdict near sm"><span class="vi">⏰</span><div><b>${p.status === 'done' ? 'Doel is al bereikt' : 'Geen overboekmoment meer vóór de doeldatum'}</b><p>${p.status === 'done' ? 'Er hoeft niets meer automatisch naar dit potje.' : 'Kies een latere datum of een eerdere dag.'}</p></div></div>`;
    const af = L.potAfford(tmp, p.next.amount, { plan: p, from: e.from, quiet: true }); const diff = p.amount - g.inlay;
    return `<div class="verdict ${diff > 0 ? 'near' : 'yes'} sm"><span class="vi">${diff > 0 ? '📈' : diff < 0 ? '📉' : '＝'}</span><div><b>Inleg wordt ${E(p.amount)} per maand</b><p>${p.n} overboekingen op de ${e.day}e, laatste ${L.dshort(p.doneDate)}${diff ? ` (nu ${E(g.inlay)})` : ''}.</p></div></div>${L.affHTML(af, { sm: 1 })}`;
  }
  const edUpd = () => { const g = pot(); const el = $('#ed-prev'); if (el) el.innerHTML = editPreview(g, U.potEdit); };
  A.potEditOpen = () => { const g = pot(); U.potEdit = { target: g.target, date: g.date, day: g.day, from: g.from }; L.refreshSheet(); L.centerPicks($('.edit')); setTimeout(() => { const el = $('.edit'); el && el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 80); };
  A.potEditCancel = () => { U.potEdit = null; L.refreshSheet(); };
  IN.edTarget = v => { U.potEdit.target = +v; $('#ed-t').textContent = E(+v); edUpd(); };
  IN.edMonths = v => { U.potEdit.date = addM(TODAY, +v, pD(pot().date).getDate()); $('#ed-d').textContent = yr(U.potEdit.date); edUpd(); };
  A.edDay = d => { U.potEdit.day = +d.id; $('#ed-day').textContent = d.id + 'e'; $$('.edit .dch').forEach(b => b.classList.toggle('on', b.dataset.id === d.id)); edUpd(); };
  A.edFrom = d => { U.potEdit.from = d.id; $$('.edit .src').forEach(b => b.classList.toggle('on', b.dataset.id === d.id)); edUpd(); };
  A.potEditSave = () => { const g = pot(); const e = U.potEdit; const before = g.inlay; const patch = {}; ['target', 'date', 'day', 'from'].forEach(k => { if (e[k] !== g[k]) patch[k] = e[k]; }); U.potEdit = null; if (!Object.keys(patch).length) { L.refreshSheet(); return; } const r = api.LifeGoal({ action: 'update', id: g.id, patch }); L.refreshSheet(); L.render(true); L.potNotify(g, Object.assign(r, { from: before }), { kind: r.kind }); };
  A.potFix = d => { const g = S.pots.find(x => x.id === (d.id || U.potId)); if (!g) return; const fix = JSON.parse(d.fix || '{}'); const before = g.inlay; const r = api.LifeGoal({ action: 'update', id: g.id, patch: fix, note: 'Oplossing gekozen' }); U.potId = g.id; L.tap(); if (L.sheets.length && $('.potd2', L.sheets[L.sheets.length - 1].body)) L.refreshSheet(); else A.openPot({ id: g.id }); L.render(true); L.potNotify(g, Object.assign(r, { from: before }), { kind: r.kind }); };
  A.potPartner = d => { const g = S.pots.find(x => x.id === (d.id || U.potId)); const sh = L.accShared(g.from); const who = sh[sh.length - 1]; const pl = L.potPlan(g); const date = pl.next ? addD(pl.next.date, -2) : addD(TODAY, 3); S.expected.push({ id: 'e' + (++S.seq), label: who.n + ' — extra bijdrage ' + g.n, m: (M[who.n.toLowerCase()] ? who.n.toLowerCase() : 'peter'), a: +d.amt, date: date < TODAY ? TODAY : date, include: true, status: 'open', note: 'Verzoek via de gezamenlijke rekening', acc: g.from }); L.tap(); L.confetti(40); L.toast(`🤝 Verzoek verstuurd: ${who.n} zet ${E(+d.amt)} extra op de gezamenlijke rekening`); L.refreshSheet(); L.render(true); };

  /* ---------- notificatie bij elke wijziging van de inleg ---------- */
  L.potNotify = function (g, r, why) {
    if (!g.adaptive || r.from == null) return;
    const pl = L.potPlan(g); const from = Math.round(r.from), to = Math.round(g.inlay);
    if (from === to && pl.status === 'ok') { L.toast(`Inleg ${g.n} blijft ${E(to)} per maand`); return; }
    const up = to > from; const aff = pl.status === 'ok' ? api.LifeGoal({ action: 'afford', id: g.id, amount: pl.next.amount }) : null;
    const reason = why.reason || { deposit: `door ${you('uw', 'je')} extra storting van ${E(why.amt)}`, withdraw: `omdat ${you('u', 'je')} ${E(why.amt)} ${you('hebt', 'hebt')} opgenomen`, target: `omdat ${you('uw', 'je')} doel nu ${E(g.target)} is`, date: `omdat ${you('uw', 'je')} doeldatum nu ${yr(g.date)} is`, day: `door de nieuwe overboekdag (de ${g.day}e)`, source: `door de nieuwe bronrekening`, toggle: 'nu meebewegend aan staat' }[why.kind] || 'door de herberekening';
    const title = pl.status === 'done' ? `🎉 ${g.n} is vol!` : `${up ? '📈' : '📉'} ${you('Uw', 'Je')} inleg voor ${g.n} ${up ? 'stijgt' : 'daalt'}`;
    const body = (pl.status === 'done' ? `${you('U', 'Je')} hebt ${E(g.target)} bij elkaar. De automatische inleg stopt.` : `Van ${E(from)} naar ${E(to)} ${reason}.${pl.status === 'ok' ? ` Volgende overboeking: ${L.dshort(pl.next.date)}${!up ? `, klaar op dezelfde datum` : ''}.` : ''}`) + (why.extra || '');
    const actions = [{ label: aff && aff.level !== 'green' ? 'Bekijk oplossingen' : 'Bekijk potje', a: 'openPot', id: g.id }];
    L.notify({ id: 'pot-' + g.id + '-' + Date.now(), kind: 'goal', dir: up ? 'up' : 'down', icon: g.i, title, body, afford: aff && !aff.none ? { level: aff.level, label: AFF[aff.level][0], text: L.affText(aff) } : null, actions });
  };

  /* ================================================================
     Nieuw potje (standaard meebewegend)
     ================================================================ */
  A.newPot = () => { U.newpot = { n: '', i: '🎯', target: 1500, months: 10, initial: 0, inlay: 100, adaptive: true, day: defDay(), from: (cashAccs().find(a => a.shared) || cashAccs()[0]).id }; if (S.cfg.id !== 'marieke') U.newpot.from = cashAccs()[0].id; L.openSheet(newPotHTML, { full: true }); };
  function newPotHTML() {
    const u = U.newpot; const em = ['🎯', '🌴', '🚲', '🏠', '🎓', '🎁', '🐶', '🎸', '💍', '🚗', '🛟', '📷'];
    return `<div class="sh2"><h2>Nieuw potje</h2><p class="mut">Een potje hoort bij ${you('uw', 'je')} spaarrekening, met een doel en een datum.</p></div><div class="form2">
<label>Naam</label><input class="txt" id="np-n" placeholder="Bijv. Eerste huis" value="${esc(u.n)}" data-in="npName"><label>Icoon</label><div class="emoji">${em.map(e => `<button class="${u.i === e ? 'on' : ''}" data-a="npIcon" data-id="${e}">${e}</button>`).join('')}</div>
<label>Doelbedrag <b id="np-t">${E(u.target)}</b></label><input type="range" min="100" max="25000" step="100" value="${u.target}" data-in="npTarget">
<label>Doeldatum <b id="np-m">${npDateLbl(u.months)}</b></label><input type="range" min="1" max="60" value="${u.months}" data-in="npMonths">
<label>Startbedrag <b id="np-i">${E(u.initial)}</b></label><input type="range" min="0" max="5000" step="50" value="${u.initial}" data-in="npInit"></div>
<label class="card trow mbtog"><span class="te">🔄</span><span class="tm"><b>Meebewegend</b><small>Lumo rekent elke maand uit wat er nodig is</small></span><span class="sw"><input type="checkbox" ${u.adaptive ? 'checked' : ''} data-a="npAdaptive"><i></i></span></label>
<div class="form2">${u.adaptive ? '' : `<label>Vaste inleg <b id="np-l">${E(u.inlay)}/mnd</b></label><input type="range" min="0" max="1500" step="10" value="${u.inlay}" data-in="npInlay">`}
<label>Overboeken op de <b id="np-day">${u.day}e</b></label>${dayPicker(u.day, 'npDay')}<label>Vanaf rekening</label>${srcPicker(u.from, 'npFrom')}</div>
<div id="np-res">${npRes()}</div><button class="btn block big" data-a="npCreate">Potje aanmaken</button>`;
  }
  const npDateLbl = m => { const d = addM(TODAY, m, 1); return `over ${m} ${m === 1 ? 'maand' : 'maanden'} (${yr(d)})`; };
  function npRes() {
    const u = U.newpot; const date = addM(TODAY, u.months, 1);
    if (!u.adaptive) { const c = api.LifeGoal({ action: 'check', target: u.target, initial: u.initial, inlay: u.inlay, date }); return `<div class="verdict ${c.feasible ? 'yes' : 'no'} sm"><span class="vi">${c.feasible ? '✅' : '⚠️'}</span><div><b>${c.feasible ? 'Haalbaar met deze inleg' : 'Met deze inleg haal ' + you('u', 'je') + ' ' + E(c.projected)}</b><p>Nodig: ${E(c.required)}/mnd. ${c.affordable ? '<span class="pos">Past binnen ' + you('uw', 'je') + ' maandruimte.</span>' : `<span class="warnt">${you('Uw', 'Je')} ruimte is ${E(c.headroom)}/mnd.</span>`}</p></div></div>`; }
    const g = { id: 'new', target: u.target, current: u.initial, date, day: u.day, from: u.from }; const p = L.potPlan(g);
    if (p.status !== 'ok') return `<div class="verdict near sm"><span class="vi">⏰</span><div><b>${p.status === 'done' ? 'Startbedrag dekt het doel al' : 'Geen overboekmoment vóór de doeldatum'}</b><p>${p.status === 'done' ? 'Er is geen maandelijkse inleg nodig.' : 'Kies een latere datum of een eerdere dag.'}</p></div></div>`;
    const af = L.potAfford(g, p.next.amount, { plan: p, quiet: true });
    return `<section class="card smart mini"><div class="smh"><span>${ic('repeat', 15)} Slimme inleg</span></div><div class="smamt"><b>${E(p.amount)}</b><span>per maand</span></div><div class="smsub">${p.n} overboekingen op de ${u.day}e · eerste ${L.dshort(p.next.date)}, laatste ${L.dshort(p.doneDate)}${p.last !== p.amount ? ' (' + E(p.last) + ')' : ''}</div>${sharedHTML(u.from, p.amount)}${L.affHTML(af, { sm: 1 })}</section>`;
  }
  const npU = () => { $('#np-res').innerHTML = npRes(); };
  IN.npName = v => { U.newpot.n = v; }; IN.npTarget = v => { U.newpot.target = +v; $('#np-t').textContent = E(+v); npU(); };
  IN.npMonths = v => { U.newpot.months = +v; $('#np-m').textContent = npDateLbl(+v); npU(); };
  IN.npInit = v => { U.newpot.initial = +v; $('#np-i').textContent = E(+v); npU(); }; IN.npInlay = v => { U.newpot.inlay = +v; $('#np-l').textContent = E(+v) + '/mnd'; npU(); };
  A.npIcon = d => { U.newpot.i = d.id; $$('.emoji button').forEach(b => b.classList.toggle('on', b.dataset.id === d.id)); };
  A.npAdaptive = (d, el) => { U.newpot.adaptive = el.checked; L.refreshSheet(); };
  A.npDay = d => { U.newpot.day = +d.id; $('#np-day').textContent = d.id + 'e'; $$('.sheet .dch').forEach(b => b.classList.toggle('on', b.dataset.id === d.id)); npU(); };
  A.npFrom = d => { U.newpot.from = d.id; $$('.sheet .src').forEach(b => b.classList.toggle('on', b.dataset.id === d.id)); npU(); };
  A.npCreate = () => { const u = U.newpot; if (!u.n.trim()) { L.toast('Geef ' + you('uw', 'je') + ' potje eerst een naam'); const i = $('#np-n'); i && i.focus(); return; } const g = api.LifeGoal({ action: 'create', n: u.n.trim(), i: u.i, target: u.target, date: addM(TODAY, u.months, 1), initial: u.initial, inlay: u.inlay, c: S.cfg.ac, adaptive: u.adaptive, day: u.day, from: u.from }); L.closeSheet(); L.confetti(120); L.toast(`${u.i} ‘${u.n}’ aangemaakt${u.adaptive ? ' — ' + E(g.inlay) + ' op de ' + u.day + 'e' : ''}`); L.render(); };

  /* Vraag Lumo: hoeveel moet ik deze maand in mijn potje stoppen? */
  L.potQuestion = function () {
    const pots = S.pots.filter(g => g.adaptive || g.inlay > 0); if (!pots.length) return null;
    const parts = pots.map(g => { const st = L.goalStatus(g); if (g.adaptive) { const pl = st.plan; if (pl.status === 'done') return `${g.n}: niets, het doel is bereikt`; if (pl.status !== 'ok') return `${g.n}: eenmalig ${E(pl.catchUp)} om het doel te halen`; const af = L.potAfford(g, pl.next.amount, { quiet: true }); return `${g.n}: ${E(pl.next.amount)} op ${L.dshort(pl.next.date)} (${AFF[af.level][0].toLowerCase()})`; } return `${g.n}: vast ${E(g.inlay)}`; });
    const adaptive = pots.filter(g => g.adaptive && L.goalStatus(g).plan.status === 'ok');
    return { q: senior() ? 'Hoeveel moet ik deze maand in mijn potjes stoppen?' : 'Hoeveel moet ik deze maand in mijn potje stoppen?', a: parts.join(' · ') + '.' + (adaptive.length ? ' Meebewegende potjes rekenen zichzelf uit: stort ' + you('u', 'je') + ' extra, dan daalt de inleg.' : ''), svc: ['LifeGoal', 'UpcomingBalances'], cta: adaptive[0] ? { label: 'Bekijk ' + adaptive[0].n, a: 'openPot', id: adaptive[0].id } : { label: 'Potjes', a: 'go', r: 'goals' } };
  };
})();
