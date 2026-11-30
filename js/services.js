/* Lumo — servicelaag. Elke service = één call, gelogd in de API-inspector. */
(function () {
  'use strict';
  const L = window.Lumo; const { pD, fmtD, addD, addM, diffD, dim, TODAY } = L.dt;
  const S = (L.S = { pid: null, data: null, selected: new Set(), patterns: [], dds: [], sched: [], expected: [], pots: [], log: [], counts: {}, dismissed: new Set(), route: 'home', roast: false, onlog: null, seq: 100 });
  const M = L.M, CATS = L.CATS, PAR = L.PARENTS;
  const r2 = n => Math.round(n * 100) / 100;
  const sum = a => a.reduce((x, y) => x + y, 0);
  const median = a => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  /* ---------- logging wrapper ---------- */
  function svc(name, fn, summ) {
    return function (p) {
      p = p || {}; const t0 = performance.now(); const r = fn(p); const ms = performance.now() - t0;
      const e = { t: Date.now(), name, params: p, ms, summary: summ ? summ(r, p) : '', screen: S.route, action: p.action };
      S.log.unshift(e); if (S.log.length > 120) S.log.pop();
      S.counts[name] = (S.counts[name] || 0) + 1; if (S.onlog) S.onlog(e); return r;
    };
  }

  /* ---------- sessie ---------- */
  /* gedeelde gegevens: Ria is persona én 'de ander' van mantelzorger Marloes — dezelfde bron, acties zijn wederzijds zichtbaar */
  L.shared = L.shared || {};
  const SNAP = ['pid', 'data', 'cfg', 'selected', 'dds', 'sched', 'expected', 'pots', 'patterns', 'dismissed', 'log', 'counts', 'biz', '_memo'];
  L.snapshot = () => { const o = {}; SNAP.forEach(k => { o[k] = S[k]; }); return o; };
  L.restore = o => { SNAP.forEach(k => { S[k] = o[k]; }); if (S.cfg && S.cfg.extraM) L.addMerchants(S.cfg.extraM); };
  L.withPersona = function (pid, fn) {
    const mine = L.snapshot(); let r;
    try { if (L.shared[pid]) L.restore(L.shared[pid]); else { load0(pid); } r = fn(); L.shared[pid] = L.snapshot(); }
    finally { L.restore(mine); }
    return r;
  };
  L.load = function (pid) {
    if (S.pid === 'ria' && S.data) L.shared.ria = L.snapshot();
    if (pid === 'ria' && L.shared.ria) { L.restore(L.shared.ria); S.log = []; S.counts = {}; return; }
    load0(pid);
    if (pid === 'ria') L.shared.ria = L.snapshot();
  };
  function load0(pid) {
    S.pid = pid; S.data = L.generate(pid); S.cfg = S.data.cfg;
    S.selected = new Set(S.data.accounts.map(a => a.id));
    S.dds = S.data.dds; S.sched = S.data.sched; S.expected = S.data.expected; S.pots = S.data.pots;
    S.patterns = []; S.dismissed = new Set(); S.log = []; S.counts = {}; S._memo = {};
    detect();
    if (L.bizSetup) L.bizSetup();
    S.pots.forEach(syncPot);
  }
  const accById = id => S.data.accounts.find(a => a.id === id);
  L.accById = accById;
  const isCash = a => a && (a.type === 'payment' || a.type === 'external');
  const isIncome = t => t.a > 0 && L.isIncomeCat(t.cat);
  const isSpend = t => t.a < 0 && !L.isIncomeCat(t.cat) && !L.isTransferCat(t.cat) && !t.transfer;
  L.isSpend = isSpend; L.isIncome = isIncome;
  const accSel = p => p && p.accounts ? new Set(p.accounts) : S.selected;
  const inSel = (t, set) => set.has(t.acc);
  L.balanceOf = a => {
    if (a.type === 'payment' || a.type === 'external') return r2(a.open + sum(S.data.tx.filter(t => t.acc === a.id).map(t => t.a)));
    if (a.type === 'savings') return r2(a.open + sum(S.data.tx.filter(t => t.acc === a.id).map(t => t.a)));
    if (a.type === 'invest') return a.value; if (a.type === 'mortgage') return -a.debt; return 0;
  };
  L.cashBalance = set => sum(S.data.accounts.filter(a => isCash(a) && (set || S.selected).has(a.id)).map(L.balanceOf));

  /* ---------- financiële maand (start op salarisdag) ---------- */
  const PD = () => S.cfg.payday || 1;
  const adjStart = (y, m) => { const d = new Date(y, m, Math.min(PD(), dim(y, m)), 12); if (PD() > 3) { const wd = d.getDay(); if (wd === 6) d.setDate(d.getDate() - 1); if (wd === 0) d.setDate(d.getDate() - 2); } return fmtD(d); };
  const mIdx = date => { const d = pD(date); const i = d.getFullYear() * 12 + d.getMonth(); return date >= adjStart(d.getFullYear(), d.getMonth()) ? i : i - 1; };
  const startOf = i => adjStart(Math.floor(i / 12), i % 12);
  // financiële maand: start op de (werkdag-gecorrigeerde) salarisdag
  L.fmBounds = (date, off) => { const i = mIdx(date) + (off || 0); return [startOf(i), addD(startOf(i + 1), -1)]; };
  function weekStart(date) { const d = pD(date); const wd = (d.getDay() + 6) % 7; return addD(date, -wd); }
  function isoWeek(date) { const d = pD(date); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); }
  L.periodRange = (gran, off) => {
    off = off || 0;
    if (gran === 'week') { const s = addD(weekStart(TODAY), off * 7); return [s, addD(s, 6)]; }
    if (gran === 'month') { const d = pD(TODAY); const s = fmtD(new Date(d.getFullYear(), d.getMonth() + off, 1, 12)); return [s, addD(addM(s, 1, 1), -1)]; }
    return L.fmBounds(TODAY, off);
  };
  const MON = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  L.MON = MON;
  function bucketLabel(gran, from) { const d = pD(from); if (gran === 'week') return 'wk ' + isoWeek(from); if (gran === 'month') return MON[d.getMonth()]; return d.getDate() + ' ' + MON[d.getMonth()]; }

  /* ================================================================
     SERVICE 1 — SearchTransactions
     ================================================================ */
  const SearchTransactions = svc('SearchTransactions', p => {
    const set = accSel(p); const q = (p.q || '').toLowerCase().trim();
    let r = S.data.tx.filter(t => set.has(t.acc));
    if (!p.transfers) r = r.filter(t => !t.transfer);
    if (p.from) r = r.filter(t => t.d >= p.from); if (p.to) r = r.filter(t => t.d <= p.to);
    if (p.category) r = r.filter(t => t.cat === p.category);
    if (p.parent) r = r.filter(t => (CATS[t.cat] || {}).p === p.parent);
    if (p.merchant) r = r.filter(t => t.m === p.merchant);
    if (p.tag) r = r.filter(t => t.tags.includes(p.tag));
    if (p.dir === 'in') r = r.filter(t => t.a > 0); if (p.dir === 'out') r = r.filter(t => t.a < 0);
    if (p.min != null) r = r.filter(t => Math.abs(t.a) >= p.min); if (p.max != null) r = r.filter(t => Math.abs(t.a) <= p.max);
    if (q) r = r.filter(t => { const m = M[t.m] || {}; return (m.n || '').toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q) || t.tags.some(x => x.includes(q)) || ((CATS[t.cat] || {}).n || '').toLowerCase().includes(q) || String(Math.abs(t.a)).includes(q); });
    const total = r.length; const s = r2(sum(r.map(t => t.a)));
    return { total, sum: s, items: r.slice(0, p.limit || 500) };
  }, (r, p) => r.total + ' transacties · Σ ' + L.eur(r.sum));

  /* ================================================================
     SERVICE 2 — RetrieveHistory (historische saldi)
     ================================================================ */
  const RetrieveHistory = svc('RetrieveHistory', p => {
    const set = accSel(p); const types = p.types || ['payment', 'external'];
    const accs = S.data.accounts.filter(a => set.has(a.id) && types.includes(a.type)); const ids = new Set(accs.map(a => a.id));
    let bal = sum(accs.map(L.balanceOf)); const byd = {};
    S.data.tx.forEach(t => { if (ids.has(t.acc)) byd[t.d] = (byd[t.d] || 0) + t.a; });
    const days = p.days || 90; const out = [];
    for (let i = 0; i <= days; i++) { const d = addD(TODAY, -i); out.push({ date: d, balance: r2(bal) }); bal -= (byd[d] || 0); }
    return out.reverse();
  }, r => r.length + ' dagsaldi · nu ' + L.eur(r[r.length - 1].balance));

  /* ================================================================
     SERVICE 3/4 — AmountsByCategory / AmountsByMerchant
     ================================================================ */
  const AmountsByCategory = svc('AmountsByCategory', p => {
    const set = accSel(p); const level = p.level || 'parent'; const acc = {};
    const tx = S.data.tx.filter(t => set.has(t.acc) && isSpend(t) && t.d >= p.from && t.d <= p.to && (!p.parent || (CATS[t.cat] || {}).p === p.parent));
    tx.forEach(t => { const k = level === 'parent' ? CATS[t.cat].p : t.cat; (acc[k] = acc[k] || { id: k, amount: 0, count: 0 }); acc[k].amount += -t.a; acc[k].count++; });
    const rows = Object.values(acc).map(x => { const meta = level === 'parent' ? PAR[x.id] : CATS[x.id]; return Object.assign(x, { amount: r2(x.amount), name: meta.n, icon: meta.i, color: level === 'parent' ? meta.c : L.catColor(x.id), parent: level === 'parent' ? x.id : meta.p }); }).sort((a, b) => b.amount - a.amount);
    const total = r2(sum(rows.map(r => r.amount))); rows.forEach(r => r.share = total ? r.amount / total : 0);
    return { total, rows, from: p.from, to: p.to };
  }, r => r.rows.length + ' categorieën · ' + L.eur(r.total));

  const AmountsByMerchant = svc('AmountsByMerchant', p => {
    const set = accSel(p); const acc = {};
    S.data.tx.filter(t => set.has(t.acc) && isSpend(t) && t.d >= p.from && t.d <= p.to && (!p.category || t.cat === p.category) && (!p.parent || (CATS[t.cat] || {}).p === p.parent) && !(M[t.m] || {}).person)
      .forEach(t => { (acc[t.m] = acc[t.m] || { id: t.m, amount: 0, count: 0 }); acc[t.m].amount += -t.a; acc[t.m].count++; });
    const rows = Object.values(acc).map(x => Object.assign(x, { amount: r2(x.amount), name: M[x.id].n })).sort((a, b) => b.amount - a.amount).slice(0, p.limit || 12);
    return { total: r2(sum(rows.map(r => r.amount))), rows };
  }, r => r.rows.length + ' winkels · top: ' + (r.rows[0] ? r.rows[0].name : '—'));

  /* ================================================================
     SERVICE 5 — TransactionSeries (week / maand / financiële maand)
     ================================================================ */
  const TransactionSeries = svc('TransactionSeries', p => {
    const set = accSel(p); const gran = p.granularity || 'month'; const n = p.count || 6; const keys = p.keys || 'total';
    const buckets = []; for (let o = -(n - 1); o <= 0; o++) { const [from, to] = L.periodRange(gran, o); buckets.push({ from, to, label: bucketLabel(gran, from), by: {}, total: 0, current: o === 0 }); }
    const lo = buckets[0].from;
    const filter = p.dir === 'in' ? isIncome : isSpend;
    S.data.tx.forEach(t => {
      if (!set.has(t.acc) || !filter(t) || t.d < lo || t.d > buckets[n - 1].to) return;
      if (p.parent && CATS[t.cat].p !== p.parent) return; if (p.category && t.cat !== p.category) return; if (p.merchant && t.m !== p.merchant) return;
      const b = buckets.find(x => t.d >= x.from && t.d <= x.to); if (!b) return; const v = Math.abs(t.a); b.total += v;
      const ks = keys === 'parent' ? [CATS[t.cat].p] : keys === 'category' ? [t.cat] : keys === 'merchant' ? [t.m] : keys === 'tag' ? t.tags : [];
      ks.forEach(k => b.by[k] = (b.by[k] || 0) + v);
    });
    buckets.forEach(b => b.total = r2(b.total));
    return { granularity: gran, keys, buckets };
  }, r => r.granularity + ' · ' + r.buckets.length + ' perioden · laatste ' + L.eur(r.buckets[r.buckets.length - 1].total));

  /* ================================================================
     Patroonherkenning (basis voor Predictions & UpcomingPayments)
     ================================================================ */
  function detect() {
    const prev = new Map(S.patterns.map(p => [p.key, p]));
    const groups = {};
    S.data.tx.forEach(t => {
      const m = M[t.m]; if (!m || !t.m) return;
      if (m.person && !m.pot && !m.track && !['peterov', 'kids', 'eigenloon'].includes(t.m)) return;
      const k = t.m + '|' + t.acc + '|' + (t.a > 0 ? 'in' : 'out'); (groups[k] = groups[k] || []).push(t);
    });
    const out = []; let n = 0;
    Object.entries(groups).forEach(([key, list]) => {
      if (list.length < 3) return; list.sort((a, b) => a.d.localeCompare(b.d));
      const ds = list.map(t => t.d); const iv = ds.slice(1).map((d, i) => diffD(d, ds[i])); const med = median(iv);
      if (med < 6) return;
      let freq = 'every', step = Math.round(med), tol = Math.max(2, med * 0.12);
      if (med >= 27 && med <= 34) { freq = 'monthly'; step = 1; tol = 4; } else if (med >= 85 && med <= 98) { freq = 'quarterly'; step = 3; tol = 7; } else if (med >= 6 && med <= 8) { freq = 'weekly'; step = 7; tol = 1.5; }
      const reg = iv.filter(x => Math.abs(x - med) <= tol).length / iv.length;
      const amts = list.map(t => Math.abs(t.a)); const mean = sum(amts) / amts.length; const sd = Math.sqrt(sum(amts.map(a => (a - mean) ** 2)) / amts.length); const cv = sd / mean;
      const stab = 1 - Math.min(1, cv / 0.3); const nf = Math.min(1, (list.length - 2) / 6);
      const conf = Math.min(0.99, 0.3 + 0.35 * reg + 0.2 * stab + 0.15 * nf);
      if (reg < 0.38 || conf < 0.55) return;
      const last = list[list.length - 1]; const day = pD(last.d).getDate();
      const devs = iv.map(x => x - med); const early = Math.min(3, Math.max(0, Math.round(-Math.min(0, ...devs)))); const late = Math.min(5, Math.max(1, Math.round(Math.max(0, ...devs))));
      const mm = M[last.m]; const approx = cv > 0.08;
      const ex = prev.get(key);
      const p = {
        id: ex ? ex.id : 'p' + (++n + S.seq), key, m: last.m, acc: last.acc, dir: last.a > 0 ? 1 : -1, freq, step, day, amount: approx ? r2(median(amts)) : r2(amts[amts.length - 1]), approx,
        conf: r2(conf), status: ex ? ex.status : (conf >= 0.88 || mm.pot ? 'certain' : 'suggested'), early, late, last: last.d, lastAmt: last.a, cat: last.cat, sub: !!(mm.sub && ['monthly', 'quarterly'].includes(freq)), count: list.length, tx: list.slice(-6).map(t => t.id), transfer: !!last.transfer
      };
      p.next = nextDate(p, last.d); out.push(p);
    });
    // behoud handmatige patronen
    S.patterns.filter(p => p.manual).forEach(p => out.push(p));
    S.patterns = out;
  }
  function stepFrom(p, d) { return p.freq === 'monthly' ? addM(d, 1, p.day) : p.freq === 'quarterly' ? addM(d, 3, p.day) : addD(d, p.step); }
  function nextDate(p, last) { return stepFrom(p, last); }
  function* occurrences(p, from, to) {
    let d = p.next, guard = 0; const lo = addD(from, -p.late);
    if (p.freq === 'every' || p.freq === 'weekly') { while (d < lo && guard++ < 60) d = stepFrom(p, d); }
    else { // maandelijks: één gemiste tonen, rest overslaan
      while (stepFrom(p, d) < lo && guard++ < 60) d = stepFrom(p, d);
    }
    while (d <= to && guard++ < 200) { yield d; d = stepFrom(p, d); }
  }

  /* ================================================================
     SERVICE 6 — UpcomingPayments (voorspeld + incasso + gepland + verwacht)
     ================================================================ */
  function stateFor(date, late, status) {
    if (status === 'refused') return 'refused';
    if (date < TODAY) return diffD(TODAY, date) <= late ? 'late' : 'missed';
    return date === TODAY ? 'today' : 'upcoming';
  }
  function upcoming(p) {
    p = p || {}; const set = accSel(p); const to = p.to || addD(TODAY, 45); const from = p.from || TODAY; const items = [];
    const typeOk = id => { const a = accById(id); return a && a.type !== 'savings' && a.type !== 'invest' && a.type !== 'mortgage' && set.has(id); };
    const schedMs = new Set(S.sched.filter(s => s.freq !== 'once').map(s => s.m)); const excl = new Set(p.exclude || []);
    S.patterns.forEach(pt => {
      if (pt.status === 'rejected' || !typeOk(pt.acc)) return; if (schedMs.has(pt.m) && !pt.manual) return; if (pt.m.startsWith('pot_') && S.pots.some(g => g.adaptive && 'pot_' + g.id === pt.m)) return;
      const sugg = pt.status === 'suggested'; let missedShown = false;
      for (const d of occurrences(pt, from, to)) {
        if (S.dds.some(x => x.m === pt.m && x.status !== 'refused' && Math.abs(diffD(x.date, d)) <= 6)) continue; // incasso overschrijft voorspelling
        if (S.expected.some(e => e.m === pt.m && e.status === 'open' && Math.abs(diffD(e.date, d)) <= 10)) continue; // concrete verwachting (bv. verstuurde factuur) overschrijft het patroon
        const st = stateFor(d, pt.late); if (st === 'missed') { if (missedShown) continue; missedShown = true; }
        if (st === 'missed' && pt.freq !== 'monthly' && pt.freq !== 'quarterly') continue;
        items.push({ id: pt.id + '@' + d, kind: 'prediction', pid: pt.id, date: d, amount: pt.dir * pt.amount, approx: pt.approx, m: pt.m, name: M[pt.m].n, cat: pt.cat, acc: pt.acc, state: st, suggestion: sugg, conf: pt.conf, early: pt.early, late: pt.late, sub: pt.sub, manual: !!pt.manual, transfer: pt.transfer, note: pt.note });
      }
    });
    S.dds.forEach(x => { if (!typeOk(x.acc || 'pay') || x.date > to) return; items.push({ id: x.id, kind: 'directdebit', date: x.date, amount: x.a, m: x.m, name: M[x.m].n, cat: M[x.m].cat, acc: x.acc || 'pay', state: stateFor(x.date, 0, x.status), ref: x.ref, mandate: x.mandate, flag: x.flag, status: x.status, late: 0, early: 0 }); });
    S.sched.forEach(s => {
      const acc = s.acc || 'pay'; if (!typeOk(acc) || excl.has(s.id)) return;
      const push = (d, a) => items.push({ id: s.id + '@' + d, kind: 'scheduled', sid: s.id, date: d, amount: a != null ? a : s.a, m: s.m, name: M[s.m] ? M[s.m].n : s.to, cat: (M[s.m] || {}).cat, acc, state: d === TODAY ? 'today' : 'upcoming', note: s.note, freq: s.freq, late: 0, early: 0, transfer: s.tr, pot: s.pot, adaptive: !!s.dates });
      if (s.dates) { s.dates.forEach(x => { if (x.date >= from && x.date <= to) push(x.date, -x.amount); }); return; } // meebewegend potje: exact het plan
      if (s.freq === 'once') { if (s.date >= from && s.date <= to) push(s.date); return; }
      let d = s.freq === 'weekly' ? (() => { let x = TODAY; while (pD(x).getDay() !== s.d) x = addD(x, 1); return x; })() : (() => { let x = addM(TODAY, 0, s.d); if (x < TODAY) x = addM(x, 1, s.d); return x; })();
      let g = 0; while (d <= to && g++ < 80) { if (d >= from) push(d); d = s.freq === 'weekly' ? addD(d, 7) : addM(d, 1, s.d); }
    });
    S.expected.forEach(e => {
      if (e.status !== 'open' || !typeOk(e.acc || 'pay')) return; const st = e.date < TODAY ? (diffD(TODAY, e.date) <= 4 ? 'late' : 'missed') : e.date === TODAY ? 'today' : 'upcoming';
      if (e.date > to) return; items.push({ id: e.id, kind: 'expected', eid: e.id, date: e.date, amount: e.a, m: e.m, name: e.label, cat: (M[e.m] || {}).cat, acc: e.acc || 'pay', state: st, note: e.note, include: e.include, late: 4, early: 0, inv: !!e.inv });
    });
    return items.sort((a, b) => a.date.localeCompare(b.date) || a.amount - b.amount);
  }
  L._upcoming = upcoming;
  const UpcomingPayments = svc('UpcomingPayments', upcoming, (r) => r.length + ' items · ' + ['prediction', 'directdebit', 'scheduled', 'expected'].map(k => r.filter(i => i.kind === k).length + ' ' + { prediction: 'voorspeld', directdebit: 'incasso', scheduled: 'gepland', expected: 'verwacht' }[k]).join(', '));

  /* ================================================================
     SERVICE 7 — UpcomingBalances (verwachte saldi)
     ================================================================ */
  const ubRaw = p => {
    const set = accSel(p); const days = p.days || 35; const items = upcoming({ accounts: p.accounts, to: addD(TODAY, days), exclude: p.exclude });
    const allCash = S.data.accounts.filter(isCash).every(a => set.has(a.id));
    const counts = it => !(it.suggestion && !p.includeSuggestions) && it.state !== 'refused' && it.state !== 'missed' && !(it.kind === 'expected' && !it.include) && !(it.cat === 'interne' && allCash);
    const byd = {}; items.filter(counts).forEach(it => { const d = it.state === 'late' ? addD(TODAY, 1) : it.date; if (d >= TODAY) byd[d] = (byd[d] || 0) + it.amount; });
    let bal = L.cashBalance(set); const pts = [];
    for (let i = 0; i <= days; i++) { const d = addD(TODAY, i); bal += (byd[d] || 0); pts.push({ date: d, balance: r2(bal), delta: r2(byd[d] || 0) }); }
    const min = pts.reduce((a, b) => b.balance < a.balance ? b : a, pts[0]);
    return { start: r2(L.cashBalance(set)), points: pts, min, end: pts[pts.length - 1], items };
  };
  const UpcomingBalances = svc('UpcomingBalances', ubRaw, r => 'min ' + L.eur(r.min.balance) + ' op ' + r.min.date + ' · einde ' + L.eur(r.end.balance));

  /* ---------- Vrij te besteden (samengesteld uit bovenstaande services) ---------- */
  L.nextPayday = function () {
    const cfg = S.cfg; if (cfg.horizon) return addD(TODAY, cfg.horizon);
    const inc = S.patterns.filter(p => p.dir > 0 && ['salaris', 'uitkering'].includes(p.cat) && p.status !== 'rejected');
    const mx = Math.max(0, ...inc.map(p => p.amount)); const cand = inc.filter(p => p.amount >= mx * 0.5 && !p.transfer).flatMap(p => [...occurrences(p, TODAY, addD(TODAY, 60))].filter(d => d >= TODAY));
    const nxt = addD(L.fmBounds(TODAY, 0)[1], 1); return cand.length ? cand.sort()[0] : nxt;
  };
  L.safeToSpend = function () {
    const nextPay = L.nextPayday(); const days = Math.max(1, diffD(nextPay, TODAY));
    const up = UpcomingPayments({ to: addD(nextPay, -1) });
    const allCash = S.data.accounts.filter(isCash).every(a => S.selected.has(a.id));
    const valid = up.filter(i => !i.suggestion && i.state !== 'refused' && i.state !== 'missed' && !(i.kind === 'expected' && !i.include) && !(i.cat === 'interne' && allCash) && !(i.kind === 'prediction' && i.amount > 0 && ['salaris'].includes(i.cat) && S.cfg.horizon));
    const out = sum(valid.filter(i => i.amount < 0).map(i => i.amount)); const inn = sum(valid.filter(i => i.amount > 0).map(i => i.amount));
    const bal = L.cashBalance(); const buffer = S.cfg.buffer || 50;
    const safe = bal + out + inn - buffer; const perDay = safe / days;
    const today = S.data.tx.filter(t => t.d === TODAY && S.selected.has(t.acc) && isSpend(t) && !t.rid);
    const spentToday = -sum(today.map(t => t.a));
    return { safe: r2(safe), perDay: r2(perDay), days, nextPay, bal: r2(bal), out: r2(out), inn: r2(inn), buffer, spentToday: r2(spentToday), items: valid, todayTx: today };
  };

  /* ================================================================
     SERVICE 8 — Predictions (accept / reject / create / remove)
     ================================================================ */
  const Predictions = svc('Predictions', p => {
    const find = id => S.patterns.find(x => x.id === id);
    switch (p.action) {
      case 'list': return S.patterns.filter(x => !p.status || x.status === p.status);
      case 'accept': { const x = find(p.id); if (x) x.status = 'accepted'; return x; }
      case 'reject': { const x = find(p.id); if (x) x.status = 'rejected'; return x; }
      case 'restore': { const x = find(p.id); if (x) x.status = x.conf >= 0.88 ? 'certain' : 'suggested'; return x; }
      case 'remove': { const i = S.patterns.findIndex(x => x.id === p.id); const x = S.patterns[i]; if (i >= 0) S.patterns.splice(i, 1); return x; }
      case 'create': {
        let mid = p.m; if (!mid) { mid = 'cust' + (++S.seq); M[mid] = { id: mid, n: p.label || 'Eigen patroon', t: (p.label || 'E').slice(0, 2), c: '#7C5CFF', cat: p.cat || 'kosten', sub: false, online: false, person: false }; }
        const date = p.next || addD(TODAY, 7); const freq = p.freq || 'monthly';
        const x = { id: 'p' + (++S.seq), key: 'manual' + S.seq, m: mid, acc: p.acc || 'pay', dir: p.amount > 0 ? 1 : -1, freq, step: freq === 'weekly' ? 7 : freq === 'quarterly' ? 3 : 1, day: pD(date).getDate(), amount: Math.abs(p.amount), approx: false, conf: 1, status: 'manual', manual: true, early: 0, late: 2, next: date, last: null, cat: p.cat || M[mid].cat, sub: !!p.sub, count: 0, tx: [] };
        S.patterns.push(x); return x;
      }
      default: return null;
    }
  }, (r, p) => p.action + (r && r.m ? ' · ' + M[r.m].n : '') + (p.action === 'list' ? ' · ' + r.length : ''));

  /* ================================================================
     SERVICE 9 — LifeGoal (CRUD + haalbaarheidscheck)
     ================================================================ */
  L.cashflow = function () {
    const set = S.selected; let inc = 0, sp = 0, sv = 0; const per = [];
    for (let o = -3; o <= -1; o++) {
      const [f, t] = L.fmBounds(TODAY, o); let i = 0, s = 0, v = 0;
      S.data.tx.forEach(x => { if (!set.has(x.acc) || x.d < f || x.d > t) return; if (isIncome(x)) i += x.a; else if (isSpend(x)) s -= x.a; else if (x.transfer && x.cat === 'sparen' && x.a < 0 && isCash(accById(x.acc))) v -= x.a; });
      inc += i; sp += s; sv += v; per.push({ f, t, i, s, v });
    }
    const avg = k => r2(k / 3); return { income: avg(inc), spend: avg(sp), saved: avg(sv), headroom: Math.max(0, avg(inc - sp - sv)), per };
  };
  function monthsBetween(a, b) { return Math.max(0.1, diffD(b, a) / 30.44); }
  /* ---------- meebewegend spaardoel ---------- */
  const GC = () => L.GoalCalc;
  const executedToday = g => S.data.tx.some(t => t.pot === g.id && t.d === TODAY && t.auto && t.a < 0);
  function potPlan(g, over) {
    const o = Object.assign({ target: g.target, current: g.current, today: TODAY, until: g.date, day: g.day, skipToday: executedToday(g) }, over || {});
    return GC().plan(o);
  }
  L.potPlan = potPlan;
  function syncPot(g) {
    if (!g.day) g.day = Math.min(28, (S.cfg.payday || 1) + 1 > 28 ? 2 : (S.cfg.payday || 1) + 1);
    if (!g.from) g.from = (S.data.accounts.find(a => a.type === 'payment') || {}).id;
    let s = S.sched.find(x => x.pot === g.id);
    if (!g.adaptive) { if (s) { delete s.dates; s.a = -g.inlay; s.d = g.day; s.acc = g.from; s.note = 'Inleg ' + g.n; } return null; }
    const p = potPlan(g); g.plan = p; g.inlay = p.status === 'ok' ? p.amount : 0;
    if (!s) { s = { id: 'sg' + g.id, m: 'pot_' + g.id, freq: 'monthly', tr: true, pot: g.id }; S.sched.push(s); }
    Object.assign(s, { a: -g.inlay, d: g.day, acc: g.from, note: 'Slimme inleg ' + g.n, dates: p.dates });
    return p;
  }
  L.syncPot = syncPot;
  const histAdd = (g, e) => { g.history = g.history || []; g.history.unshift(Object.assign({ d: TODAY, t: Date.now() }, e)); };
  L.potCushion = () => Math.max(50, Math.min(S.cfg.buffer || 50, 300));
  L.accShared = id => { const a = accById(id); return a && a.shared ? a.shared : null; };
  /* betaalbaarheid van een inleg op het overboekmoment, getoetst op de bronrekening */
  function potAfford(g, amount, over) {
    over = over || {}; const from = over.from || g.from; const pl = over.plan || potPlan(g, over); const date = over.date || (pl.next && pl.next.date);
    if (!date || !(amount > 0)) return { level: 'green', none: true, amount: amount || 0, plan: pl };
    const days = Math.min(120, diffD(date, TODAY) + 28);
    const ub = (over.quiet ? ubRaw : UpcomingBalances)({ accounts: [from], days, exclude: ['sg' + g.id] });
    const pt = ub.points.find(x => x.date === date) || ub.points[0]; const win = ub.points.filter(x => x.date >= date && x.date <= addD(date, 27));
    const room = Math.min(...win.map(x => x.balance)); const cushion = L.potCushion();
    const r = GC().afford({ amount, room, cushion });
    const sts = over.quiet ? { safe: null } : L.safeToSpend();
    return Object.assign(r, { amount, date, balance: r2(pt.balance), after: r2(pt.balance - amount), room: r2(room), cushion, from, accName: (accById(from) || {}).name, shared: L.accShared(from), plan: pl, safe: sts.safe });
  }
  L.potAfford = potAfford;
  /* oplossingen bij oranje/rood: termijn verlengen, extra storting, partnerbijdrage, andere dag */
  L.potFixes = function (g, aff, over) {
    over = over || {}; const pl = aff.plan; if (!pl || pl.status !== 'ok') return [];
    const base = { target: over.target || g.target, current: over.current != null ? over.current : g.current, today: TODAY, until: over.date || g.date, day: over.day || g.day, skipToday: executedToday(g) };
    const out = []; const max = aff.maxGreen;
    const ext = max > 0 ? GC().extendFor(base, max, 18) : null;
    if (ext) out.push({ id: 'ext', icon: '🗓️', t: `Verleng met ${ext.months} maand${ext.months > 1 ? 'en' : ''}`, d: `Inleg wordt ${L.eur0(ext.plan.amount)} · klaar ${L.dshort(ext.until)} ${ext.until.slice(0, 4)}`, a: 'potFix', fix: { date: ext.until } });
    if (max > 0 && pl.n > 0) { const need = Math.ceil(Math.max(0, base.target - base.current - max * pl.n)); const sa = S.data.accounts.find(a => a.type === 'savings'); const free = sa ? L.balanceOf(sa) - S.pots.reduce((s2, x) => s2 + x.current, 0) : 0; if (need > 0) out.push({ id: 'dep', icon: '💶', t: `Stort eenmalig ${L.eur0(need)} extra`, d: `Dan daalt je inleg naar ±${L.eur0(max)}` + (free > need ? ' · kan uit je vrije spaargeld' : ''), a: 'potDepositOpen', amt: need }); }
    const sh = L.accShared(aff.from);
    if (sh && sh.length > 1) { const gap = Math.ceil(Math.max(0, aff.amount - Math.max(0, aff.room - aff.cushion)) / 10) * 10; const other = sh[sh.length - 1]; out.push({ id: 'partner', icon: '🤝', t: `Vraag ${other.n} ${L.eur0(Math.max(gap, 50))} extra bij te dragen`, d: `Via de gezamenlijke rekening, vóór ${L.dshort(aff.date)}`, a: 'potPartner', amt: Math.max(gap, 50) }); }
    else { const alt = S.data.accounts.filter(a => (a.type === 'payment' || a.type === 'external') && a.id !== aff.from && a.shared); if (alt[0]) out.push({ id: 'src', icon: '🤝', t: `Laat ${alt[0].name} meebetalen`, d: 'Gedeelde rekening als bron', a: 'potFix', fix: { from: alt[0].id } }); }
    // andere dag: zoek de dag met de meeste marge (bij voorkeur vlak na salaris)
    let best = null; [1, 2, 3, 5, 8, 10, 12, 15, 18, 20, 22, 24, 25, 26, 27, 28].forEach(day => { if (day === base.day) return; const p2 = GC().plan(Object.assign({}, base, { day })); if (p2.status !== 'ok') return; const a2 = potAfford(g, p2.amount, Object.assign({}, over, { day, plan: p2, date: p2.next.date, quiet: true })); const score = a2.margin - (a2.level === 'red' ? 1e6 : 0); if (a2.level !== 'red' && (!best || score > best.score)) best = { day, score, a2, p2 }; });
    if (best && best.a2.margin > aff.margin + 20) out.push({ id: 'day', icon: '📆', t: `Kies de ${best.day}e als overboekdag`, d: `${best.a2.level === 'green' ? 'Past ruim' : 'Past net'} · inleg ${L.eur0(best.p2.amount)}`, a: 'potFix', fix: { day: best.day } });
    return out.slice(0, 4);
  };
  function goalStatus(g) {
    if (g.adaptive && GC()) {
      const p = potPlan(g); const ok = p.status === 'ok' || p.status === 'done'; const ml0 = monthsBetween(TODAY, g.date);
      return { months: ml0, projected: ok ? g.target : g.current, required: p.status === 'ok' ? p.amount : r2(p.catchUp), eta: p.doneDate || g.date, onTrack: ok, gap: ok ? 0 : r2(p.catchUp), pct: Math.min(1, g.current / g.target), behindDays: ok ? 0 : Math.max(0, diffD(TODAY, g.date)), aheadDays: 0, plan: p, adaptive: true };
    }
    const ml = monthsBetween(TODAY, g.date); const proj = r2(g.current + g.inlay * ml); const need = Math.max(0, (g.target - g.current) / ml);
    const monthsNeeded = g.inlay > 0 ? Math.ceil(Math.max(0, g.target - g.current) / g.inlay) : null; const eta = monthsNeeded == null ? null : addM(TODAY, monthsNeeded, 1);
    const on = proj >= g.target - 1; return { months: ml, projected: proj, required: r2(need), eta, onTrack: on, gap: r2(Math.max(0, g.target - proj)), pct: Math.min(1, g.current / g.target), behindDays: eta ? Math.max(0, diffD(eta, g.date)) : null, aheadDays: eta && on ? Math.max(0, diffD(g.date, eta)) : 0 };
  }
  L.goalStatus = goalStatus;
  const LifeGoal = svc('LifeGoal', p => {
    switch (p.action) {
      case 'list': return S.pots.map(g => Object.assign({}, g, { status: goalStatus(g) }));
      case 'create': {
        const id = 'g' + (++S.seq); const payAcc = p.from || S.data.accounts.find(a => a.type === 'payment').id; const adaptive = p.adaptive !== false;
        const g = { id, n: p.n, i: p.i || '🎯', c: p.c || '#7C5CFF', acc: 'save', target: p.target, date: p.date, inlay: p.inlay || 0, initial: p.initial || 0, start: TODAY, current: p.initial || 0, adaptive, day: p.day, from: payAcc, history: [] };
        M['pot_' + id] = { id: 'pot_' + id, n: 'Potje: ' + g.n, t: g.i, c: g.c, cat: 'sparen', person: true, pot: true };
        S.pots.push(g);
        if (g.initial > 0) { S.data.tx.unshift({ id: 'tn' + id, d: TODAY, a: -g.initial, m: 'pot_' + id, acc: payAcc, cat: 'sparen', transfer: true, pot: id, geo: null, tags: [], note: 'Startbedrag' }, { id: 'tm' + id, d: TODAY, a: g.initial, m: 'pot_' + id, acc: 'save', cat: 'sparen', transfer: true, pot: id, geo: null, tags: [] }); }
        if (!adaptive && g.inlay > 0) S.sched.push({ id: 'sg' + id, m: 'pot_' + id, a: -g.inlay, freq: 'monthly', d: g.day || Math.min(28, (S.cfg.payday || 1) + 1 > 28 ? 2 : (S.cfg.payday || 1) + 1), note: 'Inleg ' + g.n, acc: payAcc, tr: true, pot: id });
        syncPot(g); histAdd(g, { kind: 'create', to: g.inlay, note: 'Potje aangemaakt' + (adaptive ? ' · meebewegend' : ' · vaste inleg') });
        return Object.assign({}, g, { status: goalStatus(g) });
      }
      case 'update': {
        const g = S.pots.find(x => x.id === p.id); if (!g) return null; const before = g.inlay; const patch = p.patch || {};
        const kind = 'adaptive' in patch ? 'toggle' : patch.target != null && patch.target !== g.target ? 'target' : patch.date && patch.date !== g.date ? 'date' : patch.day && patch.day !== g.day ? 'day' : patch.from && patch.from !== g.from ? 'source' : 'inlay';
        const old = { target: g.target, date: g.date, day: g.day, from: g.from };
        Object.assign(g, patch); syncPot(g); const s = S.sched.find(x => x.pot === g.id); if (s && !g.adaptive) s.a = -g.inlay;
        if (!s && !g.adaptive && g.inlay > 0) S.sched.push({ id: 'sg' + g.id, m: 'pot_' + g.id, a: -g.inlay, freq: 'monthly', d: g.day, note: 'Inleg ' + g.n, acc: g.from, tr: true, pot: g.id });
        if (before !== g.inlay || kind !== 'inlay') histAdd(g, { kind, from: before, to: g.inlay, old, note: p.note });
        return Object.assign({}, g, { status: goalStatus(g), from: before, to: g.inlay, kind });
      }
      case 'deposit': case 'withdraw': {
        const g = S.pots.find(x => x.id === p.id); if (!g) return null; const sign = p.action === 'deposit' ? 1 : -1; const amt = r2(Math.min(Math.abs(+p.amount || 0), sign < 0 ? g.current : 1e9)); if (!amt) return null;
        const src = p.from || g.from; const before = g.inlay; const ts = Date.now();
        S.data.tx.unshift({ id: 'pd' + ts, d: TODAY, a: -sign * amt, m: 'pot_' + g.id, acc: src, cat: 'sparen', transfer: true, pot: g.id, geo: null, tags: [], note: sign > 0 ? 'Extra storting' : 'Opname uit potje' }, { id: 'pe' + ts, d: TODAY, a: sign * amt, m: 'pot_' + g.id, acc: 'save', cat: 'sparen', transfer: true, pot: g.id, geo: null, tags: [] });
        g.current = r2(g.current + sign * amt); syncPot(g);
        histAdd(g, { kind: p.action, amt, from: before, to: g.inlay, note: p.note });
        return Object.assign({}, g, { status: goalStatus(g), from: before, to: g.inlay, amt });
      }
      case 'recalc': { const g = S.pots.find(x => x.id === p.id); if (!g) return null; const before = g.inlay; syncPot(g); return { id: g.id, from: before, to: g.inlay, plan: g.plan }; }
      case 'plan': {
        // preview zonder iets te wijzigen: { id, change (+storting / −opname), patch }
        const g = S.pots.find(x => x.id === p.id); if (!g) return null; const pa = p.patch || {};
        const before = potPlan(g); const after = potPlan(g, { current: r2(g.current + (+p.change || 0)), target: pa.target || g.target, until: pa.date || g.date, day: pa.day || g.day });
        return { before, after, from: before.amount, to: after.amount };
      }
      case 'afford': { const g = S.pots.find(x => x.id === p.id); if (!g) return null; return potAfford(g, p.amount != null ? p.amount : g.inlay, p.over); }
      case 'remove': { const i = S.pots.findIndex(x => x.id === p.id); const g = S.pots[i]; if (i >= 0) S.pots.splice(i, 1); S.sched = S.sched.filter(x => x.pot !== p.id); return g; }
      case 'check': {
        const initial = p.initial || 0, inlay = p.inlay || 0; const ml = monthsBetween(TODAY, p.date || addM(TODAY, p.months || 6, 1));
        const projected = r2(initial + inlay * ml); const required = Math.max(0, (p.target - initial) / ml); const feasible = projected >= p.target - 1;
        const cf = L.cashflow(); const monthsNeeded = inlay > 0 ? Math.ceil((p.target - initial) / inlay) : null;
        return { months: r2(ml), required: r2(required), projected, feasible, gap: r2(Math.max(0, p.target - projected)), earliest: monthsNeeded ? addM(TODAY, monthsNeeded, 1) : null, headroom: cf.headroom, affordable: required <= cf.headroom + 1, shortfall: r2(Math.max(0, required - cf.headroom)), cashflow: cf };
      }
      default: return null;
    }
  }, (r, p) => p.action + (p.action === 'check' ? ' · nodig ' + L.eur(r.required) + '/mnd · ' + (r.feasible ? 'haalbaar' : 'niet haalbaar') : (p.action === 'deposit' || p.action === 'withdraw' || p.action === 'plan' || p.action === 'recalc') && r ? ' · inleg ' + L.eur0(r.from) + ' → ' + L.eur0(r.to) : p.action === 'afford' && r ? ' · ' + r.level + ' · marge ' + L.eur0(r.margin || 0) : r && r.n ? ' · ' + r.n : ''));

  /* ================================================================
     SERVICE 10 — Insights (nudges, ook periodiek)
     ================================================================ */
  function subsList() {
    return S.patterns.filter(p => p.sub && p.dir < 0 && p.status !== 'rejected').map(p => {
      const tx = S.data.tx.filter(t => t.m === p.m && t.acc === p.acc).sort((a, b) => a.d.localeCompare(b.d)); const l = tx[tx.length - 1], pr = tx[tx.length - 2];
      const monthly = p.freq === 'quarterly' ? p.amount / 3 : p.amount; const changed = pr && Math.abs(l.a) > Math.abs(pr.a) * 1.03; const since = changed ? tx.findIndex(t => Math.abs(t.a) === Math.abs(l.a)) : -1;
      return { id: p.id, m: p.m, name: M[p.m].n, cat: p.cat, monthly: r2(monthly), yearly: r2(monthly * 12), next: p.next, since: tx[0].d, up: changed ? { from: Math.abs(pr.a), to: Math.abs(l.a), date: l.d, perYear: r2((Math.abs(l.a) - Math.abs(pr.a)) * 12) } : null, status: p.status, late: stateFor(p.next, p.late) === 'late' };
    }).sort((a, b) => b.monthly - a.monthly);
  }
  L.subscriptions = subsList;
  const sevRank = { fraud: 0, risk: 1, warn: 2, opportunity: 3, celebrate: 4, info: 5 };
  const Insights = svc('Insights', p => {
    const out = []; const roast = (p.roast || S.roast) && !S.cfg.noRoast; const cfg = S.cfg; const E = L.eur; const grp = cfg.group;
    const add = o => { if (!S.dismissed.has(o.id)) out.push(o); };
    const up = upcoming({ to: addD(TODAY, 21) });
    const D = d => L.dayLabel(d);

    // 1. onbekende incasso
    S.dds.filter(d => d.flag === 'unknown' && d.status === 'announced').forEach(d => add({ id: 'dd-' + d.id, kind: 'fraud', icon: '🚨', title: 'Onbekende incasso: ' + M[d.m].n, body: grp === 'senior' ? 'Deze partij wil ' + E(-d.a) + ' van uw rekening halen op ' + D(d.date) + '. Kent u hen niet? Weiger de incasso — dat is gratis en kan altijd.' : 'Deze partij wil ' + E(-d.a) + ' incasseren op ' + D(d.date) + '. Herken je ze niet? Weiger met één tik.', cta: { label: 'Incasso weigeren', a: 'refuseDD', id: d.id }, cta2: { label: 'Bekijk', a: 'go', r: 'upcoming' }, svc: ['UpcomingPayments'] }));
    // 2. te laat
    up.filter(i => i.kind === 'prediction' && i.state === 'late' && !i.suggestion).forEach(i => add({ id: 'late-' + i.id, kind: 'info', icon: '⏳', title: i.name + ' nog niet afgeschreven', body: 'Verwacht op ' + D(i.date) + ', maar kan nog tot ' + D(addD(i.date, i.late)) + ' volgen. Je hoeft niets te doen — wij houden het in de gaten.', cta: { label: 'Bekijk', a: 'go', r: 'upcoming' }, svc: ['UpcomingPayments', 'Predictions'] }));
    // 3. prijsverhoging
    subsList().filter(s => s.up).forEach(s => add({ id: 'price-' + s.m, kind: 'warn', icon: '📈', title: s.name + ' is duurder geworden', body: (roast ? L.roastLine('price', { key: s.m, name: s.name, to: E(s.up.to), year: L.eur0(s.up.perYear) }) + ' ' : '') + 'Van ' + E(s.up.from) + ' naar ' + E(s.up.to) + ' per ' + 'maand — ' + E(s.up.perYear) + ' extra per jaar.', cta: { label: 'Bekijk abonnementen', a: 'go', r: 'subs' }, svc: ['SearchTransactions', 'Predictions'] }));
    // 4. overlappende abonnementen
    const subs = subsList(); const mus = subs.filter(s => ['muziek'].includes(s.cat)); const str = subs.filter(s => s.cat === 'streaming');
    if (mus.length > 1) add({ id: 'dup-mus', kind: 'opportunity', icon: '🎧', title: 'Je betaalt voor ' + mus.length + ' muziekdiensten', body: mus.map(s => s.name).join(' én ') + ' — stop er één en bespaar ' + E(Math.min(...mus.map(s => s.yearly))) + ' per jaar.', cta: { label: 'Bekijk abonnementen', a: 'go', r: 'subs' }, svc: ['Predictions'] });
    else if (str.length > 2) add({ id: 'dup-str', kind: 'opportunity', icon: '📺', title: str.length + ' streamingdiensten', body: 'Samen ' + E(sum(str.map(s => s.monthly))) + ' per maand. Kijk je ze alle drie?', cta: { label: 'Bekijk abonnementen', a: 'go', r: 'subs' }, svc: ['Predictions'] });
    // 4b. afschrijving die niet betaald kan worden
    const sf = L.shortfall && L.shortfall();
    if (sf && cfg.gentle) add({ id: 'sf-' + sf.item.id, kind: 'warn', icon: '🌤️', title: sf.item.name.replace('Woonstichting ', '') + ' ' + D(sf.date) + ': even opletten', body: 'Er komt ' + E(-sf.balance) + ' te weinig. Zet iets uit je buffer over of vraag een paar dagen uitstel — je loon komt eraan.', cta: { label: 'Wat kan ik doen?', a: 'go', r: 'calm' }, svc: ['UpcomingBalances', 'UpcomingPayments'] });
    else if (sf) add({ id: 'sf-' + sf.item.id, kind: 'risk', icon: '🚨', title: sf.item.name + ' kan niet betaald worden', body: 'Op ' + D(sf.date) + ' wordt ' + E(-sf.item.amount) + ' afgeschreven, maar je saldo is dan ' + E(sf.balance) + '. Schuif ' + E(sf.need) + ' van je spaarrekening.', cta: { label: 'Schuif ' + E(sf.need), a: 'topUp', amt: sf.need }, svc: ['UpcomingBalances', 'UpcomingPayments'] });
    // 5. saldoverloop
    const ub = UpcomingBalances({ days: 30 });
    if (ub.min.balance < (cfg.buffer || 50) && ub.min.date > TODAY) add({ id: 'dip', kind: 'risk', icon: '⚠️', title: 'Let op: laag saldo rond ' + D(ub.min.date), body: 'Op basis van wat eraan komt zakt je saldo naar ' + E(ub.min.balance) + '. Schuif geld door vanuit je spaarrekening.', cta: { label: 'Bekijk saldoverloop', a: 'go', r: 'upcoming' }, svc: ['UpcomingBalances'] });
    // 6. doelen
    S.pots.forEach(g => { const st = goalStatus(g);
      if (g.adaptive) {
        const pl = st.plan;
        if (pl.status === 'late' || pl.status === 'overdue') add({ id: 'goal-' + g.id, kind: 'warn', icon: g.i, title: g.n + ': doeldatum ' + (pl.status === 'overdue' ? 'is verstreken' : 'valt vóór de volgende overboeking'), body: 'Er ontbreekt nog ' + E(pl.catchUp) + '. Stort dat eenmalig bij, of schuif de doeldatum op — dan rekent Lumo de inleg opnieuw uit.', cta: { label: 'Aanpassen', a: 'openPot', id: g.id }, svc: ['LifeGoal'] });
        else if (pl.status === 'ok' && diffD(pl.next.date, TODAY) <= 10) { const af = potAfford(g, pl.next.amount, { quiet: true }); if (af.level !== 'green') add({ id: 'goalaff-' + g.id, kind: af.level === 'red' ? 'risk' : 'warn', icon: g.i, title: 'Inleg ' + g.n + ' (' + E(pl.next.amount) + ') past ' + (af.level === 'red' ? 'niet' : 'krap'), body: 'Op ' + D(pl.next.date) + ' staat er naar verwachting ' + E(af.balance) + ' op ' + (af.accName || 'je rekening') + '. ' + (roast ? 'Spaardoelen zijn leuk, rood staan niet. ' : '') + 'Bekijk de oplossingen: verlengen, andere dag of een extra storting.', cta: { label: 'Bekijk oplossingen', a: 'openPot', id: g.id }, svc: ['LifeGoal', 'UpcomingBalances'] }); }
        return;
      }
      if (!st.onTrack && st.gap > 50) add({ id: 'goal-' + g.id, kind: 'warn', icon: g.i, title: g.n + ' loopt achter', body: 'Met ' + L.eur0(g.inlay) + '/mnd haal je ' + L.eur0(st.projected) + ' van ' + L.eur0(g.target) + '. ' + (roast ? L.roastLine('goal', { key: g.id, goal: g.n, need: L.eur0(st.required), gap: L.eur0(st.gap) }) + ' ' : '') + 'Leg ' + L.eur0(st.required) + '/mnd in, of schuif de datum ' + Math.max(1, Math.round((st.behindDays || 30) / 30)) + ' mnd op.', cta: { label: 'Aanpassen', a: 'openPot', id: g.id }, svc: ['LifeGoal'] });
      else if (st.onTrack && st.aheadDays > 40) add({ id: 'goalok-' + g.id, kind: 'celebrate', icon: '🎉', title: g.n + ' ligt voor op schema', body: 'Je bent ' + Math.round(st.aheadDays / 30) + ' maanden eerder klaar dan gepland. Top bezig!', cta: { label: 'Bekijk potje', a: 'openPot', id: g.id }, svc: ['LifeGoal'] }); });
    // 7. salaris binnen
    const inc = S.data.tx.filter(t => isIncome(t) && S.selected.has(t.acc) && t.a >= 600 && diffD(TODAY, t.d) <= 5 && diffD(TODAY, t.d) >= 0 && !(M[t.m] || {}).person).sort((a, b) => b.a - a.a)[0];
    if (inc && grp !== 'senior') add({ id: 'sal-' + inc.id, kind: 'celebrate', icon: '💸', title: M[inc.m].n + ' heeft ' + E(inc.a) + ' overgemaakt', body: cfg.id === 'daan' ? 'Zet 21% (' + E(inc.a * 0.21) + ') opzij voor de btw — dan zit je nooit in de problemen.' : (roast ? L.roastLine('salary') + ' ' : '') + 'Vaste lasten zijn gedekt. Je hebt nog ' + E(L.safeToSpend().safe) + ' vrij te besteden tot de volgende betaaldag.', cta: cfg.id === 'daan' ? { label: 'Naar Zaak', a: 'go', r: 'biz' } : { label: 'Bekijk potjes', a: 'go', r: 'goals' }, svc: ['SearchTransactions', 'UpcomingBalances'] });
    // 8. uitgave-piek
    const [f0, t0] = L.fmBounds(TODAY, 0); const cur = AmountsByCategory({ from: f0, to: TODAY, level: 'category' });
    const prevAvg = {}; for (let o = -3; o <= -1; o++) { const [f, t] = L.fmBounds(TODAY, o); AmountsByCategory({ from: f, to: t, level: 'category' }).rows.forEach(r => prevAvg[r.id] = (prevAvg[r.id] || 0) + r.amount / 3); }
    const elapsed = Math.max(0.15, diffD(TODAY, f0) / Math.max(1, diffD(t0, f0)));
    const spike = cur.rows.filter(r => ['supermarkt', 'restaurant', 'koffie', 'bezorgen', 'uitgaan', 'kleding', 'online', 'elektronica', 'hobby', 'cadeaus', 'fiets', 'auto', 'apotheek', 'inrichting'].includes(r.id) && prevAvg[r.id] > 20 && r.amount > prevAvg[r.id] * Math.max(0.9, elapsed + 0.4) && r.amount > 60).sort((a, b) => b.amount / prevAvg[b.id] - a.amount / prevAvg[a.id])[0];
    if (spike) add({ id: 'spike-' + spike.id, kind: 'warn', icon: spike.icon, title: spike.name + ': ' + E(spike.amount) + ' deze maand', body: (roast ? L.roastLine('spike', { key: spike.id, cat: spike.name.toLowerCase(), sum: L.eur0(spike.amount) }) + ' ' : '') + 'Dat is al ' + Math.round((spike.amount / prevAvg[spike.id] - 1) * 100) + '% méér dan je gemiddelde (' + E(prevAvg[spike.id]) + ') — en de maand is nog niet voorbij.', cta: { label: 'Bekijk uitgaven', a: 'openCat', id: spike.id }, svc: ['AmountsByCategory', 'TransactionSeries'] });
    // 9. ontvangen
    S.data.tx.filter(t => t.a > 0 && t.d === TODAY && (M[t.m] || {}).person && t.cat === 'terug' && S.selected.has(t.acc)).forEach(t => add({ id: 'rcv-' + t.id, kind: 'celebrate', icon: '✅', title: M[t.m].n + ' heeft betaald', body: E(t.a) + ' staat op je rekening' + (t.note ? ' (' + t.note + ')' : '') + '. Je hoeft niemand meer te appen 😉', cta: { label: 'Bekijk', a: 'openTx', id: t.id }, svc: ['SearchTransactions'] }));
    // 10. verwacht en nog niet binnen
    S.expected.filter(e => e.status === 'open' && !e.inv && e.date < TODAY && diffD(TODAY, e.date) <= 7).forEach(e => add({ id: 'exp-' + e.id, kind: 'info', icon: '🕒', title: e.label + ' nog niet binnen', body: 'Je verwachtte ' + E(e.a) + ' rond ' + D(e.date) + '.' + (e.note ? ' ' + e.note + '.' : ''), cta: { label: 'Bekijk', a: 'go', r: 'upcoming' }, svc: ['UpcomingPayments'] }));
    // 11. spaargeld-kans
    const spare = L.cashBalance() - Math.abs(sum(up.filter(i => i.amount < 0 && i.date <= addD(TODAY, 30) && !i.suggestion).map(i => i.amount))) - (cfg.buffer || 50) * 4;
    if (spare > 1800 && cfg.id !== 'daan') add({ id: 'idle', kind: 'opportunity', icon: '🌱', title: 'Laat ' + E(Math.floor(spare / 100) * 100) + ' voor je werken', body: 'Dit geld staat stil op je betaalrekening. Op je spaarrekening krijg je 2,6% — dat is ±' + E(spare * 0.026) + ' per jaar.', cta: { label: 'Naar je potjes', a: 'go', r: 'goals' }, svc: ['RetrieveHistory', 'UpcomingBalances'] });
    // 12. streak (jong)
    if (grp === 'young') { const ss = L.streak(); if (ss.days >= 3) add({ id: 'streak', kind: 'celebrate', icon: '🔥', title: ss.days + ' dagen onder je dagbudget', body: 'Je zit op een mooie reeks. Houd het vol tot ' + L.dayLabel(L.nextPayday()) + ' en je spaart ±' + E(ss.saved) + ' extra.', cta: { label: 'Challenges', a: 'go', r: 'discover' }, svc: ['SearchTransactions'] }); }
    // persona-specifiek
    if (grp === 'senior') {
      add({ id: 'scam', kind: 'fraud', icon: '🛡️', title: 'Belt de bank u nooit zelf?', body: 'Echte bankmedewerkers vragen nooit uw pincode of vragen u geld over te maken naar een "veilige rekening". Twijfel? Hang op en bel zelf het nummer op uw pas.', cta: { label: 'Meer tips', a: 'go', r: 'help' }, svc: ['Insights'] });
      const pay = L.nextPayday(); add({ id: 'sr-ok', kind: 'celebrate', icon: '👍', title: 'Alles is gedekt tot ' + L.dayLabel(pay), body: 'Uw vaste lasten zijn betaald of staan klaar. U hoeft nu niets te doen.', svc: ['UpcomingBalances'] });
    }
    if (grp === 'family') {
      const m = accById('mtg'); if (m) { const yrs = Math.max(0, (pD(m.fixedUntil) - pD(TODAY)) / 31557600000); add({ id: 'mtg', kind: 'opportunity', icon: '🏡', title: 'Je hypotheekrente staat nog ' + yrs.toFixed(1).replace('.', ',') + ' jaar vast', body: 'Extra €200 per maand aflossen scheelt je ruim ' + E(L.mortgageSim(200).saved) + ' rente en ' + L.mortgageSim(200).yearsSaved + ' jaar looptijd. Probeer de simulator.', cta: { label: 'Simulator', a: 'go', r: 'wealth' }, svc: ['LifeGoal', 'RetrieveHistory'] }); }
      if (cfg.ins) add({ id: 'ins', kind: 'opportunity', icon: '🛡️', title: 'Autoverzekering €144/jr te duur?', body: 'Je betaalt €78 p/m. Voor jouw profiel is het gemiddelde €66. Vergelijken kost 2 minuten.', cta: { label: 'Bekijk verzekeringen', a: 'go', r: 'wealth' }, svc: ['SearchTransactions'] });
      if (cfg.ins) add({ id: 'eigen', kind: 'info', icon: '🩺', title: 'Eigen risico: €232 van €385 gebruikt', body: 'Nog €153 te gaan dit jaar. Plan geplande zorg liever vóór 1 januari — dan telt het niet mee in een nieuw jaar.', svc: ['SearchTransactions'] });
    }
    if (cfg.biz && L.bizInsights) L.bizInsights(add);
    if (L.personaInsights && L.personaInsights[cfg.id]) L.personaInsights[cfg.id](add, { E, D, up });
    if (cfg.id === 'sem') add({ id: 'toeslag', kind: 'opportunity', icon: '🏛️', title: 'Check je huurtoeslag', body: 'Studenten met een kamer van ' + E(495) + ' komen vaak in aanmerking. Dat kan tot €280/mnd schelen.', cta: { label: 'Bekijk hoe', a: 'toast', msg: 'Doorverwijzing naar Toeslagen (demo)' }, svc: ['Insights'] });
    if (roast && L.roastInsights) L.roastInsights(add);
    out.sort((a, b) => sevRank[a.kind] - sevRank[b.kind]);
    return out.slice(0, p.limit || 12);
  }, (r) => r.length + ' nudges: ' + r.slice(0, 3).map(x => x.kind).join(', '));
  L.dismissInsight = id => S.dismissed.add(id);

  /* ---------- hulpfuncties voor de UI ---------- */
  L.streak = function () {
    const dayBudget = Math.min(60, Math.max(8, L.safeToSpend().perDay)); let days = 0, saved = 0;
    for (let i = 1; i <= 14; i++) { const d = addD(TODAY, -i); const spent = -sum(S.data.tx.filter(t => t.d === d && isSpend(t) && !t.rid && S.selected.has(t.acc)).map(t => t.a)); if (spent <= dayBudget) { days++; saved += dayBudget - spent; } else break; }
    return { days, saved: r2(saved), budget: dayBudget };
  };
  L.mortgageSim = function (extra) {
    const m = accById('mtg'); if (!m) return { saved: 0, yearsSaved: 0 }; const r = m.rate / 1200; const P0 = m.debt;
    const months = (pay) => -Math.log(1 - r * P0 / pay) / Math.log(1 + r);
    const n0 = months(m.monthly), n1 = months(m.monthly + extra); const i0 = m.monthly * n0 - P0, i1 = (m.monthly + extra) * n1 - P0;
    return { n0, n1, saved: Math.round(i0 - i1), yearsSaved: +((n0 - n1) / 12).toFixed(1), payoff0: addM(TODAY, Math.round(n0), 1), payoff1: addM(TODAY, Math.round(n1), 1) };
  };
  L.dayLabel = d => {
    const n = diffD(d, TODAY); const dt = pD(d); const wd = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][dt.getDay()];
    if (n === 0) return 'vandaag'; if (n === 1) return 'morgen'; if (n === -1) return 'gisteren'; if (n > 1 && n < 7) return wd; return dt.getDate() + ' ' + MON[dt.getMonth()];
  };

  /* ---------- acties met effect op het model ---------- */
  L.refuseDD = (id, undo) => { const d = S.dds.find(x => x.id === id); if (d) d.status = undo ? 'announced' : 'refused'; return d; };
  L.addAccount = bank => {
    const { acc, tx } = L.makeExternal(bank, S); S.data.accounts.push(acc); acc.open = r2(acc.bal - tx.reduce((s, t) => s + t.a, 0));
    tx.forEach(t => { t.tags = t.tags || []; }); S.data.tx.push(...tx); S.data.tx.sort((a, b) => b.d.localeCompare(a.d)); S.data.tx.forEach((t, i) => { if (!t.id) t.id = 'tx' + i; });
    S.selected.add(acc.id); detect(); return acc;
  };
  L.addTag = (id, tag) => { const t = S.data.tx.find(x => x.id === id); if (t && !t.tags.includes(tag)) { t.tags.push(tag); if (!S.data.tagList.includes(tag)) S.data.tagList.push(tag); } };
  L.removeTag = (id, tag) => { const t = S.data.tx.find(x => x.id === id); if (t) t.tags = t.tags.filter(x => x !== tag); };
  L.setCategory = (id, cat) => { const t = S.data.tx.find(x => x.id === id); if (t) t.cat = cat; };

  L.svc = svc; L.detect = detect;
  L.api = { SearchTransactions, RetrieveHistory, UpcomingBalances, AmountsByCategory, AmountsByMerchant, TransactionSeries, UpcomingPayments, Predictions, LifeGoal, Insights };
})();
