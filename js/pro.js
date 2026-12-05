/* Lumo — Pro-modus: automatische spaarregels visualiseren + de komende 8 weken simuleren.
   De simulatie gebruikt dezelfde voorspellingen als de app (UpcomingBalances: verwacht salaris, vaste lasten, incasso's)
   plus een schatting van variabele uitgaven uit de historie. Alles is een impressie van een toekomstige service (SavingsRules). */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, ic } = L; const { addD, pD, TODAY } = L.dt;
  const A = L.A, V = L.V, U = L.U, IN = L.IN; const api = L.api; const $ = (s, r) => (r || document).querySelector(s);
  const sum = a => a.reduce((x, y) => x + y, 0); const r2 = n => Math.round(n * 100) / 100; const DAYS = 56;
  const E = n => eur0(n);

  /* ---------- regeltypes ---------- */
  const RT = {
    pct: { ic: '💸', n: 'Salaris-split', col: '#7C5CFF', trig: () => 'Zodra je salaris binnenkomt', act: (r, t) => `${r.pct}% van je saldo → ${t(r.to)}`, steps: [['pct', 'Percentage', 5, 5, 100, v => v + '%']] },
    topup: { ic: '🛟', n: 'Aanvullen uit sparen', col: '#FF9F43', trig: r => `Zodra je saldo onder ${E(r.below)} komt`, act: (r, t) => `${E(r.amt)} van ${t('sav')} → betaalrekening`, steps: [['below', 'Grens', 25, 25, 1000, E], ['amt', 'Bedrag', 25, 25, 1000, E]] },
    sweep: { ic: '🧹', n: 'Bovenaf wegsparen', col: '#10B981', trig: r => `Zodra je saldo boven ${E(r.above)} komt`, act: (r, t) => `alles erboven → ${t(r.to)}`, steps: [['above', 'Grens', 100, 100, 20000, E]] },
    smart: { ic: '🧠', n: 'Slimme inleg', col: '#0EA5E9', trig: () => 'Bij salaris, na het doorrekenen van de komende weken', act: (r, t) => `tot ${E(r.base)} naar ${t(r.to)} — minder als het krap wordt`, steps: [['base', 'Maximaal', 10, 10, 1000, E]] },
    roundup: { ic: '🪙', n: 'Afronden', col: '#EC4899', trig: () => 'Bij elke variabele betaling', act: (r, t) => `afronden naar boven op ${E(r.step)} → verschil naar ${t(r.to)}`, cyc: ['step', [1, 2, 5]] },
    cat: { ic: '🍕', n: 'Per categorie', col: '#F59E0B', trig: r => `Bij elke betaling in ${L.CATS && L.CATS[r.cat] ? L.CATS[r.cat].n.toLowerCase() : r.cat}`, act: (r, t) => `vast ${eur(r.amt)} → ${t(r.to)}`, steps: [['amt', 'Bedrag', 0.5, 0.5, 25, v => eur(v)]], cat: true }
  };
  const tn = id => id === 'sav' ? 'Spaarrekening' : ((api.LifeGoal({ action: 'list' }).find(g => g.id === id) || {}).name || 'Spaarrekening');
  const tname = id => { try { return tn(id); } catch (e) { return 'Spaarrekening'; } };

  /* ---------- standaardregels, geschaald op inkomen ---------- */
  function defaults() {
    const cf = L.cashflow(); const inc = Math.max(600, cf.income || 1500); const pots = S.pots || []; const p1 = pots[0] ? pots[0].id : 'sav'; const p2 = pots[1] ? pots[1].id : p1;
    const r10 = (x, s) => Math.max(s, Math.round(x / s) * s); const cats = varCats();
    return [
      { id: 'r1', t: 'pct', on: true, pct: inc < 1500 ? 10 : 20, to: 'sav' },
      { id: 'r2', t: 'topup', on: true, below: r10(inc * .04, 25), amt: r10(inc * .06, 25) },
      { id: 'r3', t: 'sweep', on: false, above: r10(inc * 1.1, 100), to: 'sav' },
      { id: 'r4', t: 'smart', on: true, base: r10(inc * .07, 10), to: p1 },
      { id: 'r5', t: 'roundup', on: true, step: inc < 1500 ? 1 : 2, to: p2 },
      { id: 'r6', t: 'cat', on: true, cat: cats[0] || 'uitgaan', amt: inc < 1500 ? 1 : 2.5, to: p2 }
    ];
  }
  function varCats() {
    const from = addD(TODAY, -90); const by = {}; S.data.tx.forEach(t => { if (t.d < from || t.a >= 0 || t.transfer || !L.isSpend(t)) return; if (['uitgaan', 'bezorgen', 'koffie', 'restaurant', 'kleding', 'fastfood', 'hobby', 'elektronica'].includes(t.cat)) by[t.cat] = (by[t.cat] || 0) + 1; });
    return Object.entries(by).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  }
  const rules = () => { if (S.proFor !== S.cfg.id || !S.proRules) { S.proFor = S.cfg.id; S.proRules = defaults(); S.proSim = null; } return S.proRules; };

  /* ---------- simulatie ---------- */
  function simulate() {
    const R = rules().filter(r => r.on); const cf = L.cashflow(); const inc = cf.income || 1500;
    const ub = api.UpcomingBalances({ days: DAYS }); const pts = ub.points;
    const recur = -sum(pts.map(p => Math.min(0, p.delta))) / DAYS; const vd = Math.max(0, (cf.spend / 30.44) - recur) * .9; /* variabel per dag */
    const savAcc = S.data.accounts.filter(a => a.type === 'savings'); const sav0 = sum(savAcc.map(L.balanceOf));
    const from = addD(TODAY, -90); const fqCat = {}; let nVar = 0, sVar = 0; S.data.tx.forEach(t => { if (t.d < from || t.a >= 0 || t.transfer || !L.isSpend(t)) return; fqCat[t.cat] = (fqCat[t.cat] || 0) + 1; });
    const txAvg = (() => { const v = S.data.tx.filter(t => t.d >= from && t.a < 0 && !t.transfer && L.isSpend(t) && (L.CATS[t.cat] || {}).v !== 0 && Math.abs(t.a) < 150); return v.length ? sum(v.map(t => -t.a)) / v.length : 18; })();
    const buffer = (S.cfg.buffer || 50);
    /* baseline zonder regels */
    const base = pts.map((p, i) => r2(p.balance - vd * i));
    let cur = pts[0].balance; const tg = { sav: sav0 }; (S.pots || []).forEach(g => tg[g.id] = (tg[g.id] || 0)); const tgStart = Object.assign({}, tg);
    const ev = []; const series = []; const catAcc = {}; let ruAcc = 0;
    const isSalary = (p, i) => i > 0 && p.delta > inc * .45;
    series.push({ d: pts[0].date, cur, sav: sum(Object.values(tg)), base: base[0] });
    for (let i = 1; i <= DAYS; i++) {
      const p = pts[i]; const d = p.date; cur += p.delta - vd; const sal = isSalary(p, i);
      const move = (rule, amt, to, dir) => { amt = r2(amt); if (amt <= 0.004) return; if (dir === 'in') { cur += amt; tg.sav -= amt; } else { cur -= amt; tg[to] = (tg[to] || 0) + amt; } ev.push({ d, i, rule: rule.id, t: rule.t, amt, to, dir: dir || 'out' }); };
      R.forEach(r => {
        if (r.t === 'pct' && sal) move(r, Math.max(0, cur) * r.pct / 100, r.to);
        if (r.t === 'smart' && sal) {
          let trough = cur; for (let k = i; k <= Math.min(DAYS, i + 28); k++) trough = Math.min(trough, cur + sum(pts.slice(i + 1, k + 1).map(q => q.delta)) - vd * (k - i));
          const room = trough - buffer - recur * 7; const amt = Math.max(0, Math.min(r.base, Math.floor(room / 5) * 5)); move(r, amt, r.to);
        }
        if (r.t === 'sweep' && cur > r.above) move(r, cur - r.above, r.to);
        if (r.t === 'roundup' && vd > 0) { ruAcc += (vd / txAvg) * (r.step / 2) * .9; if (ruAcc >= 1) { const a = Math.floor(ruAcc); move(r, a, r.to); ruAcc -= a; } }
        if (r.t === 'cat') { catAcc[r.id] = (catAcc[r.id] || 0) + (fqCat[r.cat] || 0) / 90; if (catAcc[r.id] >= 1) { const n = Math.floor(catAcc[r.id]); move(r, n * r.amt, r.to); catAcc[r.id] -= n; } }
      });
      R.filter(r => r.t === 'topup').forEach(r => { if (cur < r.below && tg.sav > 0) { const a = Math.min(r.amt, tg.sav); move(r, a, 'sav', 'in'); } });
      series.push({ d, cur: r2(cur), sav: r2(sum(Object.values(tg))), base: base[i] });
    }
    const minW = series.reduce((a, b) => b.cur < a.cur ? b : a, series[0]); const minB = series.reduce((a, b) => b.base < a.base ? b : a, series[0]);
    const out = ev.filter(e => e.dir === 'out'), inn = ev.filter(e => e.dir === 'in');
    const byRule = {}; R.forEach(r => { const e = ev.filter(x => x.rule === r.id); byRule[r.id] = { n: e.length, amt: sum(e.map(x => x.amt)) }; });
    const toTg = {}; out.forEach(e => toTg[e.to] = (toTg[e.to] || 0) + e.amt);
    return { series, ev, minW, minB, saved: sum(out.map(e => e.amt)) - sum(inn.map(e => e.amt)), movedOut: sum(out.map(e => e.amt)), movedIn: sum(inn.map(e => e.amt)), byRule, toTg, inc: sum(pts.filter(isSalary).map(p => p.delta)), vd, recur, sal: pts.filter(isSalary).map(p => p.date), sav0 };
  }
  const sim = () => S.proSim || (S.proSim = simulate());

  /* ---------- weergave ---------- */
  const W = 358;
  function chart(sm) {
    const s = sm.series; const H = 150, pl = 6, pr = 6, pt = 10, pb = 18; const x = i => pl + (W - pl - pr) * i / DAYS;
    const lo = Math.min(...s.map(p => Math.min(p.cur, p.base))), hi = Math.max(...s.map(p => Math.max(p.cur, p.base))); const rng = Math.max(1, hi - lo); const y = v => pt + (H - pt - pb) * (1 - (v - lo) / rng);
    const path = k => s.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p[k]).toFixed(1)).join(' ');
    const y0 = lo < 0 && hi > 0 ? `<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" stroke="var(--bad,#ff5c6c)" stroke-dasharray="3 3" opacity=".7"/>` : '';
    const sl = sm.series.map(p => p.sav), slo = Math.min(...sl), shi = Math.max(...sl), sr = Math.max(1, shi - slo); const H2 = 70; const y2 = v => 6 + (H2 - 16) * (1 - (v - slo) / sr);
    const area = 'M' + x(0) + ' ' + (H2 - 6) + ' ' + sl.map((v, i) => 'L' + x(i).toFixed(1) + ' ' + y2(v).toFixed(1)).join(' ') + ' L' + x(DAYS) + ' ' + (H2 - 6) + 'Z';
    const dots = sm.ev.slice(0, 120).map(e => { const t = RT[e.t]; return `<circle cx="${x(e.i).toFixed(1)}" cy="${y(s[e.i].cur).toFixed(1)}" r="3" fill="${t.col}" stroke="var(--s1)" stroke-width="1.2"/>`; }).join('');
    const salm = sm.sal.map(d => { const i = s.findIndex(p => p.d === d); return i < 0 ? '' : `<line x1="${x(i)}" x2="${x(i)}" y1="${pt}" y2="${H - pb}" stroke="var(--ac2)" stroke-dasharray="2 4" opacity=".6"/><text x="${x(i)}" y="${pt - 1}" font-size="9" text-anchor="middle" fill="var(--ac2)">salaris</text>`; }).join('');
    const wk = [0, 14, 28, 42, 56].map(i => `<text x="${x(i)}" y="${H - 4}" font-size="9" text-anchor="${i === 0 ? 'start' : i === DAYS ? 'end' : 'middle'}" fill="var(--mu)">${L.dshort(s[i].d)}</text>`).join('');
    return `<svg class="prochart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Verwacht saldo met en zonder regels">${y0}${salm}<path d="${path('base')}" fill="none" stroke="var(--mu)" stroke-width="1.6" stroke-dasharray="4 4"/><path d="${path('cur')}" fill="none" stroke="var(--ac)" stroke-width="2.6" stroke-linejoin="round"/>${dots}${wk}<line id="pro-line" x1="${x(0)}" x2="${x(0)}" y1="${pt}" y2="${H - pb}" stroke="var(--tx)" stroke-width="1" opacity=".5"/></svg>
<svg class="prochart sv" viewBox="0 0 ${W} ${H2}" width="100%" role="img" aria-label="Spaargeld"><defs><linearGradient id="svg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ac2)" stop-opacity=".55"/><stop offset="1" stop-color="var(--ac2)" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#svg1)"/><path d="${sl.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y2(v).toFixed(1)).join(' ')}" fill="none" stroke="var(--ac2)" stroke-width="2.2"/></svg>`;
  }
  function flow(sm) {
    const R = rules().filter(r => r.on); const tos = Object.entries(sm.toTg).sort((a, b) => b[1] - a[1]); const mx = Math.max(1, sm.movedOut, sm.movedIn);
    const nodes = [['Inkomen', '💼', E(sm.inc)], ['Betaalrekening', '🏦', E(sm.series[0].cur)]]; const tgt = tos.map(([id, v]) => [tname(id), id === 'sav' ? '🐖' : '🎯', '+' + E(v), v]); if (!tgt.length) tgt.push(['Spaarrekening', '🐖', '—', 0]);
    return `<div class="flowx"><div class="fc"><div class="fn">${nodes[0][1]}<b>${nodes[0][0]}</b><small>${nodes[0][2]} verwacht</small></div></div><div class="fa"><i style="--w:${Math.min(1, sm.inc / (sm.inc + 1))}"></i></div><div class="fc"><div class="fn hub">${nodes[1][1]}<b>${nodes[1][0]}</b><small>${E(nodes[1][2] === 0 ? 0 : sm.series[0].cur)} nu</small></div></div><div class="fa rules">${R.map(r => `<i title="${RT[r.t].n}" style="--c:${RT[r.t].col}">${RT[r.t].ic}</i>`).join('')}</div><div class="fc multi">${tgt.map(t => `<div class="fn sm" style="--w:${Math.max(.25, t[3] / mx)}">${t[1]}<b>${esc(t[0])}</b><small>${t[2]} in 8 wkn</small></div>`).join('')}</div></div>${(() => { const tr = R.find(r => r.t === 'topup'); if (!tr) return ''; const st = sm.byRule[tr.id]; return st && st.n ? `<div class="flowback">↩ 🛟 Aanvullen: <b>${E(st.amt)}</b> terug van ${esc(tname('sav'))} naar je betaalrekening (${st.n}× onder ${E(tr.below)})</div>` : `<div class="flowback idle">↩ 🛟 Aanvullen uit ${esc(tname('sav'))} staat klaar, maar je saldo zakt in deze 8 weken niet onder ${E(tr.below)}. Verhoog de grens om het te zien.</div>`; })()}`;
  }
  function ruleCard(r, sm) {
    const t = RT[r.t]; const st = sm.byRule[r.id]; const steps = (t.steps || []).map(s => `<span class="stp"><small>${s[1]}</small><button data-a="proStep" data-id="${r.id}" data-k="${s[0]}" data-d="-1" aria-label="Minder">−</button><b>${s[5](r[s[0]])}</b><button data-a="proStep" data-id="${r.id}" data-k="${s[0]}" data-d="1" aria-label="Meer">+</button></span>`).join('');
    const cyc = t.cyc ? `<span class="stp"><small>Afronden op</small><button data-a="proCyc" data-id="${r.id}">${E(r[t.cyc[0]])} ↻</button></span>` : '';
    const cat = t.cat ? `<span class="stp"><small>Categorie</small><button data-a="proCat" data-id="${r.id}">${esc((L.CATS[r.cat] || {}).n || r.cat)} ↻</button></span>` : '';
    const to = r.to ? `<span class="stp"><small>Naar</small><button data-a="proTo" data-id="${r.id}">${esc(tname(r.to))} ↻</button></span>` : '';
    return `<article class="card prule ${r.on ? '' : 'off'}" style="--c:${t.col}"><div class="prr1"><span class="pri">${t.ic}</span><div><b>${t.n}</b><small>Als: ${t.trig(r)}</small><small>Dan: ${t.act(r, tname)}</small></div><label class="sw"><input type="checkbox" ${r.on ? 'checked' : ''} data-a="proTog" data-id="${r.id}" aria-label="${t.n} aan/uit"><i></i></label></div>
<div class="prsteps">${steps}${cyc}${cat}${to}</div>${r.on ? `<p class="pimp"><b>${st && st.n ? (r.t === 'topup' ? '−' : '+') + E(st.amt) : '€ 0'}</b> ${r.t === 'topup' ? 'aangevuld' : 'verplaatst'} in 8 weken · ${st ? st.n : 0}× geactiveerd</p>` : `<p class="pimp mut">Staat uit — tik op de schakelaar om te simuleren</p>`}</article>`;
  }
  function weeks(sm) {
    const rows = []; for (let w = 0; w < 8; w++) { const a = w * 7 + 1, b = a + 6; const sl = sm.series.slice(a, b + 1); const ev = sm.ev.filter(e => e.i >= a && e.i <= b && e.dir === 'out'); const evi = sm.ev.filter(e => e.i >= a && e.i <= b && e.dir === 'in'); const first = sm.series[a - 1];
      rows.push(`<div class="pw"><div><b>Week ${w + 1}</b><small>${L.dshort(sl[0].d)} – ${L.dshort(sl[sl.length - 1].d)}</small></div><div class="pwn"><span>saldo ${E(sl[sl.length - 1].cur)}</span><span class="pos">+${E(sum(ev.map(e => e.amt)) - sum(evi.map(e => e.amt)))} gespaard</span>${sm.sal.some(d => sl.some(p => p.d === d)) ? '<span class="sal">💼 salaris</span>' : ''}</div></div>`); }
    return rows.join('');
  }
  V.pro = {
    render() {
      const sm = sim(); const R = rules(); const warn = sm.minW.cur < 0; const delta = sm.minW.cur - sm.minB.base;
      return `${L.subhead('Pro · Spaarregels')}
<section class="card prohero"><small class="mut">PRO-MODUS · SIMULATIE VAN 8 WEKEN</small><h2>${E(Math.abs(sm.saved))} <span>${sm.saved < 0 ? 'netto uit sparen gehaald' : 'extra gespaard'}</span></h2><p class="mut">Met ${R.filter(r => r.on).length} actieve regels verplaatst Lumo ${E(sm.movedOut)} naar sparen${sm.movedIn ? ` en haalde ${E(sm.movedIn)} terug om je saldo veilig te houden` : ''}.</p>
<div class="mt1"><div><small>Laagste saldo</small><b class="${warn ? 'warnt' : ''}">${E(sm.minW.cur)}</b><small>${L.dshort(sm.minW.d)}</small></div><div><small>Zonder regels</small><b>${E(sm.minB.base)}</b><small>${L.dshort(sm.minB.d)}</small></div><div><small>Spaargeld over 8 wkn</small><b class="pos">${E(sm.series[DAYS].sav)}</b><small>nu ${E(sm.sav0)}</small></div></div>
${warn ? `<p class="prwarn">⚠️ Met deze regels komt je saldo onder €&nbsp;0. Verhoog de grens van “Aanvullen uit sparen” of zet een regel uit.</p>` : `<p class="prok">✅ Je saldo blijft boven €&nbsp;0${sm.minW.cur < sm.minB.base - 1 ? `, ${E(sm.minB.base - sm.minW.cur)} lager dan zonder regels` : ''}.</p>`}</section>
${L.sec('Zo stroomt je geld', `<small class="mut">verwacht, 8 weken</small>`)}<section class="card pad">${flow(sm)}</section>
${L.sec('Verwacht saldo', `<small class="mut"><i class="plg1"></i> met regels &nbsp;<i class="plg2"></i> zonder</small>`)}<section class="card pad"><div id="pro-chart">${chart(sm)}</div><input type="range" class="prscrub" min="0" max="${DAYS}" value="0" data-in="proScrub" aria-label="Dag in de simulatie"><div id="pro-rd" class="prrd">${rd(sm, 0)}</div><p class="mut sm">Stippen = een regel is afgegaan. Sleep om een dag te bekijken.</p></section>
${L.sec('Je regels', `<small class="mut">tik om aan te passen</small>`)}<div class="prules">${R.map(r => ruleCard(r, sm)).join('')}</div>
${L.sec('Week voor week')}<section class="card list pws">${weeks(sm)}</section>
${L.sec('Wat gebeurt er precies?', `<small class="mut">eerste 12 acties</small>`)}<section class="card list pev">${sm.ev.slice(0, 12).map(e => `<div class="pe"><span class="pri s" style="--c:${RT[e.t].col}">${RT[e.t].ic}</span><div><b>${RT[e.t].n}</b><small>${L.dshort(e.d)} · ${e.dir === 'in' ? tname('sav') + ' → betaalrekening' : 'betaalrekening → ' + esc(tname(e.to))}</small></div><em class="${e.dir === 'in' ? 'warnt' : 'pos'}">${e.dir === 'in' ? '+' : '−'}${eur(e.amt)}</em></div>`).join('') || '<p class="empty">Nog geen acties — zet een regel aan.</p>'}</section>
<p class="mut sm prfoot">Gebaseerd op je voorspelde inkomen (${E(sm.inc)}), je vaste lasten en incasso’s, plus ± ${E(sm.vd * 30.44)} variabele uitgaven per maand uit je historie. Een impressie van de <b>SavingsRules</b>-service — niets wordt echt verplaatst.</p>`;
    }
  };
  function rd(sm, i) { const p = sm.series[i]; const ev = sm.ev.filter(e => e.i === i); return `<b>${L.WDL[pD(p.d).getDay()]} ${L.dshort(p.d)}</b> · saldo <b>${E(p.cur)}</b> <span class="mut">(zonder regels ${E(p.base)})</span> · spaargeld <b>${E(p.sav)}</b>${ev.length ? '<br>' + ev.map(e => `<span class="pchip" style="--c:${RT[e.t].col}">${RT[e.t].ic} ${e.dir === 'in' ? '+' : '−'}${eur(e.amt)}</span>`).join(' ') : ''}`; }
  const rerun = () => { S.proSim = null; L.render(true); };
  const find = id => rules().find(r => r.id === id);
  IN.proScrub = v => { const sm = sim(); const i = +v; const s = sm.series; const x = 6 + (W - 12) * i / DAYS; const ln = $('#pro-line'); if (ln) { ln.setAttribute('x1', x); ln.setAttribute('x2', x); } const r = $('#pro-rd'); if (r) r.innerHTML = rd(sm, i); };
  A.proTog = d => { const r = find(d.id); r.on = !r.on; rerun(); };
  A.proStep = d => { const r = find(d.id); const s = RT[r.t].steps.find(x => x[0] === d.k); r[d.k] = Math.max(s[3], Math.min(s[4], r2(r[d.k] + s[2] * +d.d))); rerun(); };
  A.proCyc = d => { const r = find(d.id); const [k, v] = RT[r.t].cyc; r[k] = v[(v.indexOf(r[k]) + 1) % v.length]; rerun(); };
  A.proCat = d => { const r = find(d.id); const c = varCats(); const all = c.length ? c : ['uitgaan', 'bezorgen']; r.cat = all[(all.indexOf(r.cat) + 1) % all.length]; rerun(); };
  A.proTo = d => { const r = find(d.id); const ids = ['sav'].concat((S.pots || []).map(g => g.id)); r.to = ids[(ids.indexOf(r.to) + 1) % ids.length]; rerun(); };
  L.api.SavingsRules = L.svc('SavingsRules', p => p.action === 'simulate' ? sim() : rules(), (r, p) => p.action + ' · ' + (p.action === 'simulate' ? E(r.saved) + ' gespaard' : r.length + ' regels'));
  L.proRow = `<button class="row" data-a="go" data-r="pro"><span class="te">🧪</span><span class="rm"><b>Pro: spaarregels</b><small>Regels visualiseren · 8 weken vooruit simuleren</small></span>${ic('chev', 18)}</button>`;
})();
