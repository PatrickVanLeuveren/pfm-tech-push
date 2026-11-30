/* Lumo — schermen deel 3: transactie/agenda-details, formulieren, rekeningen, zoeken, wealth, senior, meer, services, wrapped */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, logo, catIcon, parIcon, ic } = L; const { addD, diffD, pD, TODAY, addM } = L.dt;
  const A = L.A, V = L.V, U = L.U, IN = L.IN; const api = L.api; const M = L.M, CATS = L.CATS, PAR = L.PARENTS; const sec = L.sec, link = L.link;
  const sum = a => a.reduce((x, y) => x + y, 0); const $ = (s, r) => (r || document).querySelector(s); const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const kv = (k, v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;

  /* ================================================================
     Transactie-detail
     ================================================================ */
  A.openTx = d => { U.txId = d.id; L.openSheet(txHTML, { after: b => L.txMapAfter(b, S.data.tx.find(x => x.id === U.txId)) }); };
  function txHTML() {
    const t = S.data.tx.find(x => x.id === U.txId); if (!t) return '<p>Niet gevonden</p>'; const m = M[t.m] || { n: t.m }; const acc = L.accById(t.acc); const cat = CATS[t.cat] || { n: '?', p: 'sparen', i: '?' };
    const hist = api.SearchTransactions({ merchant: t.m, limit: 40 }); const total = -sum(hist.items.filter(x => x.a < 0).map(x => x.a)); const sug = S.data.tagList.filter(g => !t.tags.includes(g)).slice(0, 5);
    return `<div class="txd"><div class="txtop">${logo(t.m, 72)}<h2>${esc(m.n)}</h2><div class="txamt ${t.a > 0 ? 'pos' : ''}">${eur(t.a, { plus: true })}</div><small class="mut">${L.dlong(t.d)} · ${esc(acc ? acc.name : '')}</small>${t.note ? `<p class="note">“${esc(t.note)}”</p>` : ''}</div>
${t.geo ? `<div class="card geo"><div class="gm">${L.txMapHTML(t)}</div><div class="gi">${ic('pin', 18)}<div><b>${esc(t.geo.c)}</b><small>Locatie verrijkt door merchant-herkenning</small><button class="lnk" data-a="mapMode" data-id="${U.mapMode === 'real' ? 'schema' : 'real'}">${U.mapMode === 'real' ? 'Schematisch' : 'Echte kaart'}</button></div></div></div>` : `<div class="card geo pad"><small class="mut">${m.online ? '🌐 Online betaling — geen locatie' : 'Geen locatie beschikbaar'}</small></div>`}
<button class="card row catrow" data-a="chooseCat">${catIcon(t.cat, 42)}<span class="rm"><b>${cat.n}</b><small>${PAR[cat.p].n}</small></span><span class="ra mut">Wijzig</span></button>
<div class="card pad"><h4>${ic('tag', 16)} Tags</h4><div class="chips">${t.tags.map(g => `<span class="chip on">${esc(g)}<button data-a="tagDel" data-id="${esc(g)}" aria-label="Verwijder">×</button></span>`).join('')}<form class="tagform" data-a="tagAdd"><input id="tg-in" class="txt sm" placeholder="+ nieuwe tag" maxlength="20" autocomplete="off"></form></div>${sug.length ? `<div class="chips sugc">${sug.map(g => `<button class="chip" data-a="tagPick" data-id="${esc(g)}">${esc(g)}</button>`).join('')}</div>` : ''}</div>
<div class="card pad"><h4>Bij ${esc(m.n)}</h4>${kv('Aantal betalingen', hist.total)}${total > 0 ? kv('Totaal uitgegeven', eur0(total)) : ''}${hist.total > 1 && total > 0 ? kv('Gemiddeld', eur(total / hist.items.filter(x => x.a < 0).length)) : ''}<button class="lnk" data-a="openMerchant" data-id="${t.m}">Alle betalingen bekijken ${ic('chev', 14)}</button></div>
${t.a < 0 && L.isSpend(t) && S.cfg.group === 'young' ? `<button class="btn block ghost" data-a="split" data-id="${t.id}">${ic('split', 16)} Kosten splitsen</button>` : ''}</div>`;
  }
  A.tagDel = d => { L.removeTag(U.txId, d.id); L.refreshSheet(); };
  A.tagPick = d => { L.addTag(U.txId, d.id); L.tap(); L.refreshSheet(); };
  A.tagAdd = (d, el, e) => { e.preventDefault(); const v = $('#tg-in').value.trim().replace(/\s+/g, ''); if (!v) return; L.addTag(U.txId, v[0] === '#' ? v : '#' + v); L.tap(); L.refreshSheet(); L.toast('Tag toegevoegd'); };
  document.addEventListener('submit', e => { const f = e.target.closest('[data-a="tagAdd"]'); if (f) A.tagAdd({}, f, e); });
  A.chooseCat = () => { L.openSheet(() => `<div class="sh2"><h2>Kies een categorie</h2></div>${Object.entries(PAR).filter(([, p]) => !p.transfer).map(([k, p]) => `<div class="cph">${p.i} ${p.n}</div><div class="chips">${Object.entries(CATS).filter(([id, c]) => c.p === k && id !== 'water').map(([id, c]) => `<button class="chip" data-a="setCat" data-id="${id}">${c.i} ${c.n}</button>`).join('')}</div>`).join('')}`); };
  A.setCat = d => { L.setCategory(U.txId, d.id); L.closeSheet(); L.refreshSheet(); L.toast('Categorie aangepast — we onthouden dit voor ' + (M[(S.data.tx.find(x => x.id === U.txId) || {}).m] || {}).n); L.render(true); };

  /* lijsten (categorie / winkel / tag / stad) */
  function listSheet(title, sub, filter) {
    L.openSheet(() => { const r = api.SearchTransactions(Object.assign({ limit: 120 }, filter)); const out = -sum(r.items.filter(L.isSpend).map(t => t.a)); return `<div class="sh2"><h2>${title}</h2><p class="mut">${sub || ''} ${r.total} transacties${out ? ' · ' + eur0(out) + ' uitgegeven' : ''}</p></div><div class="list">${L.txGroups(r.items) || '<p class="empty">Geen transacties</p>'}</div>`; }, { full: true });
  }
  A.openMerchant = d => { if (L.sheets.length > 1 || (L.sheets.length && $('.potd'))) L.closeSheet(true); listSheet((M[d.id] || {}).n || d.id, '', { merchant: d.id }); };
  A.openTag = d => listSheet(d.id, 'Alle transacties met deze tag ·', { tag: d.id });
  A.mapcity = d => { U.spend.city = U.spend.city === d.id ? null : d.id; if (U.spend.city) { const [f, t] = L.periodRange(U.spend.gran, U.spend.off); const ids = new Set(api.SearchTransactions({ from: f, to: t, limit: 999 }).items.filter(x => x.geo && x.geo.c === d.id).map(x => x.id)); L.openSheet(() => `<div class="sh2"><h2>📍 ${esc(d.id)}</h2><p class="mut">${ids.size} betalingen deze periode</p></div><div class="list">${L.txGroups(api.SearchTransactions({ from: f, to: t, limit: 999 }).items.filter(x => ids.has(x.id)))}</div>`, { full: true, onClose: () => { U.spend.city = null; } }); } L.render(true); };
  A.openCat = d => {
    if (S.route !== 'spend' && S.route !== 'spendS') { }
    const [f, t] = L.periodRange(U.spend.gran, U.spend.off); const to = U.spend.off === 0 ? TODAY : t; const isP = !!PAR[d.id];
    L.openSheet(() => { const cats = isP ? api.AmountsByCategory({ from: f, to, level: 'category', parent: d.id }) : null; const mer = api.AmountsByMerchant({ from: f, to, [isP ? 'parent' : 'category']: d.id, limit: 6 }); const r = api.SearchTransactions({ [isP ? 'parent' : 'category']: d.id, from: f, to, dir: 'out', limit: 60 });
      const nm = isP ? PAR[d.id].n : CATS[d.id].n; const tot = isP ? cats.total : mer.total;
      return `<div class="sh2"><h2>${isP ? PAR[d.id].i : CATS[d.id].i} ${nm}</h2><p class="mut">${L.dshort(f)} – ${L.dshort(to)} · <b>${eur0(r.items.filter(L.isSpend).reduce((a, x) => a - x.a, 0))}</b></p></div>
${cats ? `<div class="chips scroll">${cats.rows.map(c => `<button class="chip" data-a="openCatSub" data-id="${c.id}">${CATS[c.id].i} ${CATS[c.id].n} <b>${eur0(c.amount)}</b></button>`).join('')}</div>` : ''}
${mer.rows.length ? `<h4 class="mt">Waar ging het heen?</h4><div class="mrow2">${mer.rows.map(m => `<button class="mpill" data-a="openMerchant" data-id="${m.id}">${logo(m.id, 34)}<b>${esc(m.name)}</b><small>${eur0(m.amount)}</small></button>`).join('')}</div>` : ''}
<h4 class="mt">Transacties</h4><div class="list">${L.txGroups(r.items)}</div>`; }, { full: true });
  };
  A.openCatSub = d => { L.closeSheet(true); A.openCat(d); };
  A.spendSel = d => { U.spend.sel = U.spend.sel === d.id ? null : d.id; L.render(true); };

  /* ================================================================
     Agenda-detail (voorspelling / incasso / gepland / verwacht)
     ================================================================ */
  A.openUp = d => { U.upId = d.id; L.openSheet(upHTML); };
  const findUp = id => (L._upcoming({ to: addD(TODAY, 120) }).concat(L._lastUp || [])).find(x => x.id === id);
  function upHTML() {
    const i = findUp(U.upId); if (!i) return '<p class="empty">Niet meer in de agenda</p>'; const lg = i.m && M[i.m] ? logo(i.m, 72) : catIcon(i.cat, 72);
    const head = `<div class="txtop">${lg}<h2>${esc(i.name)}</h2><div class="txamt ${i.amount > 0 ? 'pos' : ''}">${eur(i.amount, { plus: true })}</div>${i.approx ? '<small class="mut">Bedrag is een schatting (wisselt per keer)</small>' : ''}<small class="mut">${L.dlong(i.date)}${i.state === 'late' ? ' · verwacht, nog niet binnen' : ''}</small></div>`;
    if (i.kind === 'prediction') {
      const p = S.patterns.find(x => x.id === i.pid); if (!p) return head;
      const fr = { monthly: 'Maandelijks', quarterly: 'Elk kwartaal', weekly: 'Wekelijks', every: 'Elke ±' + p.step + ' dagen' }[p.freq]; const win = (p.early ? `${p.early} dag${p.early > 1 ? 'en' : ''} eerder of ` : '') + `${p.late} dag${p.late > 1 ? 'en' : ''} later`;
      return `<div class="upd">${head}${i.state === 'late' ? `<div class="verdict near sm"><span class="vi">⏳</span><div><b>Nog niet afgeschreven</b><p>Verwacht op ${L.dshort(i.date)}. Volgens het patroon kan het nog tot ${L.dshort(addD(i.date, i.late))}. Geen reden tot zorgen.</p></div></div>` : ''}${i.state === 'missed' ? `<div class="verdict no sm"><span class="vi">🤔</span><div><b>Niet gezien</b><p>De betaling had rond ${L.dshort(i.date)} moeten komen. Gestopt? Verwijder dan het patroon.</p></div></div>` : ''}
<div class="card pad"><h4>Zo herkennen we dit</h4>${kv('Patroon', fr)}${p.last ? kv('Laatst gezien', L.dshort(p.last) + ' · ' + eur(Math.abs(p.lastAmt))) : kv('Door jou aangemaakt', 'ja')}${kv('Keren gezien', p.count || '—')}${kv('Timing', 'Kan ' + win)}<div class="confrow"><span>Zekerheid</span><div class="conf big"><i style="width:${p.conf * 100}%"></i></div><b>${Math.round(p.conf * 100)}%</b></div></div>
${p.status === 'suggested' ? `<div class="btnrow"><button class="btn" data-a="predAccept" data-id="${p.id}">Klopt, onthouden</button><button class="btn ghost" data-a="predReject" data-id="${p.id}">Klopt niet</button></div>` : `<div class="btnrow"><button class="btn ghost" data-a="openMerchant" data-id="${p.m}">Historie</button><button class="btn danger ghost" data-a="predRemove" data-id="${p.id}">${ic('trash', 16)} Patroon verwijderen</button></div>`}</div>`;
    }
    if (i.kind === 'directdebit') return `<div class="upd">${head}<div class="card pad">${kv('Incassant', esc(i.name))}${kv('Kenmerk', esc(i.ref || '—'))}${kv('Machtiging', esc(i.mandate || 'Onbekend'))}${kv('Afschrijfdatum', L.dlong(i.date))}</div>${i.flag === 'unknown' ? `<div class="verdict no sm"><span class="vi">🚨</span><div><b>We kennen deze incassant niet</b><p>Je hebt hier eerder niet aan betaald en er is geen machtiging gevonden. Herken je dit niet? Weiger de incasso.</p></div></div>` : `<p class="mut sm">Aangekondigd door de incassant. Je kunt weigeren tot de dag vóór afschrijving.</p>`}${i.status === 'refused' ? `<button class="btn block ghost" data-a="ddUndo" data-id="${i.id}">Weigering ongedaan maken</button>` : `<button class="btn block danger" data-a="refuseDD" data-id="${i.id}">Incasso weigeren</button>`}</div>`;
    if (i.kind === 'scheduled' && i.pot) { const g = S.pots.find(x => x.id === i.pot); return `<div class="upd">${head}<div class="card pad">${kv('Soort', i.adaptive ? 'Slimme inleg (meebewegend)' : 'Vaste inleg')}${kv('Naar potje', esc(g ? g.i + ' ' + g.n : ''))}${kv('Van rekening', esc((L.accById(i.acc) || {}).name || ''))}${g && i.adaptive ? kv('Nog te gaan', L.potPlan(g).n + '× · ' + eur0(L.potPlan(g).remaining)) : ''}</div>${i.adaptive ? `<p class="mut sm">Dit bedrag rekent Lumo elke keer opnieuw uit: (doel − saldo potje) ÷ resterende overboekingen. Stort je extra, dan daalt het vanzelf.</p>` : ''}<button class="btn block" data-a="openPot" data-id="${i.pot}">Naar het potje</button></div>`; }
    if (i.kind === 'scheduled') return `<div class="upd">${head}<div class="card pad">${kv('Soort', i.freq === 'once' ? 'Eenmalig' : i.freq === 'weekly' ? 'Wekelijks' : 'Maandelijks')}${kv('Omschrijving', esc(i.note || '—'))}${kv('Van rekening', esc((L.accById(i.acc) || {}).name || ''))}</div><div class="btnrow"><button class="btn" data-a="editSched" data-id="${i.sid}">${ic('edit', 16)} Bewerken</button><button class="btn danger ghost" data-a="delSched" data-id="${i.sid}">${ic('trash', 16)} Verwijderen</button></div><p class="mut sm c">Dit is een echte, geplande betaling en wordt uitgevoerd.</p></div>`;
    return `<div class="upd">${head}<div class="verdict near sm"><span class="vi">🕒</span><div><b>Verwachte betaling (placeholder)</b><p>Wordt niet uitgevoerd — alleen een herinnering voor je saldo-overzicht. ${esc(i.note || '')}</p></div></div><label class="trow"><span class="tm"><b>Meetellen in saldoverloop</b></span><span class="sw"><input type="checkbox" ${i.include ? 'checked' : ''} data-a="expInclude" data-id="${i.eid}"><i></i></span></label><div class="btnrow"><button class="btn" data-a="expReceived" data-id="${i.eid}">${ic('check', 16)} Is binnen</button><button class="btn ghost" data-a="editExp" data-id="${i.eid}">${ic('edit', 16)}</button><button class="btn danger ghost" data-a="delExp" data-id="${i.eid}">${ic('trash', 16)}</button></div></div>`;
  }
  A.predAccept = d => { api.Predictions({ action: 'accept', id: d.id }); L.tap(); L.toast('✅ Patroon onthouden — het zit nu in je saldo-overzicht'); L.closeSheet(true); L.sheets.length || 0; L.render(true); };
  A.predReject = d => { api.Predictions({ action: 'reject', id: d.id }); L.toast('Patroon genegeerd', { undo: () => { api.Predictions({ action: 'restore', id: d.id }); L.render(true); } }); L.closeSheet(true); L.render(true); };
  A.predRemove = d => { const p = S.patterns.find(x => x.id === d.id); api.Predictions({ action: 'remove', id: d.id }); L.toast('Patroon verwijderd', { undo: () => { S.patterns.push(p); L.render(true); } }); L.closeSheet(); L.render(true); };
  A.refuseDD = d => { L.refuseDD(d.id); L.tap(); L.toast('Incasso geweigerd — de incassant krijgt bericht', { undo: () => { L.refuseDD(d.id, true); L.render(true); } }); if (L.sheets.length) L.closeSheet(); L.render(true); };
  A.ddUndo = d => { L.refuseDD(d.id, true); L.closeSheet(); L.render(true); };
  A.delSched = d => { const s = S.sched.find(x => x.id === d.id); S.sched = S.sched.filter(x => x.id !== d.id); L.toast('Betaling verwijderd', { undo: () => { S.sched.push(s); L.render(true); } }); L.closeSheet(); L.render(true); };
  A.delExp = d => { const e = S.expected.find(x => x.id === d.id); S.expected = S.expected.filter(x => x.id !== d.id); L.toast('Verwachting verwijderd', { undo: () => { S.expected.push(e); L.render(true); } }); L.closeSheet(); L.render(true); };
  A.expInclude = (d, el) => { const e = S.expected.find(x => x.id === d.id); e.include = el.checked; L.render(true); };
  A.expReceived = d => { const e = S.expected.find(x => x.id === d.id); if (e.inv && L.biz && S.biz) { const i = S.biz.invoices.find(x => x.eid === e.id); if (i) { L.closeSheet(); A.bizPaid({ id: i.nr }); return; } } e.status = 'received'; const acc = e.acc || S.data.accounts.find(a => a.type === 'payment').id; S.data.tx.unshift({ id: 'rx' + Date.now(), d: TODAY, a: e.a, m: e.m || 'tess', acc, cat: (M[e.m] || {}).cat || 'terug', note: e.label, geo: null, tags: [] }); L.closeSheet(); L.confetti(70); L.toast('💸 Binnen! ' + eur(e.a) + ' toegevoegd aan je rekening'); L.render(true); };

  /* formulieren */
  A.newPay = () => L.openSheet(() => `<div class="sh2"><h2>Wat wil je toevoegen?</h2></div><div class="opts">
<button class="opt" data-a="form" data-k="sched"><span>💸</span><div><b>Betaling inplannen</b><small>Eenmalig of terugkerend — wordt echt uitgevoerd</small></div>${ic('chev', 18)}</button>
<button class="opt" data-a="form" data-k="exp"><span>🕒</span><div><b>Verwachte betaling</b><small>Placeholder voor later — er wordt niets uitgevoerd</small></div>${ic('chev', 18)}</button>
<button class="opt" data-a="form" data-k="pat"><span>🔮</span><div><b>Eigen patroon</b><small>Leer Lumo een terugkerende betaling of inkomst</small></div>${ic('chev', 18)}</button></div>`);
  A.form = d => { U.form = { k: d.k, id: d.id || null, dir: d.k === 'exp' ? 1 : -1, name: '', amount: '', date: addD(TODAY, 7), freq: d.k === 'sched' ? 'once' : 'monthly', cat: 'kosten' }; if (d.pref) Object.assign(U.form, JSON.parse(d.pref)); L.closeSheet(true); L.openSheet(formHTML); };
  function formHTML() {
    const f = U.form; const title = { sched: 'Betaling inplannen', exp: 'Verwachte betaling', pat: 'Eigen patroon' }[f.k];
    const fr = f.k === 'sched' ? [['once', 'Eenmalig'], ['weekly', 'Wekelijks'], ['monthly', 'Maandelijks']] : [['weekly', 'Wekelijks'], ['monthly', 'Maandelijks'], ['quarterly', 'Per kwartaal']];
    return `<div class="sh2"><h2>${title}</h2><p class="mut">${f.k === 'exp' ? 'Handig voor geld dat je nog krijgt of een rekening die nog komt. Niets wordt uitgevoerd.' : f.k === 'pat' ? 'Lumo gebruikt dit om je saldo te voorspellen en je te waarschuwen.' : 'Wordt automatisch uitgevoerd op de gekozen datum.'}</p></div><div class="form2">
${f.k !== 'sched' ? `<div class="seg2 w"><button class="${f.dir < 0 ? 'on' : ''}" data-a="formDir" data-id="-1">Uitgaand</button><button class="${f.dir > 0 ? 'on' : ''}" data-a="formDir" data-id="1">Inkomend</button></div>` : ''}
<label>${f.k === 'sched' ? 'Naar wie / omschrijving' : 'Omschrijving'}</label><input class="txt" id="f-n" value="${esc(f.name)}" placeholder="${f.k === 'sched' ? 'Bijv. Huur, Sportclub…' : 'Bijv. Terugbetaling Lars'}" data-in="fName">
<label>Bedrag (€)</label><input class="txt" id="f-a" type="number" inputmode="decimal" step="0.01" min="0" value="${f.amount}" placeholder="0,00" data-in="fAmount">
<label>${f.freq === 'once' || f.k === 'exp' ? 'Datum' : 'Eerstvolgende datum'}</label><input class="txt" type="date" value="${f.date}" data-in="fDate" min="${TODAY}">
${f.k !== 'exp' ? `<label>Herhaling</label><div class="chips">${fr.map(([k, n]) => `<button class="chip${f.freq === k ? ' on' : ''}" data-a="formFreq" data-id="${k}">${n}</button>`).join('')}</div>` : ''}
${f.k === 'pat' ? `<label>Categorie</label><select class="txt" data-in="fCat">${Object.entries(CATS).filter(([id]) => !['water', 'interne', 'sparen'].includes(id)).map(([id, c]) => `<option value="${id}" ${f.cat === id ? 'selected' : ''}>${c.i} ${c.n}</option>`).join('')}</select>` : ''}</div>
<button class="btn block big" data-a="formSave">${f.id ? 'Opslaan' : 'Toevoegen'}</button>`;
  }
  IN.fName = v => { U.form.name = v; }; IN.fAmount = v => { U.form.amount = v; }; IN.fDate = v => { U.form.date = v; }; IN.fCat = v => { U.form.cat = v; };
  A.formDir = d => { U.form.dir = +d.id; L.refreshSheet(); }; A.formFreq = d => { U.form.freq = d.id; L.refreshSheet(); };
  A.formSave = () => {
    const f = U.form; const amt = Math.abs(parseFloat(String(f.amount).replace(',', '.'))); if (!f.name.trim() || !amt) { L.toast('Vul een omschrijving en bedrag in'); return; }
    const signed = f.dir * amt; const pay = S.data.accounts.find(a => a.type === 'payment').id;
    if (f.k === 'sched') {
      let mid = f.id && S.sched.find(s => s.id === f.id) ? S.sched.find(s => s.id === f.id).m : null; if (!mid || mid.startsWith('cust')) { mid = 'cust' + (++S.seq); M[mid] = { id: mid, n: f.name.trim(), t: f.name.trim().slice(0, 2).toUpperCase(), c: '#7C5CFF', cat: 'kosten', person: true }; }
      const dt = pD(f.date); const rec = { id: f.id || 's' + (++S.seq), m: mid, a: -amt, freq: f.freq, date: f.freq === 'once' ? f.date : null, d: f.freq === 'weekly' ? dt.getDay() : dt.getDate(), note: f.name.trim(), acc: pay };
      if (f.id) { const i = S.sched.findIndex(s => s.id === f.id); S.sched[i] = Object.assign(S.sched[i], rec, { m: S.sched[i].m }); M[S.sched[i].m] && !M[S.sched[i].m].pot && (M[S.sched[i].m].n = M[S.sched[i].m].person || M[S.sched[i].m].id.startsWith('cust') ? f.name.trim() : M[S.sched[i].m].n); } else S.sched.push(rec);
      L.toast('📅 Betaling ingepland voor ' + L.dshort(f.date));
    } else if (f.k === 'exp') {
      const rec = { id: f.id || 'e' + (++S.seq), label: f.name.trim(), m: null, a: signed, date: f.date, include: true, status: 'open', note: '' };
      if (f.id) { const i = S.expected.findIndex(s => s.id === f.id); S.expected[i] = Object.assign(S.expected[i], rec); } else S.expected.push(rec); L.toast('🕒 Verwachting toegevoegd');
    } else { api.Predictions({ action: 'create', label: f.name.trim(), amount: signed, freq: f.freq, next: f.date, cat: f.cat }); L.toast('🔮 Patroon aangemaakt — Lumo houdt rekening ermee'); }
    L.closeSheet(); L.confetti(30); L.render(true);
  };
  A.editSched = d => { const s = S.sched.find(x => x.id === d.id); L.closeSheet(true); U.form = { k: 'sched', id: s.id, dir: -1, name: s.note || (M[s.m] || {}).n || '', amount: Math.abs(s.a), date: s.date || addD(TODAY, 3), freq: s.freq, cat: 'kosten' }; L.openSheet(formHTML); };
  A.editExp = d => { const s = S.expected.find(x => x.id === d.id); L.closeSheet(true); U.form = { k: 'exp', id: s.id, dir: s.a > 0 ? 1 : -1, name: s.label, amount: Math.abs(s.a), date: s.date, freq: 'once', cat: 'kosten' }; L.openSheet(formHTML); };

  /* ================================================================
     Rekeningen kiezen + toevoegen (PSD2)
     ================================================================ */
  const TYPE = { payment: 'Betaalrekening', external: 'Extern · PSD2', savings: 'Spaarrekening', invest: 'Beleggingen', mortgage: 'Hypotheek' };
  A.accounts = () => L.openSheet(accHTML);
  function accHTML() {
    const accs = S.data.accounts; const groups = [['payment', 'Betalen'], ['external', 'Andere banken (PSD2)'], ['savings', 'Sparen'], ['invest', 'Beleggen'], ['mortgage', 'Hypotheek']];
    const tot = sum(accs.filter(a => S.selected.has(a.id) && a.type !== 'mortgage').map(L.balanceOf));
    return `<div class="sh2"><h2>Rekeningen in beeld</h2><p class="mut">Kies welke rekeningen meetellen in alle overzichten, saldo’s en voorspellingen.</p></div><div class="acctot"><small>Totaal geselecteerd</small><b>${eur0(tot)}</b></div>
${groups.map(([ty, nm]) => { const l = accs.filter(a => a.type === ty); if (!l.length) return ''; return `<div class="cph">${nm}</div><div class="card list">${l.map(a => `<label class="row acc"><span class="bk" style="background:${a.color || (a.bank === 'Lumo' ? 'var(--ac)' : '#64748B')}">${ty === 'savings' ? '🐷' : ty === 'invest' ? '📈' : ty === 'mortgage' ? '🏡' : a.bank[0]}</span><span class="rm"><b>${esc(a.name)}${a.new ? ' <i class="newb">nieuw</i>' : ''}</b><small>${ty === 'external' ? ic('lock', 12) + ' Verbonden t/m ' + L.dshort(addD(TODAY, 150)) + ' · ' : ''}${esc(a.iban)}</small></span><span class="ra">${eur0(L.balanceOf(a))}</span><span class="sw"><input type="checkbox" ${S.selected.has(a.id) ? 'checked' : ''} data-a="toggleAcc" data-id="${a.id}"><i></i></span></label>`).join('')}</div>`; }).join('')}
<button class="btn block ghost addb" data-a="addacc">${ic('plus', 18)} Rekening toevoegen</button><p class="mut sm c">Gegevens van andere banken haal je op via PSD2 (alleen-lezen) — jij houdt de regie en kunt de toestemming altijd intrekken.</p>`;
  }
  A.toggleAcc = (d, el) => { const cash = S.data.accounts.filter(a => a.type === 'payment' || a.type === 'external'); if (!el.checked) { const left = [...S.selected].filter(i => i !== d.id && cash.some(c => c.id === i)); if (!left.length && cash.some(c => c.id === d.id)) { el.checked = true; L.toast('Houd minstens één betaalrekening aan'); return; } S.selected.delete(d.id); } else S.selected.add(d.id); L.tap(); L.refreshSheet(); L.render(true); };
  A.addacc = () => { U.add = { step: 0, bank: null }; if (L.sheets.length) L.closeSheet(true); L.openSheet(addHTML, { full: true }); };
  function addHTML() {
    const a = U.add; if (a.step === 0) return `<div class="sh2"><h2>Rekening toevoegen</h2><p class="mut">Kies je bank. Je logt veilig in bij die bank — Lumo ziet nooit je wachtwoord.</p></div><div class="banks">${L.BANKS.map(b => `<button class="bank" data-a="pickBank" data-id="${b.id}"><i style="background:${b.c}">${b.n[0]}</i><span>${b.n}</span></button>`).join('')}</div>`;
    const b = L.BANKS.find(x => x.id === a.bank);
    if (a.step === 1) return `<div class="consent"><div class="cb" style="background:${b.c}">${b.n[0]}</div><h2>${b.n} → Lumo</h2><p class="mut">Lumo vraagt toestemming voor:</p><ul><li>${ic('check', 16)} Saldo en rekeninggegevens inzien</li><li>${ic('check', 16)} Transacties van de afgelopen 24 maanden</li><li>${ic('check', 16)} Vaste lasten en betalingen herkennen</li></ul><div class="card pad"><small class="mut">${ic('lock', 14)} Alleen-lezen · geldig 180 dagen · in te trekken via ${b.n}. Lumo kan nooit geld overmaken van deze rekening.</small></div><button class="btn block big" data-a="consent">Toestemming geven</button><button class="btn block ghost" data-a="closeSheet">Annuleren</button></div>`;
    if (a.step === 2) return `<div class="connecting"><div class="spinner"></div><h2>Verbinden met ${b.n}…</h2><ul class="steps">${['Beveiligde verbinding', 'Transacties ophalen', 'Winkels & locaties herkennen', 'Patronen en abonnementen zoeken'].map((s, i) => `<li class="${a.p > i ? 'done' : a.p === i ? 'now' : ''}">${a.p > i ? ic('check', 14) : '○'} ${s}</li>`).join('')}</ul></div>`;
    return `<div class="consent done"><div class="bigcheck">${ic('check', 40)}</div><h2>${b.n} is verbonden 🎉</h2><p class="mut">${a.n} transacties binnengehaald${a.np ? ' en ' + a.np + ' nieuwe patronen gevonden' : ''}. De rekening telt nu mee in je overzichten.</p><button class="btn block big" data-a="addDone">Bekijk mijn overzicht</button></div>`;
  }
  A.pickBank = d => { U.add.bank = d.id; U.add.step = 1; L.refreshSheet(); };
  A.consent = () => { U.add.step = 2; U.add.p = 0; L.refreshSheet(); const b = L.BANKS.find(x => x.id === U.add.bank); const tick = () => { if (U.add.step !== 2) return; U.add.p++; if (U.add.p >= 4) { const before = S.patterns.length; const acc = L.addAccount(b); U.add.n = S.data.tx.filter(t => t.acc === acc.id).length; U.add.np = Math.max(0, S.patterns.length - before); U.add.step = 3; L.confetti(110); L.tap(); } L.refreshSheet(); if (U.add.step === 2) setTimeout(tick, 620); }; setTimeout(tick, 620); };
  A.addDone = () => { L.closeSheet(); L.render(true); };

  /* ================================================================
     Persona-wissel
     ================================================================ */
  const GROUPS = { young: '18–30', family: '40–60', senior: '60+' };
  L.PGROUPS = [['18–30 · Vibes & Grip', ['sem', 'noor', 'daan']], ['18–30 · Nieuw bij Lumo', ['emma', 'jesse']], ['30–40 · Nieuwe fase', ['kim', 'lotte']], ['40–60 · Overzicht & zorg', ['marieke', 'marloes']], ['60+ · Rust', ['ria']]];
  L.personaCards = ids => (ids ? ids.map(i => L.PERSONAS[i]).filter(Boolean) : L.PGROUPS.flatMap(g => g[1]).map(i => L.PERSONAS[i])).map(p => `<button class="pcard" data-a="pickPersona" data-id="${p.id}" style="--a:${p.ac};--b:${p.ac2}"><span class="pa" style="background:linear-gradient(135deg,${p.ac},${p.ac2});color:${p.onac}">${p.name[0]}</span><span class="pm"><b>${esc(p.full.split(' & ')[0])} <small>${p.age} jr</small></b><em>${esc(p.role)} · ${esc(p.city)}</em><i>${esc(p.tagline)}</i></span><span class="pg">${p.age_band}</span></button>`).join('');
  A.persona = () => L.openSheet(() => `<div class="sh2"><h2>Wissel van ervaring</h2><p class="mut">Zelfde Lumo, acht totaal verschillende ervaringen — afgestemd op leeftijd, levensfase en situatie.</p></div>${L.PGROUPS.map(([t, ids]) => `<div class="cph">${t}</div><div class="pcards">${L.personaCards(ids)}</div>`).join('')}`, { full: true });

  /* ================================================================
     Zoeken + "Heb ik al geld ontvangen van X?"
     ================================================================ */
  A.search = () => { U.q = U.q || ''; L.openSheet(searchHTML, { full: true, after: b => { const i = $('#q', b); i && setTimeout(() => i.focus(), 350); } }); };
  function searchHTML() {
    const ex = S.expected.filter(e => e.status === 'open').slice(0, 2).map(e => e.label.split(' — ')[0]); const cf = S.cfg;
    const chips = ['Heb ik al geld van ' + (ex[0] || 'Vinted') + '?', cf.group === 'senior' ? 'Wanneer komt mijn AOW?' : 'Waar gaat mijn geld heen?', 'Koffie', 'Boodschappen', '#vakantie'];
    return `<div class="searchbar"><span>${ic('search', 18)}</span><input id="q" placeholder="Zoek winkel, categorie, tag of vraag iets…" value="${esc(U.q)}" data-in="q" autocomplete="off"><button class="x" data-a="qClear" aria-label="Wissen">${ic('x', 16)}</button></div><div id="qres">${searchRes(U.q)}</div>`.replace('__', '') + `<div class="qchips" id="qch" style="display:${U.q ? 'none' : ''}"><h4>Probeer eens</h4><div class="chips">${chips.map(c => `<button class="chip" data-a="qSet" data-id="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>`;
  }
  function findParty(q) { const toks = q.toLowerCase().replace(/[?.,!]/g, '').split(/\s+/).filter(w => w.length >= 3 && !['heb', 'ben', 'het', 'een', 'van', 'geld', 'al', 'ontvangen', 'binnen', 'gekregen', 'betaald', 'terug', 'mijn', 'wanneer', 'komt', 'nog', 'niet'].includes(w)); if (!toks.length) return null; const ids = Object.keys(M).filter(id => !M[id].pot); return ids.find(id => toks.some(t => M[id].n.toLowerCase().split(/[\s—-]+/).some(w => w.startsWith(t)))) || null; }
  function searchRes(q) {
    q = (q || '').trim(); if (!q) return ''; const ql = q.toLowerCase(); const recvQ = /(ontvang|binnen|gekregen|betaald|terug|geld van|uitbetaling|al .*van)/.test(ql); let card = '';
    const party = findParty(ql) || (ql.includes('aow') ? 'svb' : ql.includes('salaris') ? (S.cfg.rec.find(r => r.cat === 'salaris') || {}).m : null);
    if (party && (recvQ || S.expected.some(e => e.m === party && e.status === 'open') || ql.includes('aow') || ql.includes('salaris'))) {
      const got = api.SearchTransactions({ merchant: party, dir: 'in', from: addD(TODAY, -45), limit: 1 }).items[0]; const exp = S.expected.find(e => e.m === party && e.status === 'open'); const nm = M[party].n;
      const pat = S.patterns.find(p => p.m === party && p.dir > 0);
      if (exp && (!got || got.d < exp.date) && exp.date <= addD(TODAY, 0)) card = `<div class="answer no"><span class="ai">⏳</span><div><b>Nog niet. ${esc(nm)} heeft nog niet betaald.</b><p>Je verwachtte ${eur(exp.a)} rond ${L.dshort(exp.date)} (${L.rel(exp.date)}). ${exp.note ? esc(exp.note).replace(/\.?$/, '.') + ' ' : ''}Zodra het binnenkomt laten we het je weten.</p><button class="btn sm" data-a="qWatch">Meld me zodra het binnen is</button></div></div>`;
      else if (got) card = `<div class="answer yes"><span class="ai">✅</span><div><b>Ja! ${esc(nm)} heeft ${eur(got.a)} betaald.</b><p>Bijgeschreven ${L.dlong(got.d)} (${L.rel(got.d)})${got.note ? ' — ' + esc(got.note) : ''}.</p>${pat && pat.next ? `<small class="mut">Volgende verwacht: ${L.dshort(pat.next)}</small>` : ''}</div></div>`;
      else if (exp) card = `<div class="answer pend"><span class="ai">🕒</span><div><b>Nog onderweg</b><p>${esc(exp.label)}: ${eur(exp.a)} verwacht op ${L.dlong(exp.date)}.</p></div></div>`;
      else card = `<div class="answer no"><span class="ai">🔍</span><div><b>Geen betaling van ${esc(nm)} gevonden</b><p>In de afgelopen 45 dagen kwam er niets binnen. Wil je een verwachting toevoegen?</p><button class="btn sm" data-a="form" data-k="exp" data-pref='${JSON.stringify({ name: nm, dir: 1 }).replace(/'/g, '&#39;')}'>Verwachting toevoegen</button></div></div>`;
    }
    if (/waar.*(geld|heen)|uitgaven|wat geef ik/.test(ql)) { const [f] = L.fmBounds(TODAY, 0); const c = api.AmountsByCategory({ from: f, to: TODAY }); card += `<div class="answer yes"><span class="ai">📊</span><div><b>Je gaf ${eur0(c.total)} uit deze periode</b><p>${c.rows.slice(0, 3).map(r => `${r.icon} ${r.name} ${eur0(r.amount)}`).join(' · ')}</p><button class="btn sm" data-a="searchGo" data-r="spend">Bekijk uitgaven</button></div></div>`; }
    const r = api.SearchTransactions({ q: q.startsWith('#') ? '' : ql.replace(/heb ik al geld van|\?/g, '').trim(), tag: q.startsWith('#') ? q : undefined, limit: 40 });
    return card + (r.total ? `<div class="sech"><b>${r.total} resultaten</b><span>${eur(r.sum, { plus: true })}</span></div><div class="card list">${r.items.slice(0, 25).map(L.txRow).join('')}</div>` : (card ? '' : '<p class="empty">Niets gevonden. Probeer een winkelnaam, categorie of #tag.</p>'));
  }
  IN.q = v => { U.q = v; $('#qres').innerHTML = searchRes(v); const qc = $('#qch'); if (qc) qc.style.display = v ? 'none' : ''; };
  A.qSet = d => { U.q = d.id.replace('Waar gaat mijn geld heen?', 'Waar gaat mijn geld heen'); const i = $('#q'); i.value = U.q; IN.q(U.q); };
  A.qClear = () => { U.q = ''; const i = $('#q'); i.value = ''; IN.q(''); i.focus(); };
  A.qWatch = () => L.toast('🔔 Oké — je krijgt een seintje zodra het binnen is');
  A.searchGo = d => { L.closeAllSheets(); L.go(d.r); };

  /* ================================================================
     Uitleg vrij te besteden
     ================================================================ */
  A.explainSafe = () => L.openSheet(() => {
    const s = L.safeToSpend(); const groups = {}; s.items.filter(i => i.amount < 0).forEach(i => { const k = i.transfer ? 'Sparen & potjes' : L.isIncomeCat(i.cat) ? (i.cat === 'terug' ? 'Terugbetalingen' : 'Overig') : (CATS[i.cat] ? PAR[CATS[i.cat].p].n : 'Overig'); groups[k] = (groups[k] || 0) - i.amount; });
    return `<div class="sh2"><h2>Zo rekenen we ${eur0(s.safe)} uit</h2><p class="mut">Alles wat al vaststaat tot ${L.dlong(s.nextPay)} gaat eraf. De rest is echt van jou.</p></div>
<div class="calc"><div class="cr1"><span>Saldo van je rekeningen</span><b>${eur0(s.bal)}</b></div>${s.inn ? `<div class="cr1 pos"><span>+ Verwachte inkomsten</span><b>+${eur0(s.inn)}</b></div>` : ''}<div class="cr1 neg"><span>− Vaste lasten & geplande betalingen</span><b>−${eur0(-s.out)}</b></div>${Object.entries(groups).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `<div class="cr1 sub"><span>${k}</span><em>${eur0(v)}</em></div>`).join('')}<div class="cr1 neg"><span>− Veiligheidsbuffer</span><b>−${eur0(s.buffer)}</b></div><div class="cr1 tot"><span>Vrij te besteden</span><b>${eur0(s.safe)}</b></div><div class="cr1 sub"><span>÷ ${s.days} dagen tot ${L.dshort(s.nextPay)}</span><em>${eur0(Math.max(0, s.perDay))} per dag</em></div></div>
${s.prelim ? `<div class="verdict near sm"><span class="vi">🔰</span><div><b>Voorlopig getal</b><p>Lumo kent je nog maar ${L.histDays()} dagen en houdt daarom 15% extra marge aan. Vul je salaris en vaste lasten in, of haal je geschiedenis op — dan wordt dit getal stevig.</p></div></div>` : ''}<p class="mut sm c">Gebaseerd op UpcomingPayments, UpcomingBalances en je gekozen rekeningen. Suggesties tellen niet mee tot jij ze bevestigt.</p><button class="btn block ghost" data-a="searchGo" data-r="upcoming">Bekijk alle komende betalingen</button>`;
  });
  A.health = () => L.openSheet(() => { const h = L.healthScore(); return `<div class="sh2"><h2>Jouw score: ${h.score}/100</h2><p class="mut">Vier dingen bepalen hoe gezond je financiële situatie is.</p></div>${h.parts.map(p => `<div class="hp"><div><b>${p.n}</b><small>${p.t}</small></div><div class="bar"><i style="width:${p.v * 100}%"></i></div></div>`).join('')}<p class="mut sm c">Bijvoorbeeld: ${h.score < 80 ? 'verhoog je buffer naar 6 maanden uitgaven voor het volle punt.' : 'houd dit vast — je zit uitstekend.'}</p>`; });

  /* ================================================================
     Betaal-splitsen
     ================================================================ */
  A.split = d => { U.splitTx = d && d.id; U.splitWho = U.splitWho || { lars: true }; L.openSheet(splitHTML); };
  function splitHTML() {
    const base = (U.splitTx && S.data.tx.find(t => t.id === U.splitTx)) || api.SearchTransactions({ parent: 'eten', dir: 'out', limit: 8 }).items.filter(t => -t.a > 20)[0] || api.SearchTransactions({ dir: 'out', limit: 5 }).items[0]; U.splitBase = base; const who = Object.keys(U.splitWho).filter(k => U.splitWho[k]); const per = -base.a / (who.length + 1);
    const friends = [['lars', 'Lars'], ['tess', 'Tess'], ['mama', 'Mama'], ['peter', 'Peter']];
    return `<div class="sh2"><h2>Kosten splitsen</h2><p class="mut">Kies met wie je deelt — wij zetten de verwachte betalingen klaar.</p></div><div class="card row">${logo(base.m, 42)}<span class="rm"><b>${esc(M[base.m].n)}</b><small>${L.dshort(base.d)}</small></span><span class="ra">${eur(base.a)}</span></div><div class="friends">${friends.map(([k, n]) => `<button class="fr${U.splitWho[k] ? ' on' : ''}" data-a="splitWho" data-id="${k}">${logo(k, 52)}<span>${n}</span></button>`).join('')}</div><div class="splitamt"><small>Ieder betaalt</small><b>${eur(per)}</b></div><button class="btn block big" data-a="splitSend">Verstuur betaalverzoek${who.length > 1 ? 'en' : ''}</button><p class="mut sm c">Je ziet in je agenda wie al betaald heeft. Zonder dat je ze hoeft te appen.</p>`;
  }
  A.splitWho = d => { U.splitWho[d.id] = !U.splitWho[d.id]; L.refreshSheet(); };
  A.splitSend = () => { const base = U.splitBase; const who = Object.keys(U.splitWho).filter(k => U.splitWho[k]); if (!who.length) { L.toast('Kies minstens één persoon'); return; } const per = Math.round(-base.a / (who.length + 1) * 100) / 100; who.forEach(k => S.expected.push({ id: 'e' + (++S.seq), label: M[k].n.split(' ')[0] + ' — ' + M[base.m].n, m: k, a: per, date: addD(TODAY, 5), include: true, status: 'open', note: 'Betaalverzoek verstuurd' })); L.closeSheet(); L.confetti(60); L.toast('🧾 Verzoek verstuurd naar ' + who.length + ' vriend' + (who.length > 1 ? 'en' : '') + ' — staat in je agenda'); L.render(true); };

  /* ================================================================
     WEALTH (gezin)
     ================================================================ */
  V.wealth = {
    render() {
      const nw = L.netWorth(); const inv = S.data.accounts.find(a => a.type === 'invest'); const m = S.data.accounts.find(a => a.type === 'mortgage'); const pots = api.LifeGoal({ action: 'list' }); const ins = S.cfg.ins; const pen = S.cfg.pension;
      const sim = L.mortgageSim(U.mtg.extra); const paid = (m.origin - m.debt) / m.origin; const ltv = m.debt / m.house; const y1 = inv.series[inv.series.length - 13] ? inv.value / inv.series[inv.series.length - 13].v - 1 : 0;
      const tot = sum(ins.map(i => i.mo)); const penNow = pen.aow + pen.pension; const pct = penNow / pen.nowNet; const yrs = Math.max(0, 67 - S.cfg.age);
      return `${L.topbar()}<div class="titlebar"><h1>Vermogen</h1></div>
<section class="card hero fam nwh"><div class="hl"><span>Netto vermogen</span></div><div class="hamt"><span data-count="${nw.net}" data-fmt="eur" data-dec="0">${eur0(nw.net)}</span></div>${L.spark(nw.series, { h: 100, id: 'nw2' })}<div class="stackbar">${nw.parts.map(p => `<i style="flex:${Math.max(1, p.v)};background:${p.c}"></i>`).join('')}</div><div class="legend">${nw.parts.map(p => `<span><i style="background:${p.c}"></i>${p.n} <b>${eur0(p.v)}</b></span>`).join('')}</div></section>
${sec('Hypotheek')}<section class="card mtg"><div class="mt1"><div><small>Restschuld</small><b>${eur0(m.debt)}</b></div><div><small>Rente</small><b>${String(m.rate).replace('.', ',')}%</b><em>vast t/m ${pD(m.fixedUntil).getFullYear()}</em></div><div><small>Per maand</small><b>${eur(m.monthly)}</b></div></div><div class="bar"><i style="width:${paid * 100}%"></i></div><div class="barl"><span>${Math.round(paid * 100)}% afgelost</span><span>Woningwaarde ${eur0(m.house)} · LTV ${Math.round(ltv * 100)}%</span></div>
<div class="sim"><label>Extra aflossen: <b id="mx">${eur0(U.mtg.extra)}</b> per maand</label><input type="range" min="0" max="800" step="50" value="${U.mtg.extra}" data-in="mtgExtra"><div class="simres" id="mres">${mtgRes(sim)}</div></div></section>
${sec('Beleggingen')}<section class="card inv"><div class="mt1"><div><small>Waarde</small><b>${eur0(inv.value)}</b></div><div><small>Afgelopen jaar</small><b class="${y1 >= 0 ? 'pos' : 'neg'}">${y1 >= 0 ? '+' : ''}${(y1 * 100).toFixed(1).replace('.', ',')}%</b></div><div><small>Inleg</small><b>€ 300</b><em>per maand</em></div></div>${L.spark(inv.series.map(s => ({ date: s.d, balance: s.v })), { h: 80, id: 'inv', color: '#1E3A8A' })}<div class="holds">${inv.holdings.map(h => `<div class="hold"><div><b>${h.n}</b><small>${h.t}</small></div><div class="hb2"><i style="width:${h.v / inv.value * 100}%"></i></div><span>${eur0(h.v)}<small class="${h.p >= 0 ? 'pos' : 'neg'}">${h.p >= 0 ? '+' : ''}${String(h.p).replace('.', ',')}%</small></span></div>`).join('')}</div></section>
${sec('Verzekeringen', `<small class="mut">${eur0(tot)}/mnd</small>`)}<div class="card list">${ins.map(i => `<div class="row">${logo(i.m, 42)}<span class="rm"><b>${i.n}</b><small>${i.note}</small>${i.tip ? `<span class="pill sug">💡 ${i.tip.text}</span>` : ''}</span><span class="ra">${eur0(i.mo)}<small class="dl">/mnd</small></span></div>`).join('')}</div>
${sec('Pensioen')}<section class="card pen"><div class="mt1"><div><small>Straks per maand</small><b>${eur0(penNow)}</b></div><div><small>Huidig netto</small><b>${eur0(pen.nowNet)}</b></div><div><small>Over</small><b>${yrs} jaar</b></div></div><div class="penbar"><i style="width:${pct * 100}%"></i><u style="left:${pen.target * 100}%"><s>doel ${Math.round(pen.target * 100)}%</s></u></div><div class="barl"><span>${Math.round(pct * 100)}% van je huidig inkomen</span><span>AOW ${eur0(pen.aow)} + pensioen ${eur0(pen.pension)}</span></div><p class="mut sm">${pct < pen.target ? `Voor ${Math.round(pen.target * 100)}% mis je nog ±${eur0(pen.target * pen.nowNet - penNow)} per maand. ±€${Math.round((pen.target * pen.nowNet - penNow) / (yrs * 12) * 400)} extra inleggen per maand overbrugt dit.` : 'Je zit boven je doel. Mooi!'}</p></section>
${sec('Potjes & grote uitgaven', `<button class="lnk" data-a="afford">Kan ik dit?</button>`)}<div class="stack">${pots.map(g => L.potCard(g)).join('')}</div><button class="btn ghost block" data-a="newPot">+ Nieuw potje</button>`;
    }
  };
  const mtgRes = s => s.saved > 0 ? `<div><small>Rente-besparing</small><b class="pos">${eur0(s.saved)}</b></div><div><small>Eerder klaar</small><b class="pos">${String(s.yearsSaved).replace('.', ',')} jaar</b></div><div><small>Vrij van schuld</small><b>${pD(s.payoff1).getFullYear()}</b></div>` : `<div><small>Vrij van schuld</small><b>${pD(s.payoff0).getFullYear()}</b></div><div class="mut sm" style="grid-column:span 2">Schuif de slider om te zien wat extra aflossen oplevert.</div>`;
  IN.mtgExtra = v => { U.mtg.extra = +v; $('#mx').textContent = eur0(+v); $('#mres').innerHTML = mtgRes(L.mortgageSim(+v)); };

  /* ================================================================
     SENIOR (60+) — "Rust"
     ================================================================ */
  V.homeSenior = {
    render() {
      const cfg = S.cfg, s = L.safeToSpend(); const [f] = L.fmBounds(TODAY, 0); const cur = api.AmountsByCategory({ from: f, to: TODAY }); const up = api.UpcomingPayments({ to: addD(TODAY, 7) }).filter(i => !i.suggestion && i.state !== 'refused'); const ins = api.Insights({ limit: 6 });
      const top = ins.find(n => n.kind === 'fraud') || ins[0]; const inc = api.SearchTransactions({ dir: 'in', from: f, to: TODAY }).items.filter(t => L.isIncome(t) && t.a > 300 && !(M[t.m] || {}).person);
      return `<header class="top"><button class="who" data-a="persona">${L.avatar(cfg, 46)}</button><div class="hi"><small>${L.hello()},</small><b>${esc(cfg.name)}</b></div><button class="ib big" data-a="speak" data-t="home" aria-label="Lees voor">${ic('volume', 26)}</button></header>
<section class="card hero sen" id="speakhome"><div class="hl"><span>Dit kunt u nog uitgeven</span></div><div class="hamt"><span data-count="${Math.max(0, Math.round(s.safe))}" data-fmt="eur" data-dec="0">${eur0(s.safe)}</span></div><div class="hsub">tot ${L.dlong(s.nextPay)} · dat is ongeveer <b>${eur0(Math.max(0, s.perDay))}</b> per dag.<br>Al uw vaste lasten zijn hierin al verrekend.</div></section>
<div class="tiles3"><button class="tile" data-a="accounts"><small>Op uw rekening</small><b>${eur0(s.bal)}</b></button><button class="tile" data-a="go" data-r="upcoming"><small>Komt eraan (7 dgn)</small><b>${up.length} betaling${up.length === 1 ? '' : 'en'}</b></button><button class="tile" data-a="go" data-r="spend"><small>Uitgegeven deze maand</small><b>${eur0(cur.total)}</b></button></div>
${top ? `<section class="card alertc ${top.kind}"><div class="at">${top.icon} <b>${top.kind === 'fraud' ? 'Let op' : 'Goed om te weten'}</b></div><h3>${esc(top.title)}</h3><p>${esc(top.body)}</p><div class="nacts">${top.cta ? `<button class="btn big ${top.cta.a === 'refuseDD' ? 'danger' : ''}" data-a="${top.cta.a}" ${top.cta.id ? `data-id="${top.cta.id}"` : ''} ${top.cta.r ? `data-r="${top.cta.r}"` : ''}>${top.cta.label}</button>` : ''}<button class="btn ghost big" data-a="speak" data-t="alert">${ic('volume', 20)} Lees voor</button></div></section>` : ''}
${sec('Dit is binnengekomen')}<div class="card list big">${inc.map(t => `<div class="row">${logo(t.m, 52)}<span class="rm"><b>${esc(M[t.m].n)}${t.note ? ' (' + esc(t.note) + ')' : ''}</b><small>${L.dlong(t.d)}</small></span><span class="ra pos">${ic('check', 20)} ${eur0(t.a)}</span></div>`).join('') || '<p class="empty">Nog niets deze maand</p>'}</div>
${cfg.trusted ? `<section class="card trusted"><span class="te">👩‍👧</span><div><b>${cfg.trusted.name} (${cfg.trusted.rel}) kijkt met u mee</b><small>Zij ziet alleen waarschuwingen en samenvattingen — geen losse betalingen. Elke actie keurt u zelf goed.${L.shared && L.shared.riaAudit && L.shared.riaAudit[0] ? ' Laatst: ' + esc(L.shared.riaAudit[0].t.toLowerCase()) + '.' : ''}</small></div></section>` : ''}
<div class="btnrow"><button class="btn big ghost" data-a="transfer">${ic('repeat', 22)} Geld overmaken</button><button class="btn big ghost" data-a="freeze">${ic('lock', 22)} ${U.frozen ? 'Pas weer aan' : 'Pas blokkeren'}</button></div>
<a class="btn block big ghost" href="tel:0800-0000" data-a="callbank">${ic('phone', 22)} Bel de bank — gratis</a>`;
    }
  };
  V.spendSenior = {
    render() {
      const u = U.spend; u.gran = 'fmonth'; const [f, t] = L.periodRange('fmonth', u.off); const to = u.off === 0 ? TODAY : t; const cur = api.AmountsByCategory({ from: f, to }); const [pf] = L.periodRange('fmonth', u.off - 1); const prev = api.AmountsByCategory({ from: pf, to: addD(pf, diffD(to, f)) }); const d = prev.total ? cur.total / prev.total - 1 : 0; const mx = cur.rows[0] ? cur.rows[0].amount : 1;
      return `<header class="top"><button class="who" data-a="persona">${L.avatar(S.cfg, 46)}</button><div class="hi"><b>Uitgegeven</b></div><button class="ib big" data-a="speak" data-t="spend">${ic('volume', 26)}</button></header>
<div class="pernav big"><button data-a="spendOff" data-d="-1">${ic('back', 24)}</button><div><b>${periodLabel2(f, t)}</b></div><button data-a="spendOff" data-d="1" ${u.off >= 0 ? 'disabled' : ''}>${ic('chev', 24)}</button></div>
<section class="card bigtotal sen" id="speakspend"><small>In deze periode uitgegeven</small><b data-count="${cur.total}" data-fmt="eur" data-dec="0">${eur0(cur.total)}</b><span class="delta ${d > 0.02 ? 'up' : d < -0.02 ? 'down' : ''}">${Math.abs(d) < 0.03 ? 'Ongeveer evenveel als in dezelfde dagen vorige maand' : d > 0 ? Math.round(d * 100) + '% meer dan in dezelfde dagen vorige maand' : Math.round(-d * 100) + '% minder dan in dezelfde dagen vorige maand'}</span></section>
<div class="hbars">${cur.rows.map(r => `<button class="hb3" data-a="openCat" data-id="${r.id}"><span class="hbe">${r.icon}</span><span class="hbm"><b>${r.name}</b><span class="hbt"><i style="width:${r.amount / mx * 100}%;background:${r.color}"></i></span></span><span class="hbv">${eur0(r.amount)}</span></button>`).join('')}</div>`;
    }
  };
  const periodLabel2 = (f, t) => L.dshort(f) + ' – ' + L.dshort(t);
  V.help = {
    render() {
      const cfg = S.cfg; const fs = U.fs || 1.25;
      return `<header class="top"><button class="who" data-a="persona">${L.avatar(cfg, 46)}</button><div class="hi"><b>Hulp & instellingen</b></div><span class="ib"></span></header>
<section class="card pad"><h3>Tekstgrootte</h3><div class="fsrow"><button class="btn ghost" data-a="fs" data-d="-0.1">A−</button><span id="fsv">${Math.round(fs * 100)}%</span><button class="btn ghost" data-a="fs" data-d="0.1">A+</button></div></section>
<section class="card toggles big"><label class="trow"><span class="te">🔊</span><span class="tm"><b>Berichten voorlezen</b><small>Tik op de luidspreker voor uitleg</small></span><span class="sw"><input type="checkbox" checked><i></i></span></label><label class="trow"><span class="te">🌓</span><span class="tm"><b>Extra hoog contrast</b></span><span class="sw"><input type="checkbox" data-a="contrast" ${U.contrast ? 'checked' : ''}><i></i></span></label><label class="trow"><span class="te">👩‍👧</span><span class="tm"><b>${cfg.trusted.name} mag meekijken</b><small>Alleen waarschuwingen, nooit uw pincode</small></span><span class="sw"><input type="checkbox" checked><i></i></span></label></section>
${sec('Oplichters herkennen')}<div class="card list big tips">${[['📞', 'De bank belt u nooit om uw pincode te vragen', 'Hang op en bel zelf het nummer op uw pas.'], ['💶', 'Geen "veilige rekening"', 'De bank vraagt u nooit geld over te maken om het te beschermen.'], ['🔗', 'Klik niet op links in sms of mail', 'Ga zelf naar de app of website van de bank.'], ['🧑‍💼', 'Een "helpdeskmedewerker" aan de deur?', 'Geef nooit uw pas of code mee. Bel ons.']].map(t => `<div class="row"><span class="te">${t[0]}</span><span class="rm"><b>${t[1]}</b><small>${t[2]}</small></span></div>`).join('')}</div>
<a class="btn block big" href="tel:0800-0000" data-a="callbank">${ic('phone', 22)} Bel de bank — 0800 - 0000</a>
${sec('Wat Marloes voor u deed')}<div class="card hist big">${((L.shared && L.shared.riaAudit) || []).concat([{ d: addD(TODAY, -79), icon: '🔒', t: 'U gaf Marloes toestemming om mee te kijken', s: 'Alleen waarschuwingen en samenvattingen' }]).slice(0, 5).map(a => `<div class="hrow"><span class="hi2">${a.icon}</span><span class="hm"><b>${esc(a.t)}</b><small>${L.dgroup(a.d)} · ${esc(a.s)}</small></span></div>`).join('')}</div>
${sec('Meer')}<div class="card list big"><button class="row" data-a="go" data-r="review"><span class="te">🧭</span><span class="rm"><b>Terugblik: hoe sta ik ervoor?</b><small>Doelen · betaalbaarheid · vermogen · uitgaven vs. vorige periode</small></span>${ic('chev', 18)}</button><button class="row" data-a="go" data-r="pro"><span class="te">🧪</span><span class="rm"><b>Pro: spaarregels</b><small>Regels visualiseren · 8 weken vooruit simuleren</small></span>${ic('chev', 18)}</button><button class="row" data-a="look"><span class="te">🎨</span><span class="rm"><b>Stijl proberen</b><small>Donker/licht · 18- of 30-jarigen-look</small></span>${ic('chev', 18)}</button><button class="row" data-a="accounts"><span class="te">🏦</span><span class="rm"><b>Mijn rekeningen</b></span>${ic('chev', 20)}</button><button class="row" data-a="topupRule"><span class="te">🛟</span><span class="rm"><b>Automatisch aanvullen</b><small>Zodat een betaling nooit mislukt</small></span>${ic('chev', 20)}</button><button class="row" data-a="persona"><span class="te">🔁</span><span class="rm"><b>Wissel van ervaring (demo)</b></span>${ic('chev', 20)}</button><button class="row" data-a="go" data-r="services"><span class="te">⚙️</span><span class="rm"><b>Onder de motorkap</b><small>Welke services draaien hier</small></span>${ic('chev', 20)}</button></div>`;
    }
  };
  A.fs = d => { U.fs = Math.max(1, Math.min(1.6, (U.fs || 1.25) + +d.d)); document.documentElement.style.setProperty('--fs', U.fs); $('#fsv').textContent = Math.round(U.fs * 100) + '%'; };
  A.contrast = (d, el) => { U.contrast = el.checked; document.body.classList.toggle('hc', el.checked); };
  A.callbank = (d, el, e) => { e.preventDefault(); L.toast('📞 Demo: hier zou de bank gebeld worden'); };
  A.speak = d => { if (!('speechSynthesis' in window)) { L.toast('Voorlezen wordt niet ondersteund op dit apparaat'); return; } speechSynthesis.cancel(); let txt = ''; if (d.t === 'alert') { const c = $('.alertc'); txt = c ? c.innerText.replace(/Lees voor/, '') : ''; } else { const c = $(d.t === 'home' ? '#speakhome' : '#speakspend'); txt = c ? c.innerText : ''; if (d.t === 'home') { const s = L.safeToSpend(); txt = `Goedendag ${S.cfg.name}. U kunt nog ${Math.round(s.safe)} euro uitgeven tot ${L.dlong(s.nextPay)}. Dat is ongeveer ${Math.round(s.perDay)} euro per dag. Al uw vaste lasten zijn hierin verrekend.`; } } const u = new SpeechSynthesisUtterance(txt.replace(/€/g, 'euro ')); u.lang = 'nl-NL'; u.rate = 0.9; speechSynthesis.speak(u); L.toast('🔊 Wordt voorgelezen…'); };

  /* ================================================================
     MEER
     ================================================================ */
  V.more = {
    render() {
      const cfg = S.cfg; const n = Object.keys(S.counts).reduce((a, k) => a + S.counts[k], 0);
      return `${L.topbar()}<div class="titlebar"><h1>Meer</h1></div>
<section class="card prof"><span class="pa big" style="background:linear-gradient(135deg,${cfg.ac},${cfg.ac2});color:${cfg.onac}">${cfg.name[0]}</span><div><b>${esc(cfg.full)}</b><small>${esc(cfg.role)} · ${esc(cfg.city)}</small></div><button class="btn sm ghost" data-a="persona">Wissel</button></section>
<div class="card list"><button class="row" data-a="go" data-r="review"><span class="te">🧭</span><span class="rm"><b>Terugblik: hoe sta ik ervoor?</b><small>Doelen · betaalbaarheid · vermogen · uitgaven vs. vorige periode</small></span>${ic('chev', 18)}</button><button class="row" data-a="go" data-r="pro"><span class="te">🧪</span><span class="rm"><b>Pro: spaarregels</b><small>Regels visualiseren · 8 weken vooruit simuleren</small></span>${ic('chev', 18)}</button><button class="row" data-a="look"><span class="te">🎨</span><span class="rm"><b>Stijl proberen</b><small>Donker/licht · 18- of 30-jarigen-look</small></span>${ic('chev', 18)}</button><button class="row" data-a="accounts"><span class="te">🏦</span><span class="rm"><b>Mijn rekeningen</b><small>${S.selected.size} van ${S.data.accounts.length} in beeld · PSD2 beheren</small></span>${ic('chev', 18)}</button><button class="row" data-a="go" data-r="subs"><span class="te">🔁</span><span class="rm"><b>Abonnementen</b><small>${L.subscriptions().length} herkend</small></span>${ic('chev', 18)}</button><button class="row" data-a="wrapped"><span class="te">🎬</span><span class="rm"><b>Lumo Wrapped</b></span>${ic('chev', 18)}</button></div>
<div class="card toggles"><button class="trow" data-a="topupRule"><span class="te">🛟</span><span class="tm"><b>Automatisch aanvullen</b><small>Vul je saldo aan als een afschrijving niet past</small></span>${ic('chev', 18)}</button><button class="trow" data-a="simPush"><span class="te">🧪</span><span class="tm"><b>Simuleer pushbericht</b><small>Afschrijving die niet betaald kan worden</small></span>${ic('chev', 18)}</button><label class="trow"><span class="te">🔔</span><span class="tm"><b>Slimme nudges</b><small>Alleen als het relevant is — nooit spam</small></span><span class="sw"><input type="checkbox" checked><i></i></span></label><label class="trow"><span class="te">🔥</span><span class="tm"><b>Roast-modus</b></span><span class="sw"><input type="checkbox" ${S.roast ? 'checked' : ''} data-a="toggleRoast"><i></i></span></label></div>
<button class="card svccta" data-a="go" data-r="services"><span class="te">⚙️</span><div><b>Onder de motorkap</b><small>${n} service-calls gedaan in deze sessie — bekijk welke services dit scherm aandrijven</small></div>${ic('chev', 18)}</button>
<div class="card list"><button class="row" data-a="resetDemo"><span class="te">♻️</span><span class="rm"><b>Demo resetten</b><small>Alle wijzigingen terugzetten</small></span></button></div><p class="mut sm c">Lumo demo · alle data is synthetisch · logo’s zijn nagebootste monogrammen</p>`;
    }
  };
  A.resetDemo = () => { L.shared = {}; L.start(S.pid, true); L.toast('Demo is gereset'); };

  /* ================================================================
     ONDER DE MOTORKAP — services showcase
     ================================================================ */
  const SERVICES = [
    ['SearchTransactions', '🔎', 'Zoek transacties op tekst, categorie, winkel, tag, bedrag en periode.', ['Zoeken', 'Transactielijst', 'Heb ik al geld…?', 'Tags'], () => ({ q: 'koffie', limit: 3 })],
    ['RetrieveHistory', '📉', 'Dagelijkse saldi uit het verleden, over meerdere rekeningen.', ['Saldo-trend', 'Idle cash-nudge'], () => ({ days: 14 })],
    ['UpcomingBalances', '🔭', 'Voorspeld saldo per dag op basis van alles wat eraan komt.', ['Vrij te besteden', 'Agenda-grafiek', 'Laag-saldo-nudge'], () => ({ days: 7 })],
    ['AmountsByCategory', '🍩', 'Uitgaven per categorie of hoofdcategorie voor elke periode.', ['Uitgaven-donut', 'Wrapped', 'Slim besparen'], () => { const [f] = L.fmBounds(TODAY, 0); return { from: f, to: TODAY }; }],
    ['AmountsByMerchant', '🏪', 'Uitgaven per winkel/merchant, optioneel binnen een categorie.', ['Winkels-tab', 'Categorie-detail', 'Wrapped'], () => { const [f] = L.fmBounds(TODAY, 0); return { from: f, to: TODAY, limit: 3 }; }],
    ['TransactionSeries', '📊', 'Tijdreeks per week, maand of financiële maand (start op salarisdag).', ['Staafgrafiek', 'Tags', 'Spike-detectie'], () => ({ granularity: 'fmonth', count: 3 })],
    ['UpcomingPayments', '📅', 'Voorspeld, aangekondigde incasso’s, geplande en verwachte betalingen.', ['Agenda', 'Kalender', 'Vrij te besteden'], () => ({ to: addD(TODAY, 10) })],
    ['Predictions', '🔮', 'Patronen herkennen, bevestigen, afwijzen, aanmaken en verwijderen.', ['Suggesties', 'Abonnementen', 'Eigen patroon'], () => ({ action: 'list', status: 'suggested' })],
    ['LifeGoal', '🎯', 'Potjes met doel, datum en inleg — inclusief haalbaarheidscheck en het meebewegende spaardoel (plan · deposit · withdraw · recalc · afford).', ['Potjes', 'Slimme inleg', 'Kan ik dit betalen?', 'Hypotheek-sim'], () => { const g = S.pots.find(x => x.adaptive) || S.pots[0]; return g && g.adaptive ? { action: 'plan', id: g.id, change: 300 } : { action: 'check', target: 2000, months: 6 }; }],
    ['Insights', '💡', 'Bepaalt relevante nudges op basis van nieuwe transacties, voorspellingen en doelen.', ['Nudges op Home', 'Fraude-alert', 'Streaks'], () => ({ limit: 3 })]
  ];
  const WISH = [
    ['🏷️', 'MerchantEnrichment', 'Naam, logo, locatie, openingstijden en categorie-zekerheid per tegenpartij. Nu gesimuleerd met monogrammen.', 'Hoog'],
    ['🤝', 'PaymentRequests (Tikkie-achtig)', 'Betaalverzoeken sturen en status volgen — voedt “kosten splitsen” en “heb ik al geld ontvangen?”.', 'Hoog'],
    ['📈', 'Benchmarks', 'Anonieme vergelijking per leeftijd, regio en categorie: “mensen zoals jij geven €X uit aan Y”.', 'Middel'],
    ['🛡️', 'RiskSignals', 'Risicoscore op nieuwe incassanten en ontvangers — cruciaal voor de 60+-ervaring (oplichting, “bankhelpdeskfraude”).', 'Hoog'],
    ['🔔', 'NotificationDelivery', 'Push/e-mail/in-app met toestemming, frequentiecaps en stille uren, zodat nudges nooit irriteren.', 'Hoog'],
    ['🔁', 'SubscriptionIntelligence', 'Opzeglinks, prijsverhogingen uit een merchant-feed, proefperiode-einde detecteren.', 'Middel'],
    ['🔐', 'ConsentManager (PSD2)', 'Status en vernieuwing van 180-dagen-toestemmingen per externe bank.', 'Middel'],
    ['🏡', 'Wealth: Beleggen · Hypotheek · Verzekeringen · Pensioen', 'Posities, rente, aflosschema, WOZ, premies, pensioenoverzicht.', 'Middel'],
    ['🏛️', 'PublicData: DUO · Toeslagen · AOW', 'Studieschuld, toeslagen en AOW-data om inkomsten én kansen te voorspellen.', 'Laag'],
    ['🗣️', 'NaturalLanguage & Voice', 'Vragen als “heb ik al geld van Vinted?” → juiste service-call; voorlezen voor 60+.', 'Middel'],
    ['👪', 'TrustedContact', 'Een vertrouwenspersoon die alleen waarschuwingen ziet.', 'Middel']
  ];
  V.services = {
    render() {
      const tot = Object.values(S.counts).reduce((a, b) => a + b, 0); const pats = S.patterns.filter(p => p.status !== 'rejected' && (L.accById(p.acc) || {}).type !== 'savings');
      return `${L.subhead('Onder de motorkap')}
<section class="card arch"><h3>Zo werkt Lumo</h3><p class="mut sm">Elk scherm vraagt data op bij kleine, herbruikbare services. De app bevat geen eigen logica voor saldo’s, patronen of nudges.</p>
<div class="archd"><div class="ab app"><b>Lumo app</b><small>SPA · ${S.cfg.group === 'young' ? 'Vibes' : S.cfg.group === 'family' ? 'Overzicht' : 'Rust'}-ervaring</small></div><div class="ar">⇄</div><div class="ab svc"><b>10 services</b><small>${tot} calls deze sessie</small></div><div class="ar">⇄</div><div class="ab data"><b>Bronnen</b><small>transacties · rekeningen · patronen</small></div></div>
<div class="domain"><span>Rekening</span><i>→</i><span>Spaarpotje</span><span class="sp"></span><span>Transactie</span><i>→</i><span>Categorie</span><i>→</i><span>Hoofdcat.</span><span class="sp"></span><span>Merchant + geo</span><span>Tags</span><span>Patroon + zekerheid</span><span>Incasso</span><span>Gepland</span><span>Verwacht</span><span>Abonnement</span></div></section>
<section class="card pat"><h3>🔮 Patroonherkenning live</h3><div class="mt1"><div><small>Patronen</small><b>${pats.filter(p => !p.manual).length}</b></div><div><small>Zeker (≥ 88%)</small><b>${pats.filter(p => p.status === 'certain' || p.status === 'accepted').length}</b></div><div><small>Suggesties</small><b>${pats.filter(p => p.status === 'suggested').length}</b></div></div><p class="mut sm">Zekerheid = 30% basis + 35% regelmaat van de interval + 20% bedragstabiliteit + 15% aantal waarnemingen. Een betaling die niet op de verwachte dag komt, krijgt een venster (bijv. 1 dag eerder tot 3 dagen later) vóór we haar “gemist” noemen.</p></section>
<section class="card pat"><h3>🔄 Meebewegend spaardoel</h3><p class="mut sm">Inleg = (doelbedrag − saldo potje) ÷ aantal resterende overboekmomenten tot de doeldatum, afgerond op hele euro’s omhoog; de laatste overboeking is kleiner zodat het doel exact gehaald wordt. Dag 29–31 schuift in korte maanden naar de laatste dag (ook 29 februari). Doeldatum verstreken of vóór de volgende overboeking → inhaalbedrag.</p><div class="mt1"><div><small>Extra storting</small><b class="pos">inleg ↓</b></div><div><small>Opname</small><b class="warnt">inleg ↑</b></div><div><small>Betaalbaar?</small><b>saldo bron</b></div></div><p class="mut sm">Na elke wijziging zet <b>LifeGoal</b> de geplande overboekingen in de agenda opnieuw klaar en toetst <b>UpcomingBalances</b> het nieuwe bedrag op de bronrekening op het overboekmoment: <span class="pos">past ruim</span> · <span class="warnt">krap</span> · <span class="neg">niet betaalbaar</span>, met oplossingen (verlengen, extra storting, partnerbijdrage, andere dag).</p></section>
${sec('De 10 services', `<small class="mut">tik op Probeer</small>`)}
<div class="svcs">${SERVICES.map((s, i) => `<article class="card svc" id="svc-${s[0]}"><div class="sh1"><span class="se">${s[1]}</span><div><b>${s[0]}</b><span class="cnt">${S.counts[s[0]] || 0}× aangeroepen</span></div><button class="btn sm" data-a="svcTry" data-id="${i}">${ic('play', 12)} Probeer</button></div><p>${s[2]}</p><div class="chips">${s[3].map(c => `<span class="chip">${c}</span>`).join('')}</div></article>`).join('')}</div>
${sec('Live API-log', `<small class="mut">laatste calls</small>`)}<div class="card list log" id="loglist">${logHTML(14)}</div>
${sec('Extra services voor een nóg beter product', `<small class="mut">te onderzoeken</small>`)}<div class="wish">${WISH.map(w => `<div class="card w"><span class="we">${w[0]}</span><div><b>${w[1]}</b><p>${w[2]}</p></div><em class="pr ${w[3]}">${w[3]}</em></div>`).join('')}</div>`;
    }
  };
  function logHTML(n) { return S.log.slice(0, n).map(e => `<div class="lg"><b>${e.name}</b>${e.action ? `<em>${e.action}</em>` : ''}<span>${esc(e.summary || '')}</span><small>${e.ms.toFixed(1)} ms · ${e.screen}</small></div>`).join('') || '<p class="empty">Nog geen calls</p>'; }
  L.logHTML = logHTML;
  A.svcTry = d => { const s = SERVICES[+d.id]; const p = s[4](); const t0 = performance.now(); const r = api[s[0]](p); const ms = performance.now() - t0; let js = JSON.stringify(r, (k, v) => Array.isArray(v) && v.length > 3 ? v.slice(0, 3).concat(['… +' + (v.length - 3)]) : v, 1); if (js.length > 1800) js = js.slice(0, 1800) + '\n…'; L.openSheet(() => `<div class="sh2"><h2>${s[1]} ${s[0]}</h2><p class="mut">${s[2]}</p></div><h4>Request</h4><pre class="code">${esc(JSON.stringify(p, null, 1))}</pre><h4>Response <small class="mut">· ${ms.toFixed(1)} ms</small></h4><pre class="code">${esc(js)}</pre>`); };

  /* dev-paneel (rechts op desktop / sheet op mobiel) */
  L.devHTML = () => `<div class="devh"><b>${ic('code', 16)} Live service-log</b><small>${Object.values(S.counts).reduce((a, b) => a + b, 0)} calls</small></div><div class="devs">${SERVICES.map(s => `<span class="dv${S.log.slice(0, 8).some(e => e.name === s[0]) ? ' hot' : ''}">${s[0]}${S.counts[s[0]] ? `<em>${S.counts[s[0]]}</em>` : ''}</span>`).join('')}</div><div class="devl">${logHTML(30)}</div>`;
  A.dev = () => L.openSheet(() => `<div class="sh2"><h2>Live service-log</h2><p class="mut">Elke tik op een scherm roept één of meer services aan.</p></div><div class="devpane">${L.devHTML()}</div>`, { full: true });

  /* ================================================================
     WRAPPED (stories)
     ================================================================ */
  A.wrapped = () => {
    if (S.cfg.id === 'sem' && L.semWrapped) { U.story = L.semWrapped(); storyRender(); arm(slideMs(U.story.slides[0])); return; }
    const [f] = L.fmBounds(TODAY, 0); const cur = api.AmountsByCategory({ from: f, to: TODAY }); const [pf] = L.fmBounds(TODAY, -1); const prev = api.AmountsByCategory({ from: pf, to: addD(pf, Math.max(1, diffD(TODAY, f))) });
    const mer = api.AmountsByMerchant({ from: f, to: TODAY, limit: 3 }); const days = {}; api.SearchTransactions({ from: f, to: TODAY, dir: 'out' }).items.filter(L.isSpend).forEach(t => days[t.d] = (days[t.d] || 0) - t.a); const best = Object.entries(days).sort((a, b) => b[1] - a[1])[0]; const p = L.personality(); const sts = L.safeToSpend(); const st = L.streak();
    const d = prev.total ? cur.total / prev.total - 1 : 0; const top = cur.rows[0]; const tm = mer.rows[0]; const MN = L.cap(L.MONL[pD(TODAY).getMonth()]); const saved = sum(api.SearchTransactions({ from: f, to: TODAY, transfers: true }).items.filter(t => t.transfer && t.cat === 'sparen' && t.a > 0 && t.acc === 'save').map(t => t.a));
    const roast = S.roast;
    U.story = {
      i: 0, slides: [
        { bg: ['#7C5CFF', '#FF5C8A'], big: '🎬', t: `Jouw ${MN}`, s: 'Lumo Wrapped is klaar. Klaar voor de waarheid?' },
        { bg: ['#0EA5E9', '#7C5CFF'], big: eur0(cur.total), t: 'Dit gaf je uit', s: Math.abs(d) < 0.03 ? 'Vrijwel gelijk aan vorige periode.' : d > 0 ? `${Math.round(d * 100)}% ${roast ? L.roastLine('wrapped_up') : 'meer dan vorige periode'}.` : `${Math.round(-d * 100)}% minder dan vorige periode. Netjes! 👏` },
        { bg: [top ? top.color : '#FF9F43', '#FF5C8A'], big: top ? top.icon : '🍔', t: top ? `${top.name} was je nr. 1` : '—', s: top ? `${eur0(top.amount)} · ${Math.round(top.share * 100)}% van alles${roast ? '. ' + L.roastLine('wrapped_top', { key: top.id }) : ''}` : '' },
        { bg: ['#10B981', '#0EA5E9'], big: tm ? '🏪' : '🛒', t: tm ? `Je lievelingsplek: ${tm.name}` : 'Geen favoriet', s: tm ? `${tm.count}× langs geweest · ${eur0(tm.amount)} totaal` : '' },
        { bg: ['#F59E0B', '#EF4444'], big: best ? L.dshort(best[0]) : '—', t: 'Je duurste dag', s: best ? `${eur0(best[1])} op één dag (${L.WDL[pD(best[0]).getDay()]})` : '' },
        { bg: ['#8B5CF6', '#EC4899'], big: p.e, t: `Jij bent ${p.n}`, s: p.traits.join(' · ') },
        { bg: ['#3DF2B0', '#7C5CFF'], big: saved ? eur0(saved) : eur0(Math.max(0, sts.safe)), t: saved ? 'Naar je potjes gespaard' : 'Nog vrij te besteden', s: st.days >= 2 ? `En ${st.days} dagen op rij onder je dagbudget 🔥` : 'Nog een mooie maand te gaan.', last: true }
      ]
    };
    storyRender(); arm(slideMs(U.story.slides[0]));
  };
  const slideMs = sl => sl.ms || 5200;
  const voice = { a: null, muted: false };
  function voiceStop() { if (voice.a) { try { voice.a.pause(); } catch (e) { } voice.a = null; } }
  function voicePlay(sl) { voiceStop(); if (!sl.au || voice.muted) return; try { const a = new Audio(sl.au); voice.a = a; a.play().catch(() => { }); } catch (e) { } }
  function arm(ms) { const st = U.story; if (!st) return; clearTimeout(st.timer); if (ms == null) { st.due = null; return; } st.due = Date.now() + ms; st.timer = setTimeout(storyNext, ms); }
  /* vasthouden = pauze (timer én voortgangsbalk) */
  L.storyPause = on => { const st = U.story; const el = $('#story'); if (!st || !el) return; if (on) { if (st.paused) return; st.paused = true; clearTimeout(st.timer); if (voice.a) voice.a.pause(); st.left = st.due ? Math.max(300, st.due - Date.now()) : null; el.classList.add('paused'); } else { if (!st.paused) return; st.paused = false; el.classList.remove('paused'); if (voice.a && !voice.a.ended) voice.a.play().catch(() => { }); if (st.left != null) arm(st.left); } };
  function storyRender() {
    const st = U.story; const sl = st.slides[st.i]; let el = $('#story'); if (!el) { el = document.createElement('div'); el.id = 'story'; $('#phone').appendChild(el); }
    el.style.setProperty('--b1', sl.bg[0]); el.style.setProperty('--b2', sl.bg[1]); el.style.setProperty('--dur', slideMs(sl) + 'ms'); el.classList.remove('paused'); el.dataset.dir = st.dir || 1;
    el.innerHTML = `<div class="sbars">${st.slides.map((s, i) => `<i class="${i < st.i ? 'd' : i === st.i ? 'n' : ''}"><u></u></i>`).join('')}</div><button class="sx" data-a="storyClose">${ic('x', 22)}</button>${st.slides.some(x => x.au) ? `<button class="smute" data-a="storyMute" aria-label="Geluid aan/uit">${voice.muted ? '🔇' : '🔊'}</button>` : ''}<div class="sslide" key="${st.i}"><div class="sbig">${sl.big}</div><h2>${sl.t}</h2><p>${sl.s}</p>${sl.last ? `<button class="btn light big" data-a="storyShare">${ic('share', 18)} Deel mijn Wrapped</button>` : ''}</div><div class="stap"><button data-a="storyPrev" aria-label="Vorige"></button><button data-a="storyNext" aria-label="Volgende"></button></div><div class="spause" aria-hidden="true">❚❚</div><small class="shint">Tik ‹ › · vasthouden = pauze · omlaag = sluiten</small>`;
    voicePlay(sl); L.tap();
  }
  A.storyMute = () => { voice.muted = !voice.muted; const b = $('.smute'); if (b) b.textContent = voice.muted ? '🔇' : '🔊'; if (voice.muted) voiceStop(); else { const st = U.story; if (st) voicePlay(st.slides[st.i]); } };
  function storyNext() { const st = U.story; if (!st) return; clearTimeout(st.timer); st.paused = false; if (st.i < st.slides.length - 1) { st.i++; st.dir = 1; storyRender(); arm(st.slides[st.i].last ? null : slideMs(st.slides[st.i])); } else arm(null); }
  A.storyNext = storyNext; A.storyPrev = () => { const st = U.story; if (!st) return; clearTimeout(st.timer); st.paused = false; st.dir = -1; st.i = Math.max(0, st.i - 1); storyRender(); arm(slideMs(st.slides[st.i])); };
  A.storyClose = () => { voiceStop(); clearTimeout(U.story.timer); const el = $('#story'); el && el.remove(); U.story = null; };
  A.storyShare = () => { const p = L.personality(); const t = `Ik ben ${p.n} ${p.e} volgens mijn Lumo Wrapped! Wat ben jij? 👀`; if (navigator.share) navigator.share({ text: t }).catch(() => { }); else { try { navigator.clipboard.writeText(t); } catch (e) { } L.toast('Tekst gekopieerd — plak hem in je story 📲'); } L.confetti(80); };
})();
