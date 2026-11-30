/* Lumo — zzp-laag (Daan): facturen, klanten, uren, btw/IB-reserve per factuur (via het meebewegende spaardoel), privé vs zakelijk, reiskosten */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, logo, ic } = L; const { addD, diffD, pD, fmtD, TODAY, addM, dim } = L.dt;
  const A = L.A, V = L.V, U = L.U, IN = L.IN; const api = L.api; const M = L.M;
  const $ = (s, r) => (r || document).querySelector(s); const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const sum = a => a.reduce((x, y) => x + y, 0); const r2 = n => Math.round(n * 100) / 100; const E = eur0;
  const BTW = 0.21, IB = 0.2; // IB-reserve: ±20% van de omzet excl. btw (na zelfstandigen- en mkb-winstvrijstelling)
  const CL = { k1: { n: 'Studio Nova', rate: 72, terms: 14, city: 'Amsterdam' }, k2: { n: 'BRIGHT Agency', rate: 65, terms: 30, city: 'Utrecht' }, k3: { n: 'Havenbedrijf Rotterdam', rate: 78, terms: 30, city: 'Rotterdam' } };
  const h1 = n => String(n).replace('.', ',');
  L.CLIENTS = CL;
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const quarter = d => { const x = pD(d); const q = Math.floor(x.getMonth() / 3); const s = fmtD(new Date(x.getFullYear(), q * 3, 1, 12)); const e = fmtD(new Date(x.getFullYear(), q * 3 + 3, 0, 12)); const due = fmtD(new Date(x.getFullYear(), q * 3 + 4, 0, 12)); return { q: q + 1, y: x.getFullYear(), from: s, to: e, due }; };
  L.quarter = quarter;
  const isBiz = () => !!(S.cfg && S.cfg.biz);

  /* ---------- model: facturen uit transacties + openstaande verwachtingen ---------- */
  L.bizSetup = function () {
    if (!isBiz()) { S.biz = null; return; }
    const paid = S.data.tx.filter(t => CL[t.m] && t.a > 0).sort((a, b) => a.d.localeCompare(b.d));
    const inv = []; const seq = {};
    const nrFor = d => { const y = d.slice(0, 4); seq[y] = (seq[y] || 0) + 1; return y + '-' + String(seq[y] + 40).padStart(3, '0'); };
    paid.forEach(t => {
      const c = CL[t.m]; const excl = r2(t.a / (1 + BTW)); const sent = addD(t.d, -(c.terms + (hash(t.id) % 9) - 3));
      const o = { nr: nrFor(sent), m: t.m, client: c.n, incl: t.a, excl, btw: r2(t.a - excl), hours: Math.round(excl / c.rate * 2) / 2, rate: c.rate, sent, due: addD(sent, c.terms), paid: t.d, status: 'paid', tx: t.id };
      t.note = 'Factuur ' + o.nr; inv.push(o);
    });
    S.expected.filter(e => e.inv && e.status === 'open').forEach(e => {
      const c = CL[e.m]; const sent = addD(e.date, -c.terms); const excl = r2(e.a / (1 + BTW));
      const o = { nr: nrFor(sent), m: e.m, client: c.n, incl: e.a, excl, btw: r2(e.a - excl), hours: e.inv.hours, rate: c.rate, sent, due: e.date, paid: null, status: 'open', eid: e.id };
      e.label = 'Factuur ' + o.nr + ' · ' + c.n; e.inv.nr = o.nr; inv.push(o);
    });
    inv.sort((a, b) => a.sent.localeCompare(b.sent));
    S.biz = { invoices: inv, reserved: {}, reminded: {} };
    /* btw-reserve dit kwartaal: factuurstelsel → btw is verschuldigd over alles wat je dit kwartaal factureert */
    const Q = quarter(TODAY); const g = S.pots.find(p => p.id === 'btw'); if (!g) return;
    g.n = 'Btw Q' + Q.q + ' ' + Q.y; g.date = Q.due; g.day = 2; g.history = [];
    const qInv = inv.filter(i => i.sent >= Q.from && i.sent <= Q.to);
    g.target = r2(sum(qInv.map(i => i.btw))); g.current = 0;
    const paidQ = qInv.filter(i => i.status === 'paid'); const last = paidQ[paidQ.length - 1];
    paidQ.forEach(i => {
      if (i === last) return; const d = addD(i.paid, 1) > TODAY ? TODAY : addD(i.paid, 1);
      reserveTx(i, d, true); S.biz.reserved[i.nr] = d; g.current = r2(g.current + i.btw);
      g.history.unshift({ d, kind: 'deposit', amt: i.btw, from: null, to: null, note: 'Btw van factuur ' + i.nr + ' (' + i.client + ')' });
    });
    g.history.push({ d: Q.from, kind: 'create', to: null, note: 'Kwartaal gestart: btw per factuur opzij' });
  };
  function reserveTx(i, d, silent) {
    const ts = Date.now() + Math.random(); const mk = (pid, amt, note) => [{ id: 'rb' + pid + ts, d, a: -amt, m: 'pot_' + pid, acc: 'zak', cat: 'sparen', transfer: true, pot: pid, geo: null, tags: [], note }, { id: 'rc' + pid + ts, d, a: amt, m: 'pot_' + pid, acc: 'save', cat: 'sparen', transfer: true, pot: pid, geo: null, tags: [] }];
    S.data.tx.unshift(...mk('btw', i.btw, 'Btw opzij · ' + i.nr));
    if (silent) S.data.tx.sort((a, b) => b.d.localeCompare(a.d));
  }

  /* ---------- afgeleide cijfers ---------- */
  L.biz = function () {
    if (!S.biz) return null; const inv = S.biz.invoices; const Q = quarter(TODAY); const y = TODAY.slice(0, 4);
    const open = inv.filter(i => i.status === 'open'); const overdue = open.filter(i => i.due < TODAY);
    const qInv = inv.filter(i => i.sent >= Q.from && i.sent <= Q.to); const yInv = inv.filter(i => i.sent.slice(0, 4) === y);
    const pq = quarter(addD(Q.from, -1)); const prevQ = inv.filter(i => i.sent >= pq.from && i.sent <= pq.to);
    const toReserve = inv.filter(i => i.status === 'paid' && i.sent >= Q.from && !S.biz.reserved[i.nr]);
    const zak = L.accById('zak'); const btwPot = S.pots.find(p => p.id === 'btw'); const taxPot = S.pots.find(p => p.id === 'tax');
    const up = L._upcoming({ accounts: ['zak'], to: addD(TODAY, 30) }).filter(i => i.amount < 0 && !i.suggestion && i.state !== 'refused' && i.state !== 'missed');
    const fixed30 = -sum(up.filter(i => !(i.cat === 'interne')).map(i => i.amount)); const loon = -sum(up.filter(i => i.cat === 'interne').map(i => i.amount));
    const btwOpen = btwPot ? Math.max(0, btwPot.target - btwPot.current) : 0;
    const buffer = 1500; const bal = L.balanceOf(zak);
    const safeOut = Math.max(0, Math.floor((bal - fixed30 - btwOpen - buffer) / 50) * 50);
    const hoursM = sum(inv.filter(i => i.sent.slice(0, 7) === TODAY.slice(0, 7)).map(i => i.hours)); const hoursY = sum(yInv.map(i => i.hours));
    const dayOfYear = diffD(TODAY, y + '-01-01') + 1; const projY = Math.round(hoursY / dayOfYear * 365 * 1.45); // +45% niet-declarabele uren (acquisitie, administratie, bijscholing)
    const trips = api.SearchTransactions({ tag: '#reis', from: y + '-01-01', to: TODAY, limit: 999 }).items; const travel = -sum(trips.map(t => t.a));
    const byClient = Object.keys(CL).map(m => { const l = inv.filter(i => i.m === m && i.sent >= addM(TODAY, -12, 1)); const pd = l.filter(i => i.paid); return { m, n: CL[m].n, excl: r2(sum(l.map(i => i.excl))), hours: sum(l.map(i => i.hours)), count: l.length, days: pd.length ? Math.round(sum(pd.map(i => diffD(i.paid, i.sent))) / pd.length) : null, terms: CL[m].terms, open: sum(l.filter(i => i.status === 'open').map(i => i.incl)) }; }).sort((a, b) => b.excl - a.excl);
    return { inv, open, overdue, Q, qInv, prevQ, toReserve, zak, bal, btwPot, taxPot, fixed30, loon, btwOpen, buffer, safeOut, hoursM, hoursY, projY, trips, travel, byClient, qFrac: Math.max(0.1, (diffD(TODAY, Q.from) + 1) / (diffD(Q.to, Q.from) + 1)), omzetQ: r2(sum(qInv.map(i => i.excl))), omzetPrevQ: r2(sum(prevQ.map(i => i.excl))), omzetY: r2(sum(yInv.map(i => i.excl))) };
  };

  /* ---------- acties ---------- */
  A.bizReserve = d => {
    const b = L.biz(); const i = b.inv.find(x => x.nr === d.id); if (!i || S.biz.reserved[i.nr]) return;
    const g = b.btwPot, t = b.taxPot; const ib = Math.round(i.excl * IB);
    const r1 = api.LifeGoal({ action: 'deposit', id: g.id, amount: i.btw, note: 'Btw van factuur ' + i.nr });
    const r2_ = t ? api.LifeGoal({ action: 'deposit', id: t.id, amount: ib, note: 'IB-reserve factuur ' + i.nr }) : null;
    S.biz.reserved[i.nr] = TODAY; L.tap(); L.confetti(50); L.render(true); if (L.sheets.length) L.refreshSheet();
    setTimeout(() => L.potNotify(g, r1, { kind: 'deposit', amt: i.btw, reason: `doordat je de btw van factuur ${i.nr} (${E(i.btw)}) opzij hebt gezet`, extra: r2_ ? ` Ook ${E(ib)} naar je IB-reserve; die inleg daalt naar ${E(r2_.to)}.` : '' }), 350);
  };
  A.bizRemind = d => { S.biz.reminded[d.id] = TODAY; L.tap(); L.toast('📨 Vriendelijke herinnering verstuurd voor factuur ' + d.id); L.render(true); if (L.sheets.length) L.refreshSheet(); };
  A.bizPaid = d => { const i = S.biz.invoices.find(x => x.nr === d.id); if (!i || i.status !== 'open') return; const e = S.expected.find(x => x.id === i.eid); const t = { id: 'iv' + Date.now(), d: TODAY, a: i.incl, m: i.m, acc: 'zak', cat: 'salaris', note: 'Factuur ' + i.nr, geo: null, tags: [] }; S.data.tx.unshift(t); if (e) e.status = 'received'; i.status = 'paid'; i.paid = TODAY; i.tx = t.id; L.confetti(70); L.tap(); L.render(true); if (L.sheets.length) L.refreshSheet(); L.notify({ id: 'paid-' + i.nr, kind: 'goal', dir: 'down', title: '💸 ' + i.client + ' heeft betaald', body: `${E(i.incl)} voor factuur ${i.nr}. Daarvan is ${E(i.btw)} btw en ±${E(Math.round(i.excl * IB))} voor de inkomstenbelasting — zet het meteen opzij.`, actions: [{ label: 'Zet ' + E(i.btw + Math.round(i.excl * IB)) + ' opzij', a: 'bizReserve', id: i.nr }] }); };

  /* nieuwe factuur → btw-doel stijgt → meebewegende inleg stijgt (met push) */
  A.bizNewInvoice = () => { U.ni = U.ni || { m: 'k3', hours: 32 }; L.openSheet(niHTML); };
  function niHTML() {
    const u = U.ni; const c = CL[u.m]; const excl = r2(u.hours * c.rate); const btw = r2(excl * BTW);
    return `<div class="sh2"><h2>Factuur versturen</h2><p class="mut">Lumo zet de verwachte betaling in je agenda en rekent je btw-reserve meteen opnieuw uit.</p></div>
<div class="form2"><label>Klant</label><div class="srcs">${Object.entries(CL).map(([m, x]) => `<button class="src${u.m === m ? ' on' : ''}" data-a="niClient" data-id="${m}">${logo(m, 34)}<span><b>${esc(x.n)}</b><small>${E(x.rate)}/uur · ${x.terms} dagen betaaltermijn</small></span></button>`).join('')}</div>
<label>Uren <b id="ni-h">${String(u.hours).replace('.', ',')} uur</b></label><input type="range" min="4" max="80" step="0.5" value="${u.hours}" data-in="niHours"></div>
<div class="card ivsum" id="ni-sum">${niSum()}</div><button class="btn block big" data-a="niSend">Verstuur factuur</button>`;
  }
  function niSum() { const u = U.ni; const c = CL[u.m]; const excl = r2(u.hours * c.rate); const btw = r2(excl * BTW); return `<div class="kv"><span>${String(u.hours).replace('.', ',')} uur × ${E(c.rate)}</span><b>${eur(excl)}</b></div><div class="kv"><span>Btw 21%</span><b>${eur(btw)}</b></div><div class="kv tot"><span>Totaal</span><b>${eur(excl + btw)}</b></div><div class="kv"><span>Verwacht op je rekening</span><b>${L.dshort(addD(TODAY, c.terms))}</b></div>`; }
  A.niClient = d => { U.ni.m = d.id; $$('.sheet .src').forEach(b => b.classList.toggle('on', b.dataset.id === d.id)); $('#ni-sum').innerHTML = niSum(); };
  IN.niHours = v => { U.ni.hours = +v; $('#ni-h').textContent = String(+v).replace('.', ',') + ' uur'; $('#ni-sum').innerHTML = niSum(); };
  A.niSend = () => {
    const u = U.ni; const c = CL[u.m]; const excl = r2(u.hours * c.rate); const btw = r2(excl * BTW); const incl = r2(excl + btw); const b = L.biz();
    const y = TODAY.slice(0, 4); const n = b.inv.filter(i => i.nr.startsWith(y)).length; const nr = y + '-' + String(n + 41).padStart(3, '0');
    const e = { id: 'e' + (++S.seq), label: 'Factuur ' + nr + ' · ' + c.n, m: u.m, a: incl, date: addD(TODAY, c.terms), include: true, status: 'open', note: 'Betaaltermijn ' + c.terms + ' dagen', acc: 'zak', inv: { nr, hours: u.hours } };
    S.expected.push(e); S.biz.invoices.push({ nr, m: u.m, client: c.n, incl, excl, btw, hours: u.hours, rate: c.rate, sent: TODAY, due: e.date, paid: null, status: 'open', eid: e.id });
    const g = b.btwPot; const before = g.inlay; const r = api.LifeGoal({ action: 'update', id: g.id, patch: { target: r2(g.target + btw) }, note: 'Factuur ' + nr });
    L.closeSheet(); L.tap(); L.confetti(60); L.render(true);
    setTimeout(() => L.potNotify(g, Object.assign(r, { from: before }), { kind: 'target', reason: `omdat je factuur ${nr} aan ${c.n} hebt verstuurd (${E(btw)} btw)` }), 350);
  };

  /* ================================================================
     ZAAK — het zzp-scherm
     ================================================================ */
  V.biz = {
    render() {
      const b = L.biz(); if (!b) return L.topbar() + '<p class="empty">Alleen voor ondernemers</p>';
      const f = U.bizF || 'open'; const pay = L.accById('pay'); const dq = b.omzetPrevQ ? b.omzetQ / (b.omzetPrevQ * b.qFrac) - 1 : 0;
      const months = []; for (let k = 5; k >= 0; k--) { const m0 = addM(TODAY, -k, 1).slice(0, 7); months.push({ k: m0, v: sum(b.inv.filter(i => i.sent.slice(0, 7) === m0).map(i => i.excl)), cur: k === 0 }); }
      const mx = Math.max(1, ...months.map(x => x.v));
      const list = f === 'open' ? b.inv.filter(i => i.status === 'open') : f === 'paid' ? b.inv.filter(i => i.status === 'paid').slice(-8) : b.qInv;
      const g = b.btwPot; const pl = g && L.potPlan(g); const tr = b.toReserve; const trTot = sum(tr.map(i => i.btw + Math.round(i.excl * IB)));
      const tripsBy = {}; b.trips.forEach(t => { const c = t.geo ? t.geo.c : 'Online'; tripsBy[c] = (tripsBy[c] || 0) - t.a; });
      const urPct = Math.min(1, b.projY / 1225);
      return `${L.topbar()}
<div class="titlebar"><h1>Zaak</h1><button class="btn sm" data-a="bizNewInvoice">${ic('plus', 16)} Factuur</button></div>
<section class="card bizhero"><div class="hl"><span>Omzet Q${b.Q.q} · excl. btw</span><span class="delta ${dq < -0.02 ? 'up' : 'down'}">${dq >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(dq * 100))}% vs zelfde punt Q${b.Q.q === 1 ? 4 : b.Q.q - 1}</span></div><div class="hamt sm"><span data-count="${b.omzetQ}" data-fmt="eur" data-dec="0">${E(b.omzetQ)}</span></div><div class="hsub">${E(b.omzetY)} dit jaar · ${b.qInv.length} facturen dit kwartaal</div>
<div class="mbars">${months.map(x => `<span class="${x.cur ? 'cur' : ''}"><i style="height:${Math.max(4, x.v / mx * 100)}%"></i><s>${L.MON[+x.k.slice(5, 7) - 1]}</s></span>`).join('')}</div></section>
<section class="split2"><button class="card sp zak" data-a="accountOpen" data-id="zak"><small>${ic('bank', 14)} Zakelijk</small><b>${E(b.bal)}</b><em>ABN AMRO</em></button><button class="card sp prv" data-a="accountOpen" data-id="pay"><small>${ic('user', 14)} Privé</small><b>${E(L.balanceOf(pay))}</b><em>Lumo</em></button></section>
<button class="card safeout" data-a="bizExplain"><div><small>Veilig privé op te nemen</small><b>${E(b.safeOut)}</b><span>na vaste zakelijke lasten, btw en ${E(b.buffer)} buffer</span></div><span class="btn sm ghost" data-a="transfer">Eigen loon</span></button>
${L.sec('Btw & belasting per factuur', `<small class="mut">aangifte ${L.dshort(b.Q.due)}</small>`)}
<section class="card taxc">${g ? `<div class="txr"><span class="te">🧾</span><div class="tm"><b>${esc(g.n)}</b><small>${E(g.current)} van ${E(g.target)} opzij · ${pl && pl.status === 'ok' ? `slimme inleg ${E(pl.next.amount)} op ${L.dshort(pl.next.date)}` : pl && pl.status === 'done' ? 'helemaal gedekt ✓' : ''}</small><div class="bar"><i style="width:${Math.min(100, g.current / Math.max(1, g.target) * 100)}%"></i></div></div><button class="lnk" data-a="openPot" data-id="${g.id}">${ic('chev', 16)}</button></div>` : ''}
${b.taxPot ? (() => { const t = b.taxPot; const p2 = L.potPlan(t); return `<div class="txr"><span class="te">🏛️</span><div class="tm"><b>${esc(t.n)}</b><small>${E(t.current)} van ${E(t.target)} · ${p2.status === 'ok' ? `${E(p2.next.amount)} op ${L.dshort(p2.next.date)}` : 'gedekt'}</small><div class="bar"><i style="width:${Math.min(100, t.current / t.target * 100)}%"></i></div></div><button class="lnk" data-a="openPot" data-id="${t.id}">${ic('chev', 16)}</button></div>`; })() : ''}
${tr.length ? `<div class="reserve"><div class="rvh"><b>Nog opzij te zetten</b><em>${E(trTot)}</em></div>${tr.map(i => `<div class="rvr">${logo(i.m, 34)}<span class="rm"><b>${esc(i.client)}</b><small>${i.nr} · btw ${E(i.btw)} + IB ±${E(Math.round(i.excl * IB))}</small></span><button class="btn sm" data-a="bizReserve" data-id="${i.nr}">Zet opzij</button></div>`).join('')}<p class="mut sm">Per factuur: 21% btw naar je btw-potje, ±20% van het bedrag excl. btw naar je IB-reserve. Beide potjes bewegen mee.</p></div>` : `<div class="aff green sm"><span class="ad">✓</span><div><b>Alles van dit kwartaal staat opzij</b><small>Elke nieuwe factuur verhoogt je btw-reserve automatisch.</small></div></div>`}</section>
${L.sec('Facturen', `<button class="lnk" data-a="bizNewInvoice">+ Nieuwe</button>`)}
<div class="seg3">${[['open', 'Openstaand ' + b.open.length], ['q', 'Dit kwartaal'], ['paid', 'Betaald']].map(([k, n]) => `<button class="${f === k ? 'on' : ''}" data-a="bizF" data-id="${k}">${n}</button>`).join('')}</div>
<div class="card list ivl">${list.slice().reverse().map(i => ivRow(i)).join('') || '<p class="empty">Geen openstaande facturen 🎉</p>'}</div>
${L.sec('Klanten', '<small class="mut">12 maanden</small>')}
<div class="card list">${b.byClient.map(c => `<div class="row clr">${logo(c.m, 42)}<span class="rm"><b>${esc(c.n)}</b><small>${c.count} facturen · ${h1(c.hours)} uur · betaalt gem. in ${c.days != null ? c.days + ' dgn' : '—'}${c.days != null && c.days > c.terms + 2 ? ' ⚠️' : ''}</small><span class="sbar"><i style="width:${c.excl / Math.max(1, b.byClient[0].excl) * 100}%;background:${M[c.m].c}"></i></span></span><span class="ra">${E(c.excl)}<small class="dl">${Math.round(c.excl / Math.max(1, sum(b.byClient.map(x => x.excl))) * 100)}%</small></span></div>`).join('')}</div>
<p class="mut sm" style="padding:0 6px">${b.byClient[0] && b.byClient[0].excl / Math.max(1, sum(b.byClient.map(x => x.excl))) > 0.5 ? '⚠️ Meer dan de helft van je omzet komt van één klant — let op je afhankelijkheid (en schijnzelfstandigheid).' : 'Gezonde spreiding over je klanten.'}</p>
<div class="grid2">
<section class="card hrs"><small>Uren ${TODAY.slice(0, 4)}</small><b>${h1(b.hoursY)}</b><span>gefactureerd · ${h1(b.hoursM)} deze maand</span><div class="bar"><i style="width:${urPct * 100}%"></i></div><em>Urencriterium: ±${L.num(b.projY)} van 1.225 ${urPct >= 1 ? '✓' : ''}</em></section>
<button class="card hrs" data-a="bizTrips"><small>Reiskosten ${TODAY.slice(0, 4)}</small><b>${E(b.travel)}</b><span>${b.trips.length} zakelijke ritten</span><div class="tripc">${Object.entries(tripsBy).sort((a, c) => c[1] - a[1]).slice(0, 3).map(([c, v]) => `<i><span>${esc(c)}</span><u>${E(v)}</u></i>`).join('')}</div></button>
</div>`;
    }
  };
  function ivRow(i) {
    const od = i.status === 'open' && i.due < TODAY; const st = i.status === 'paid' ? `<span class="pill cert">Betaald ${L.dshort(i.paid)}</span>` : od ? `<span class="pill bad">${diffD(TODAY, i.due)} dagen te laat</span>` : `<span class="pill">Vervalt ${L.dshort(i.due)}</span>`;
    const act = od ? (S.biz.reminded[i.nr] ? '<small class="mut">herinnerd ✓</small>' : `<button class="btn sm ghost" data-a="bizRemind" data-id="${i.nr}">Herinner</button>`) : i.status === 'open' ? `<button class="btn sm ghost" data-a="bizPaid" data-id="${i.nr}" title="Demo: markeer als betaald">Betaald?</button>` : '';
    return `<div class="row iv">${logo(i.m, 42)}<span class="rm"><b>${esc(i.client)}</b><small>${i.nr} · ${String(i.hours).replace('.', ',')} uur · btw ${E(i.btw)}</small>${st}</span><span class="ra">${eur(i.incl, { dec: 0 })}${act ? `<span class="ivact">${act}</span>` : ''}</span></div>`;
  }
  A.bizF = d => { U.bizF = d.id; L.render(true); };
  A.bizExplain = (d, el, e) => { if (e && e.target.closest('[data-a="transfer"]') && e.target.closest('[data-a="transfer"]') !== el) return; const b = L.biz(); L.openSheet(() => `<div class="sh2"><h2>Zo rekenen we ${E(b.safeOut)} uit</h2><p class="mut">Wat er op je zakelijke rekening staat, min alles wat er de komende 30 dagen nog af moet.</p></div><div class="calc"><div class="cr1"><span>Saldo zakelijk</span><b>${E(b.bal)}</b></div><div class="cr1 neg"><span>− Vaste zakelijke lasten (30 dgn)</span><b>−${E(b.fixed30)}</b></div><div class="cr1 neg"><span>− Btw nog niet opzij gezet</span><b>−${E(b.btwOpen)}</b></div><div class="cr1 neg"><span>− Buffer</span><b>−${E(b.buffer)}</b></div><div class="cr1 tot"><span>Veilig op te nemen</span><b>${E(b.safeOut)}</b></div>${b.loon ? `<div class="cr1 sub"><span>Al gepland: eigen loon</span><em>${E(b.loon)}</em></div>` : ''}</div><p class="mut sm c">Services: UpcomingPayments (zakelijke rekening), LifeGoal (btw-reserve), SearchTransactions (facturen).</p><button class="btn block" data-a="transfer">Eigen loon overboeken</button>`); };
  A.bizTrips = () => { const b = L.biz(); L.closeAllSheets(); U.spend.tab = 'map'; U.spend.mapTag = '#reis'; U.spend.gran = 'month'; U.spend.off = 0; L.go('spend'); };

  /* ---------- vragen & nudges voor Daan ---------- */
  L.bizQuestions = function () {
    const b = L.biz(); if (!b) return []; const Q = []; const q = (qq, a, svc, cta) => Q.push({ q: qq, a, svc, cta });
    const g = b.btwPot; const pl = g && L.potPlan(g);
    q('Hoeveel btw moet ik opzij zetten?', `Dit kwartaal factureerde je ${E(b.omzetQ)} excl. btw → ${E(g.target)} btw, af te dragen vóór ${L.dlong(b.Q.due)}. ${E(g.current)} staat al opzij${b.toReserve.length ? `; van ${b.toReserve.map(i => i.client).join(' en ')} nog ${E(sum(b.toReserve.map(i => i.btw)))}` : ''}.${pl && pl.status === 'ok' ? ` Je slimme inleg is ${E(pl.next.amount)} op ${L.dshort(pl.next.date)}.` : ''}`, ['SearchTransactions', 'LifeGoal'], b.toReserve.length ? { label: 'Zet opzij', a: 'bizReserve', id: b.toReserve[0].nr } : { label: 'Btw-potje', a: 'openPot', id: 'btw' });
    q('Wie moet mij nog betalen?', b.open.length ? b.open.map(i => `${i.client} ${E(i.incl)} (${i.due < TODAY ? diffD(TODAY, i.due) + ' dagen te laat' : 'vervalt ' + L.dshort(i.due)})`).join(' · ') + '.' : 'Niemand — alle facturen zijn betaald.', ['UpcomingPayments', 'SearchTransactions'], b.overdue.length ? { label: 'Stuur herinnering', a: 'bizRemind', id: b.overdue[0].nr } : null);
    q('Hoeveel kan ik privé opnemen?', `Zakelijk staat ${E(b.bal)}. Na ${E(b.fixed30)} vaste lasten, ${E(b.btwOpen)} btw die nog opzij moet en ${E(b.buffer)} buffer kun je ${E(b.safeOut)} veilig opnemen.`, ['UpcomingPayments', 'LifeGoal'], { label: 'Overboeken', a: 'transfer' });
    q('Haal ik het urencriterium?', `Je factureerde ${h1(b.hoursY)} uur dit jaar (${h1(b.hoursM)} deze maand). Met niet-declarabele uren kom je uit op ±${L.num(b.projY)} van de 1.225 uur — ${b.projY >= 1225 ? 'zelfstandigenaftrek is binnen bereik.' : 'houd je uren bij om de zelfstandigenaftrek veilig te stellen.'}`, ['SearchTransactions']);
    q('Wat waren mijn zakelijke reiskosten?', `${E(b.travel)} in ${b.trips.length} ritten dit jaar (NS en Greenwheels, tag #reis). Meeste naar ${(() => { const c = {}; b.trips.forEach(t => { const k = t.geo ? t.geo.c : '—'; c[k] = (c[k] || 0) - t.a; }); const top = Object.entries(c).sort((x, y) => y[1] - x[1])[0]; return top ? top[0] + ' (' + E(top[1]) + ')' : '—'; })()}. Aftrekbaar als zakelijke kosten.`, ['SearchTransactions', 'AmountsByMerchant'], { label: 'Op de kaart', a: 'bizTrips' });
    return Q;
  };
  L.bizInsights = function (add) {
    const b = L.biz(); if (!b) return;
    b.overdue.forEach(i => { if (!S.biz.reminded[i.nr]) add({ id: 'od-' + i.nr, kind: 'warn', icon: '📨', title: i.client + ' is ' + diffD(TODAY, i.due) + ' dagen te laat', body: `Factuur ${i.nr} (${E(i.incl)}) had op ${L.dshort(i.due)} betaald moeten zijn. Een vriendelijke herinnering helpt meestal binnen een week.`, cta: { label: 'Stuur herinnering', a: 'bizRemind', id: i.nr }, cta2: { label: 'Facturen', a: 'go', r: 'biz' }, svc: ['UpcomingPayments', 'SearchTransactions'] }); });
    b.toReserve.forEach(i => add({ id: 'rs-' + i.nr, kind: 'opportunity', icon: '🧾', title: 'Zet ' + E(i.btw + Math.round(i.excl * IB)) + ' opzij van ' + i.client, body: `Factuur ${i.nr} is betaald. ${E(i.btw)} is btw en ±${E(Math.round(i.excl * IB))} hoort bij je inkomstenbelasting. Daarna dalen beide inleggen vanzelf.`, cta: { label: 'Zet opzij', a: 'bizReserve', id: i.nr }, svc: ['LifeGoal', 'SearchTransactions'] }));
    if (diffD(b.Q.due, TODAY) <= 62) add({ id: 'btwdue', kind: 'info', icon: '🗓️', title: 'Btw-aangifte Q' + b.Q.q + ' vóór ' + L.dshort(b.Q.due), body: `Naar verwachting ${E(b.btwPot.target)}. ${b.btwPot.current >= b.btwPot.target - 1 ? 'Staat al helemaal klaar.' : E(b.btwPot.current) + ' staat al opzij.'}`, cta: { label: 'Bekijk', a: 'go', r: 'biz' }, svc: ['LifeGoal'] });
  };
})();
