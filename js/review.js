/* Lumo — Terugblik: "Hoe sta ik ervoor?" in vier vragen: op schema voor je doelen · alles nog te betalen · vermogen (op/af/gelijk) ·
   uitgaven t.o.v. de vorige periode. Alles uit bestaande services; niets nieuws opgeslagen. */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, ic } = L; const { addD, diffD, pD, TODAY } = L.dt;
  const A = L.A, V = L.V; const api = L.api; const sum = a => a.reduce((x, y) => x + y, 0);
  const NW = ['payment', 'savings', 'invest', 'external'];
  function worth(d) { return sum(S.data.accounts.filter(a => NW.includes(a.type)).map(a => L.balanceOf(a) - sum(S.data.tx.filter(t => t.acc === a.id && t.d > d).map(t => t.a)))); }
  function series() { const pts = []; for (let i = 12; i >= 0; i--) { const d = addD(TODAY, -i * 7); pts.push({ d, v: worth(d) }); } return pts; }
  function spark(pts) {
    const W = 320, H = 70, lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)), r = Math.max(1, hi - lo); const x = i => 4 + (W - 8) * i / (pts.length - 1), y = v => 6 + (H - 14) * (1 - (v - lo) / r);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Vermogen laatste 12 weken"><defs><linearGradient id="rvg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ac)" stop-opacity=".45"/><stop offset="1" stop-color="var(--ac)" stop-opacity="0"/></linearGradient></defs><path d="${line} L${x(pts.length - 1)} ${H} L${x(0)} ${H}Z" fill="url(#rvg)"/><path d="${line}" fill="none" stroke="var(--ac)" stroke-width="2.4" stroke-linejoin="round"/><circle cx="${x(pts.length - 1)}" cy="${y(pts[pts.length - 1].v)}" r="4" fill="var(--ac)"/></svg>`;
  }
  const trend = (now, then) => { const d = now - then, t = Math.max(50, Math.abs(then) * .02); return Math.abs(d) < t ? ['gelijk', '➡️', ''] : d > 0 ? ['op', '📈', 'pos'] : ['af', '📉', 'warnt']; };
  L.reviewData = function () {
    const pots = api.LifeGoal({ action: 'list' }); const behind = pots.filter(g => !g.status.onTrack);
    const ub = api.UpcomingBalances({ days: 35 }); const sts = L.safeToSpend();
    const pts = series(); const now = pts[pts.length - 1].v; const m1 = worth(addD(TODAY, -30)), m3 = pts[0].v;
    /* net begonnen aan een nieuwe periode? Vergelijk dan de laatste volledige periode met die ervoor */
    let [f, t0] = L.fmBounds(TODAY, 0), [pf, pt] = L.fmBounds(TODAY, -1); let span = Math.max(1, diffD(TODAY, f)), done = false, to = TODAY;
    if (span < 10) { [f, to] = L.fmBounds(TODAY, -1); [pf, pt] = L.fmBounds(TODAY, -2); span = diffD(to, f) + 1; done = true; }
    const cur = api.AmountsByCategory({ from: f, to }), prev = api.AmountsByCategory({ from: pf, to: done ? pt : addD(pf, span) }); const per = { f, to, pf, done };
    const pm = {}; prev.rows.forEach(r => pm[r.id] = r.amount); const deltas = cur.rows.map(r => ({ r, d: r.amount - (pm[r.id] || 0) })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 4);
    return { pots, behind, ub, sts, pts, now, m1, m3, cur, prev, deltas, span, per };
  };
  V.review = {
    render() {
      const d = L.reviewData(); const ok = d.ub.min.balance >= 0; const t1 = trend(d.now, d.m1), t3 = trend(d.now, d.m3); const dv = d.prev.total ? d.cur.total / d.prev.total - 1 : 0;
      const goals = d.pots.length ? (d.behind.length ? `<b class="warnt">${d.pots.length - d.behind.length} van ${d.pots.length} op schema</b><p class="mut sm">Achter: ${d.behind.map(g => esc(g.i + ' ' + g.n)).join(', ')} — Lumo past de inleg aan of laat zien wat het kost om bij te blijven.</p>` : `<b class="pos">Alle ${d.pots.length} doelen liggen op schema ✅</b><p class="mut sm">${d.pots.map(g => esc(g.i + ' ' + g.n)).join(' · ')}</p>`) : '<p class="mut sm">Je hebt nog geen doelen. Maak een potje — Lumo houdt het bij.</p>';
      return `${L.subhead('Terugblik')}
<section class="card hero"><small class="mut">HOE STA IK ERVOOR?</small><h2>Jouw geld in vier vragen</h2><p class="mut">Een eerlijke terugkoppeling — samengesteld uit je echte data.</p></section>
<section class="card pad rv"><h4>🎯 Lig ik op schema voor mijn doelen?</h4>${goals}${d.pots.length ? `<button class="lnk" data-a="go" data-r="goals">Naar je potjes ${ic('chev', 14)}</button>` : ''}</section>
<section class="card pad rv"><h4>🧾 Kan ik alles nog betalen?</h4><b class="${ok ? 'pos' : 'warnt'}">${ok ? 'Ja — alle geplande afschrijvingen zijn gedekt ✅' : 'Let op: je komt ' + eur0(-d.ub.min.balance) + ' tekort op ' + L.dshort(d.ub.min.date)}</b><p class="mut sm">Laagste verwachte saldo de komende 5 weken: <b>${eur0(d.ub.min.balance)}</b> (${L.dshort(d.ub.min.date)}). Vandaag vrij te besteden: <b>${eur0(d.sts.safe)}</b>.</p></section>
<section class="card pad rv"><h4>${t1[1]} Hoe ontwikkelt mijn vermogen zich?</h4><div class="hamt sm"><b>${eur0(d.now)}</b> <span class="chip ${t1[2]}">${t1[0] === 'gelijk' ? 'blijft gelijk' : 'loopt ' + t1[0]}</span></div>${spark(d.pts)}<div class="mt1"><div><small>t.o.v. 1 maand</small><b class="${t1[2]}">${(d.now - d.m1 >= 0 ? '+' : '−') + eur0(Math.abs(d.now - d.m1))}</b></div><div><small>t.o.v. 3 maanden</small><b class="${t3[2]}">${(d.now - d.m3 >= 0 ? '+' : '−') + eur0(Math.abs(d.now - d.m3))}</b></div><div><small>Trend</small><b>${t3[1]} ${t3[0]}</b></div></div><p class="mut sm">Som van betaal-, spaar-, beleg- en externe rekeningen.</p></section>
<section class="card pad rv"><h4>${dv > .03 ? '📈' : dv < -.03 ? '📉' : '➡️'} Uitgaven t.o.v. de vorige periode</h4><div class="hamt sm"><b>${eur0(d.cur.total)}</b> <span class="chip ${dv > .03 ? 'warnt' : dv < -.03 ? 'pos' : ''}">${Math.abs(dv) <= .03 ? 'vrijwel gelijk' : (dv > 0 ? '+' : '−') + Math.round(Math.abs(dv) * 100) + '%'}</span></div><p class="mut sm">${d.per.done ? `Laatste volledige periode (${L.dshort(d.per.f)} – ${L.dshort(d.per.to)}) tegenover de periode ervoor: ${eur0(d.prev.total)}.` : `Zelfde aantal dagen (${d.span}) vorige periode: ${eur0(d.prev.total)}.`}</p><div class="list rvl">${d.deltas.map(x => `<div class="row"><span class="te">${x.r.icon}</span><span class="rm"><b>${esc(x.r.name)}</b><small>${eur0(x.r.amount)} nu · ${eur0(x.r.amount - x.d)} vorige</small></span><em class="${x.d > 0 ? 'warnt' : 'pos'}">${x.d > 0 ? '+' : '−'}${eur0(Math.abs(x.d))}</em></div>`).join('')}</div></section>
<button class="btn block" data-a="wrapped">🎬 Bekijk je Wrapped</button>`;
    }
  };
  L.reviewRow = `<button class="row" data-a="go" data-r="review"><span class="te">🧭</span><span class="rm"><b>Terugblik: hoe sta ik ervoor?</b><small>Doelen · betaalbaarheid · vermogen · uitgaven vs. vorige periode</small></span>${ic('chev', 18)}</button>`;
})();
