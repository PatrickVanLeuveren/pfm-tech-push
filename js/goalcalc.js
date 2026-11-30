/* Lumo — GoalCalc: pure rekenkern voor het meebewegende spaardoel (zonder DOM; ook in Node te testen).
   inleg = (doelbedrag − huidig saldo potje) / aantal resterende overboekmomenten tot de doeldatum,
   afgerond op hele euro's omhoog zodat het doel altijd gehaald wordt. */
(function (root) {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const fmt = (y, m, d) => y + '-' + pad(m + 1) + '-' + pad(d);
  const parse = s => [+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)];
  const dim = (y, m) => new Date(y, m + 1, 0).getDate(); // werkt ook met m = 12 (jan volgend jaar)
  const r2 = n => Math.round(n * 100) / 100;

  /* overboekdatum in maand (y, m) op dag `day`; dag 29/30/31 schuift naar de laatste dag van korte maanden */
  function clampDay(y, m, day) { const yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12; return fmt(yy, mm, Math.min(Math.max(1, day | 0), dim(yy, mm))); }

  /* alle overboekmomenten vanaf vandaag t/m de doeldatum (inclusief).
     skipToday: de overboeking van vandaag is al uitgevoerd → telt niet meer mee */
  function transferDates(o) {
    const out = []; if (!o.until || !o.today || o.until < o.today) return out;
    let [y, m] = parse(o.today); let guard = 0;
    while (guard++ < 600) {
      const d = clampDay(y, m, o.day); m++;
      if (d > o.until) break;
      if (d < o.today || (d === o.today && o.skipToday)) continue;
      out.push(d);
    }
    return out;
  }

  /* het plan: hoeveel per overboeking, hoeveel momenten, laatste (kleinere) overboeking, inhaalbedrag */
  function plan(o) {
    const step = o.step || 1; const target = +o.target || 0; const current = +o.current || 0;
    const remaining = r2(Math.max(0, target - current));
    const base = { target, current, remaining, until: o.until, day: o.day, step };
    if (remaining <= 0) return Object.assign(base, { status: 'done', n: 0, amount: 0, last: 0, dates: [], total: 0, catchUp: 0, next: null });
    if (o.until < o.today) return Object.assign(base, { status: 'overdue', n: 0, amount: 0, last: 0, dates: [], total: 0, catchUp: remaining, next: null });
    const ds = transferDates(o);
    if (!ds.length) return Object.assign(base, { status: 'late', n: 0, amount: 0, last: 0, dates: [], total: 0, catchUp: remaining, next: null }); // doeldatum vóór het eerstvolgende overboekmoment
    let amount = Math.ceil(remaining / ds.length / step - 1e-9) * step; if (amount < step) amount = step;
    const k = Math.min(ds.length, Math.ceil(remaining / amount - 1e-9)); // bij afronden omhoog kan het doel eerder vol zijn
    const last = r2(remaining - amount * (k - 1));
    const dates = ds.slice(0, k).map((d, i) => ({ date: d, amount: i === k - 1 ? last : amount }));
    return Object.assign(base, { status: 'ok', n: k, slots: ds.length, amount, last, dates, total: r2(amount * (k - 1) + last), catchUp: 0, next: dates[0], doneDate: dates[k - 1].date });
  }

  /* betaalbaarheid: room = laagste verwachte saldo op de bronrekening vanaf het overboekmoment (zónder deze inleg) */
  function afford(o) {
    const amount = +o.amount || 0, room = +o.room, cushion = Math.max(0, +o.cushion || 0);
    const margin = r2(room - amount);
    const level = amount <= 0 ? 'green' : margin >= cushion ? 'green' : margin >= 0 ? 'orange' : 'red';
    return { level, margin, maxGreen: Math.max(0, Math.floor(room - cushion)), maxOk: Math.max(0, Math.floor(room)) };
  }

  /* bijdrage per persoon bij een gedeelde rekening (naar rato van gewicht, sluit exact op het bedrag) */
  function split(amount, parts) {
    const tot = parts.reduce((s, p) => s + (p.w || 1), 0) || 1; let acc = 0;
    return parts.map((p, i) => { const a = i === parts.length - 1 ? r2(amount - acc) : r2(Math.round(amount * (p.w || 1) / tot)); acc = r2(acc + a); return Object.assign({}, p, { amount: a, share: (p.w || 1) / tot }); });
  }

  /* hoe verandert de inleg na een storting (+) of opname (−) */
  function delta(o, change) {
    const before = plan(o); const after = plan(Object.assign({}, o, { current: r2((+o.current || 0) + change) }));
    return { before, after, from: before.amount, to: after.amount, diff: r2(after.amount - before.amount) };
  }

  /* kleinste aantal maanden verlenging waarbij de inleg onder `max` zakt */
  function extendFor(o, max, limit) {
    for (let n = 1; n <= (limit || 24); n++) {
      const [y, m, d] = parse(o.until); const nd = clampDay(y, m + n, d);
      const p = plan(Object.assign({}, o, { until: nd }));
      if (p.status === 'ok' && p.amount <= max) return { months: n, until: nd, plan: p };
    }
    return null;
  }

  const G = { clampDay, transferDates, plan, afford, split, delta, extendFor, dim };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
  if (root) { root.Lumo = root.Lumo || {}; root.Lumo.GoalCalc = G; }
})(typeof window !== 'undefined' ? window : null);
