/* Lumo — "Automatisch aanvullen": als een aangekondigde afschrijving niet betaald kan worden, vult Lumo het saldo
   aan vanaf een rekening die je kiest. Je krijgt alleen een bericht als de regel is toegepast. */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, ic } = L; const { addD, TODAY } = L.dt;
  const A = L.A, U = L.U, IN = L.IN; const api = L.api; const M = L.M; const $ = (s, r) => (r || document).querySelector(s);
  const sum = a => a.reduce((x, y) => x + y, 0);
  S.rule = S.rule || null; S.ruleLog = S.ruleLog || [];
  const cash = () => S.data.accounts.filter(a => a.type === 'payment' || a.type === 'external');
  const sources = () => S.data.accounts.filter(a => ['savings', 'payment', 'external'].includes(a.type));
  const bal = a => L.balanceOf(a);

  /* ---------- service: TopUpRule (voorstel voor een nieuwe service; hier gesimuleerd) ---------- */
  const defaults = () => { const sav = S.data.accounts.find(a => a.type === 'savings'); const other = cash()[1]; return { on: false, from: (sav || other || cash()[0]).id, max: 1000, margin: 40 }; };
  L.api.TopUpRule = L.svc('TopUpRule', p => {
    switch (p.action) {
      case 'get': return S.rule || defaults();
      case 'set': S.rule = Object.assign(S.rule || defaults(), p.patch || {}); return S.rule;
      case 'apply': return L.autoTopUp();
      case 'log': return S.ruleLog;
      case 'undo': return undo(p.id);
      default: return null;
    }
  }, (r, p) => p.action + (p.action === 'apply' ? (r ? ' · toegepast' : ' · niets nodig') : p.action === 'set' ? (S.rule.on ? ' · aan' : ' · uit') : ''));
  const rule = () => S.rule || (S.rule = defaults());

  /* ---------- tekort per rekening ---------- */
  function shortfallOf(a) {
    const r = rule(); const ub = api.UpcomingBalances({ days: 5, accounts: [a.id] });
    const neg = ub.points.find(p => p.balance < 0 && p.delta < 0); if (!neg) return null;
    const items = ub.items.filter(i => i.amount < 0 && i.date === neg.date && i.state !== 'refused' && !i.suggestion && i.cat !== 'interne').sort((x, y) => x.amount - y.amount);
    const mn = Math.min(...ub.points.map(p => p.balance));
    return { acc: a, item: items[0], date: neg.date, balance: neg.balance, need: Math.ceil((-mn + r.margin) / 10) * 10 };
  }

  /* ---------- toepassen ---------- */
  let busy = false;
  L.autoTopUp = function () {
    const r = S.rule; if (!r || !r.on || busy) return false; busy = true; let did = false;
    try {
      const src = L.accById(r.from); if (!src) return false;
      for (const a of cash()) {
        if (a.id === r.from) continue; const sf = shortfallOf(a); if (!sf || !sf.item) continue;
        const room = Math.max(0, bal(src) - (src.type === 'savings' ? 0 : r.margin));
        const amt = Math.min(sf.need, r.max, Math.floor(room / 10) * 10 || 0);
        const partial = amt < sf.need;
        if (amt <= 0) { L.notify({ id: 'tu-fail-' + sf.item.id, kind: 'shortfall', title: '⚠️ Aanvullen lukt niet', body: `${sf.item.name} (${eur(-sf.item.amount)}) kan ${L.rel(sf.date)} niet betaald worden en ${src.name} heeft niet genoeg om aan te vullen. Kies een andere rekening of schuif zelf geld.`, actions: [{ label: 'Regel aanpassen', a: 'topupRule' }] }); continue; }
        const id = 'tr' + (++S.seq); const now = Date.now();
        S.data.tx.unshift({ id: id + 'a', d: TODAY, a: -amt, m: 'xfer', acc: src.id, cat: 'interne', transfer: true, note: 'Automatisch aanvullen → ' + a.name, geo: null, tags: [] }, { id: id + 'b', d: TODAY, a: amt, m: 'xfer', acc: a.id, cat: 'interne', transfer: true, note: 'Automatisch aangevuld vanuit ' + src.name, geo: null, tags: [] });
        const entry = { id, t: now, amt, from: src.id, to: a.id, item: sf.item.name, itemAmt: -sf.item.amount, date: sf.date, undone: false, partial }; S.ruleLog.unshift(entry);
        const after = sf.balance + amt;
        L.notify({ id: 'tu-' + id, kind: partial ? 'shortfall' : 'topup', title: partial ? '⚠️ Gedeeltelijk aangevuld' : '✅ Saldo automatisch aangevuld', body: `${eur0(amt)} van ${src.name} naar ${a.name}, zodat ${sf.item.name} (${eur(-sf.item.amount)}) ${L.rel(sf.date)} betaald kan worden.${partial ? ` Er is nog ${eur0(sf.need - amt)} extra nodig; de regel staat op maximaal ${eur0(r.max)} per keer of de bron is bijna leeg.` : ''}`, actions: partial ? [{ label: 'Regel aanpassen', a: 'topupRule' }, { label: 'Ongedaan maken', a: 'topupUndo', id, ghost: 1 }] : [{ label: 'Ongedaan maken', a: 'topupUndo', id, ghost: 1 }, { label: 'Regel bekijken', a: 'topupRule', ghost: 1 }] });
        did = true;
      }
    } finally { busy = false; }
    if (did) { L.confetti(30); L.render(true); }
    return did;
  };
  function undo(id) {
    const e = S.ruleLog.find(x => x.id === id); if (!e || e.undone) return false; e.undone = true;
    S.data.tx.unshift({ id: id + 'u1', d: TODAY, a: e.amt, m: 'xfer', acc: e.from, cat: 'interne', transfer: true, note: 'Automatisch aanvullen teruggedraaid', geo: null, tags: [] }, { id: id + 'u2', d: TODAY, a: -e.amt, m: 'xfer', acc: e.to, cat: 'interne', transfer: true, geo: null, tags: [] });
    return true;
  }
  A.topupUndo = d => { api.TopUpRule({ action: 'undo', id: d.id }); L.pushCloseSafe && L.pushCloseSafe(); L.toast('↩️ Aanvullen teruggedraaid — let op: de afschrijving kan weer mislukken'); L.render(true); if (L.sheets.length) L.refreshSheet(); };

  /* ---------- UI ---------- */
  L.topupCard = function () {
    const r = rule(); const src = L.accById(r.from); const n = S.ruleLog.filter(e => !e.undone).length;
    return r.on ? `<button class="card topup on" data-a="topupRule"><span class="tpi">${ic('repeat', 20)}</span><span class="tpm"><b>Automatisch aanvullen staat aan</b><small>${esc(src ? src.name : '')} → saldo · max ${eur0(r.max)} per keer${n ? ' · ' + n + '× toegepast' : ''}</small></span>${ic('chev', 18)}</button>` : `<button class="card topup" data-a="topupRule"><span class="tpi">🛟</span><span class="tpm"><b>Nooit meer een mislukte betaling</b><small>Laat Lumo je saldo vanzelf aanvullen als een afschrijving niet past</small></span><span class="pill sug">Aanzetten</span></button>`;
  };
  A.topupRule = () => { if (L.sheets.length) L.closeSheet(true); L.openSheet(ruleHTML); };
  function ruleHTML() {
    const r = rule(); const src = L.accById(r.from); const targets = cash().filter(a => a.id !== r.from); const sfs = targets.map(shortfallOf).filter(x => x && x.item);
    const srcs = sources().map(a => `<button class="srcrow${a.id === r.from ? ' on' : ''}" data-a="topupFrom" data-id="${a.id}"><span class="bk" style="background:${a.color || (a.bank === 'Lumo' ? 'var(--ac)' : '#64748B')}">${a.type === 'savings' ? '🐷' : a.bank[0]}</span><span class="rm"><b>${esc(a.name)}</b><small>${a.type === 'savings' ? 'Spaarrekening' : a.type === 'external' ? 'Andere bank (PSD2)' : 'Betaalrekening'}</small></span><span class="ra">${eur0(bal(a))}</span><span class="rd">${a.id === r.from ? ic('check', 16) : ''}</span></button>`).join('');
    const sf = sfs[0]; const ex = sf ? `Nu: ${esc(sf.item.name)} (${eur(-sf.item.amount)}) ${L.rel(sf.date)} → er wordt <b>${eur0(Math.min(sf.need, r.max))}</b> aangevuld.` : 'Voorbeeld: komt er een afschrijving van € 1.150 terwijl je saldo € 400 is, dan zet Lumo vlak ervoor het ontbrekende bedrag (plus je marge) over.';
    const hist = S.ruleLog.slice(0, 5);
    return `<div class="sh2"><h2>🛟 Automatisch aanvullen</h2><p class="mut">Past een aangekondigde afschrijving niet op je saldo, dan vult Lumo het zelf aan, net op tijd. <b>Je krijgt alleen een bericht als de regel is toegepast.</b></p></div>
<label class="trow bigsw"><span class="te">${r.on ? '✅' : '⏸️'}</span><span class="tm"><b>Regel ${r.on ? 'aan' : 'uit'}</b><small>${r.on ? 'Lumo grijpt in als dat nodig is' : 'Zet aan om mislukte betalingen te voorkomen'}</small></span><span class="sw"><input type="checkbox" ${r.on ? 'checked' : ''} data-a="topupToggle"><i></i></span></label>
<h4 class="mt">Aanvullen vanaf</h4><div class="srcs">${srcs}</div>
<div class="form2"><label>Maximaal per keer <b id="tp-max">${eur0(r.max)}</b></label><input type="range" min="50" max="3000" step="50" value="${r.max}" data-in="topupMax"><label>Marge die op de rekening blijft staan <b id="tp-mar">${eur0(r.margin)}</b></label><input type="range" min="0" max="250" step="10" value="${r.margin}" data-in="topupMargin"></div>
<div class="verdict ${sf ? 'near' : 'yes'} sm"><span class="vi">${sf ? '🔮' : '✨'}</span><div><b>${sf ? 'Dit gaat zo gebeuren' : 'Zo werkt het'}</b><p>${ex}</p></div></div>
${hist.length ? `<h4 class="mt">Laatst toegepast</h4><div class="card list">${hist.map(e => `<div class="row"><span class="logo emo" style="--sz:38px;background:var(--ok)22">${e.undone ? '↩️' : '✅'}</span><span class="rm"><b>${eur0(e.amt)} · ${esc((L.accById(e.from) || {}).name)} → ${esc((L.accById(e.to) || {}).name)}</b><small>voor ${esc(e.item)} · ${L.dshort(e.date)}${e.undone ? ' · teruggedraaid' : ''}</small></span>${e.undone ? '' : `<button class="btn sm ghost" data-a="topupUndo" data-id="${e.id}">Terug</button>`}</div>`).join('')}</div>` : ''}
<button class="btn block ghost" data-a="simPush">🧪 Test de regel: simuleer een tekort</button><p class="mut sm c">Demo: Lumo controleert bij elke wijziging of een komende afschrijving betaalbaar is.</p>`;
  }
  A.topupToggle = (d, el) => { api.TopUpRule({ action: 'set', patch: { on: el.checked } }); L.tap(); if (el.checked) { const did = api.TopUpRule({ action: 'apply' }); if (!did) L.toast('🛟 Regel staat aan — je hoort pas iets als hij echt wordt toegepast'); } L.refreshSheet(); L.render(true); };
  A.topupFrom = d => { api.TopUpRule({ action: 'set', patch: { from: d.id } }); L.refreshSheet(); L.render(true); };
  IN.topupMax = v => { api.TopUpRule({ action: 'set', patch: { max: +v } }); $('#tp-max').textContent = eur0(+v); };
  IN.topupMargin = v => { api.TopUpRule({ action: 'set', patch: { margin: +v } }); $('#tp-mar').textContent = eur0(+v); };
})();
