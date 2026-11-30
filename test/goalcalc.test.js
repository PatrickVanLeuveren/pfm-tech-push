/* Test van de rekenkern van het meebewegende spaardoel (js/goalcalc.js). Geen dependencies:
     node test/goalcalc.test.js        (of: node --test test/) */
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const G = require('../js/goalcalc.js');

const base = { target: 3500, current: 1300, day: 25, today: '2026-11-30', until: '2027-08-31' };
// overboekmomenten: 25 dec t/m 25 aug 2027 = 9

test('plan: inleg = (doel − saldo) / resterende overboekmomenten, omhoog afgerond op hele euro\'s', () => {
  const p = G.plan(base);
  assert.equal(p.status, 'ok');
  assert.equal(p.slots, 9);
  assert.equal(p.amount, Math.ceil(2200 / 9)); // 245
  assert.equal(p.total, 2200);                 // doel wordt exact gehaald
  assert.ok(p.last <= p.amount && p.last > 0, 'laatste overboeking is kleiner of gelijk');
  assert.equal(p.next.date, '2026-12-25');
});

test('extra storting verlaagt de inleg', () => {
  const d = G.delta(base, 300);
  assert.ok(d.to < d.from, `inleg moet dalen (${d.from} → ${d.to})`);
  assert.equal(d.to, Math.ceil(1900 / 9));
  assert.ok(d.diff < 0);
});

test('opname verhoogt de inleg', () => {
  const d = G.delta(base, -150);
  assert.ok(d.to > d.from, `inleg moet stijgen (${d.from} → ${d.to})`);
  assert.equal(d.to, Math.ceil(2350 / 9));
  assert.ok(d.diff > 0);
});

test('storten en weer opnemen van hetzelfde bedrag geeft dezelfde inleg', () => {
  const up = G.plan(Object.assign({}, base, { current: 1300 + 400 }));
  const back = G.plan(Object.assign({}, base, { current: 1300 + 400 - 400 }));
  assert.equal(back.amount, G.plan(base).amount);
  assert.ok(up.amount < back.amount);
});

test('dag 31 schuift in korte maanden naar de laatste dag', () => {
  assert.equal(G.clampDay(2026, 1, 31), '2026-02-28'); // februari 2026 (geen schrikkeljaar)
  assert.equal(G.clampDay(2026, 3, 31), '2026-04-30'); // april
  assert.equal(G.clampDay(2026, 0, 31), '2026-01-31');
  const dates = G.transferDates({ day: 31, today: '2026-12-01', until: '2027-04-30' });
  assert.deepEqual(dates, ['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
});

test('schrikkeljaar: 29 februari bestaat, dag 30 wordt 29 februari', () => {
  assert.equal(G.clampDay(2028, 1, 29), '2028-02-29');
  assert.equal(G.clampDay(2028, 1, 30), '2028-02-29');
  assert.equal(G.clampDay(2027, 1, 29), '2027-02-28');
  assert.equal(G.dim(2028, 1), 29);
  const dates = G.transferDates({ day: 29, today: '2028-01-30', until: '2028-03-29' });
  assert.deepEqual(dates, ['2028-02-29', '2028-03-29']);
});

test('jaarwisseling: maand 12 loopt door naar januari', () => {
  assert.equal(G.clampDay(2026, 12, 15), '2027-01-15');
  assert.equal(G.clampDay(2026, -1, 31), '2025-12-31');
});

test('doeldatum binnen 1 maand: één overboeking met het hele resterende bedrag', () => {
  const p = G.plan({ target: 1000, current: 400, day: 25, today: '2026-11-30', until: '2026-12-28' });
  assert.equal(p.status, 'ok'); assert.equal(p.n, 1); assert.equal(p.amount, 600); assert.equal(p.next.date, '2026-12-25');
});

test('doeldatum vóór het eerstvolgende overboekmoment: inhaalbedrag (status late)', () => {
  const p = G.plan({ target: 1000, current: 400, day: 25, today: '2026-12-01', until: '2026-12-20' });
  assert.equal(p.status, 'late'); assert.equal(p.catchUp, 600); assert.equal(p.n, 0); assert.equal(p.next, null);
});

test('doeldatum net ná de overboekdag telt die overboeking nog mee', () => {
  const p = G.plan({ target: 1000, current: 0, day: 25, today: '2026-11-30', until: '2026-12-25' });
  assert.equal(p.n, 1); assert.equal(p.amount, 1000);
});

test('doel al behaald: niets meer nodig', () => {
  const p = G.plan(Object.assign({}, base, { current: 3500 }));
  assert.equal(p.status, 'done'); assert.equal(p.amount, 0); assert.equal(p.n, 0);
  assert.equal(G.plan(Object.assign({}, base, { current: 4000 })).status, 'done'); // meer dan het doel
});

test('verstreken doeldatum: inhaalbedrag = wat er nog ontbreekt', () => {
  const p = G.plan({ target: 2000, current: 1200, day: 25, today: '2027-01-10', until: '2026-12-31' });
  assert.equal(p.status, 'overdue'); assert.equal(p.catchUp, 800); assert.equal(p.amount, 0);
});

test('overboeking van vandaag is al uitgevoerd: telt niet meer mee (skipToday)', () => {
  const a = G.plan({ target: 600, current: 0, day: 25, today: '2026-11-25', until: '2027-02-25' });
  const b = G.plan({ target: 600, current: 0, day: 25, today: '2026-11-25', until: '2027-02-25', skipToday: true });
  assert.equal(a.slots, 4); assert.equal(b.slots, 3); assert.ok(b.amount > a.amount);
});

test('afronden omhoog: laatste overboeking is kleiner en het totaal klopt exact', () => {
  const p = G.plan({ target: 1000, current: 0, day: 25, today: '2026-11-30', until: '2027-03-31' }); // 4 momenten
  assert.equal(p.amount, 250); assert.equal(p.last, 250);
  const q = G.plan({ target: 1001, current: 0, day: 25, today: '2026-11-30', until: '2027-03-31' });
  assert.equal(q.amount, 251); assert.equal(q.last, 248); assert.equal(q.total, 1001);
  assert.equal(q.dates.length, 4);
});

test('stapgrootte: inleg in veelvouden van 10', () => {
  const p = G.plan({ target: 1000, current: 0, day: 25, today: '2026-11-30', until: '2027-02-28', step: 10 }); // 3 momenten
  assert.equal(p.amount % 10, 0); assert.equal(p.amount, 340); assert.equal(p.total, 1000);
});

test('gedeelde bronrekening: bijdragen sluiten exact op het bedrag', () => {
  const parts = G.split(245, [{ id: 'marieke', w: 3150 }, { id: 'peter', w: 2870 }]);
  assert.equal(parts.length, 2);
  assert.equal(Math.round(parts.reduce((s, p) => s + p.amount, 0) * 100) / 100, 245);
  assert.ok(parts[0].amount > parts[1].amount, 'hoger inkomen draagt meer bij');
  const even = G.split(100, [{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
  assert.equal(Math.round(even.reduce((s, p) => s + p.amount, 0) * 100) / 100, 100);
});

test('betaalbaarheid: groen / oranje / rood op basis van de ruimte op de bronrekening', () => {
  assert.equal(G.afford({ amount: 200, room: 900, cushion: 100 }).level, 'green');
  assert.equal(G.afford({ amount: 850, room: 900, cushion: 100 }).level, 'orange'); // past, maar krap
  assert.equal(G.afford({ amount: 950, room: 900, cushion: 100 }).level, 'red');    // past niet
  const a = G.afford({ amount: 950, room: 900, cushion: 100 });
  assert.equal(a.margin, -50); assert.equal(a.maxGreen, 800); assert.equal(a.maxOk, 900);
});

test('termijn verlengen: kleinste aantal maanden waarbij de inleg onder het maximum blijft', () => {
  const o = { target: 3500, current: 1300, day: 25, today: '2026-11-30', until: '2027-08-31' }; // nu 245/mnd
  const e = G.extendFor(o, 200);
  assert.ok(e && e.months >= 1);
  assert.ok(e.plan.amount <= 200);
  assert.ok(G.plan(Object.assign({}, o, { until: G.clampDay(2027, 7 + e.months, 31) })).amount <= 200);
  if (e.months > 1) assert.ok(G.plan(Object.assign({}, o, { until: G.clampDay(2027, 7 + e.months - 1, 31) })).amount > 200, 'één maand korter is te weinig');
  assert.equal(G.extendFor(o, 1, 6), null, 'onhaalbaar binnen de limiet');
});

test('willekeurige invoer geeft altijd een plan dat het doel precies haalt', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) {
    const day = 1 + Math.floor(rnd() * 31), target = 100 + Math.floor(rnd() * 20000), current = Math.floor(rnd() * target);
    const m = 1 + Math.floor(rnd() * 12), until = `2027-${String(m).padStart(2, '0')}-${String(1 + Math.floor(rnd() * 28)).padStart(2, '0')}`;
    const p = G.plan({ target, current, day, today: '2026-11-30', until });
    if (p.status === 'ok') { assert.equal(p.total, Math.round((target - current) * 100) / 100, JSON.stringify({ target, current, day, until })); assert.ok(p.last > 0 && p.last <= p.amount); }
    else assert.ok(['late', 'overdue', 'done'].includes(p.status));
  }
});
