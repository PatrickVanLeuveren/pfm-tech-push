/* Lumo — schermen voor de nieuwe persona's: Kim (Eerst dit), Lotte & Joris (Huis & baby), Marloes (Zorg voor mama → Ria) */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const { eur, eur0, esc, logo, ic } = L; const { addD, diffD, pD, TODAY, addM } = L.dt;
  const A = L.A, V = L.V, U = L.U, IN = L.IN; const api = L.api; const M = L.M, CATS = L.CATS, PAR = L.PARENTS; const G = L.GoalCalc;
  const $ = (s, r) => (r || document).querySelector(s); const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const sum = a => a.reduce((x, y) => x + y, 0); const E = eur0; const r2 = n => Math.round(n * 100) / 100;
  L.personaQ = L.personaQ || {}; L.personaInsights = L.personaInsights || {};
  const savings = () => { const sa = S.data.accounts.find(a => a.type === 'savings'); return sa ? L.balanceOf(sa) : 0; };
  const nextIncome = () => { const pats = S.patterns.filter(p => p.dir > 0 && ['salaris', 'uitkering'].includes(p.cat) && p.status !== 'rejected').map(p => ({ p, d: p.next < TODAY ? TODAY : p.next })).sort((a, b) => a.d.localeCompare(b.d)); return pats[0] ? { name: M[pats[0].p.m].n, date: pats[0].d, amount: pats[0].p.amount, approx: pats[0].p.approx } : null; };

  /* ================================================================
     KIM — "Eerst dit": vroegsignalering, prioriteiten, regelingen, buffer, hulp
     ================================================================ */
  const PRIO = { huur: 1, energie: 1, zorg: 1, water: 1, gemeente: 1, internet: 2, belasting: 2, verzekering: 2, streaming: 3, muziek: 3, cloud: 3, online: 3, kosten: 3, sport: 3 };
  const PRIO_T = { 1: ['🏠', 'Eerst: dak, licht en zorg', 'Deze betaal je altijd als eerste — hier hangt je huis, je energie en je zorg van af.'], 2: ['📶', 'Daarna: regelingen en bereikbaar blijven', 'Houd je regelingen vol, dan blijven de afspraken staan.'], 3: ['⏸️', 'Kan wachten of opzeggen', 'Krap? Deze kun je pauzeren of later betalen zonder grote gevolgen.'] };
  function prioList() {
    const up = api.UpcomingPayments({ to: addD(TODAY, 31) }).filter(i => i.amount < 0 && !i.suggestion && i.state !== 'refused' && i.state !== 'missed' && !i.transfer && i.cat !== 'interne');
    const seen = new Set(); const rows = [];
    up.forEach(i => { if (seen.has(i.m)) return; seen.add(i.m); const pr = i.flag === 'unknown' ? 0 : PRIO[i.cat] || 2; rows.push(Object.assign({ pr }, i)); });
    return rows.sort((a, b) => a.pr - b.pr || a.date.localeCompare(b.date));
  }
  V.calm = {
    render() {
      const sts = L.safeToSpend(); const sf = L.shortfall(); const inc = nextIncome(); const sav = savings(); const rows = prioList(); const cfg = S.cfg;
      const pot = S.pots.find(g => g.id === 'kbuf'); const weekLeft = Math.max(0, sts.safe);
      const need = sf ? sf.need : 0; const fromBuf = Math.min(Math.floor(sav / 10) * 10, need);
      const alert = sf ? `<section class="card calmalert"><div class="cah"><span class="te">🌤️</span><div><small>${L.cap(L.rel(sf.date))}</small><h3>${esc(sf.item.name.replace('Woonstichting ', ''))} (${E(-sf.item.amount)}) gaat eraf</h3></div></div>
<p>Er staat dan naar verwachting <b>${E(sf.balance + -sf.item.amount)}</b> op je rekening — <b>${E(-sf.balance)}</b> te weinig.${inc ? ` Je ${inc.name.includes('Flex') ? 'loon' : 'inkomen'} (${inc.approx ? '±' : ''}${E(inc.amount)}) komt ${L.rel(inc.date)}.` : ''} Geen paniek: zo voorkom je een mislukte afschrijving.</p>
<ol class="steps2"><li><div><b>${fromBuf >= need ? 'Zet ' + E(need) + ' uit je buffer over' : fromBuf > 0 ? 'Zet ' + E(fromBuf) + ' uit je buffer over' : 'Je buffer is nu leeg — dat is oké'}</b><small>${fromBuf > 0 ? 'Je buffer is er precies voor dit soort momenten.' : 'Sla deze stap over.'}</small></div>${fromBuf > 0 ? `<button class="btn sm" data-a="topUp" data-amt="${fromBuf}">Overzetten</button>` : ''}</li>
<li><div><b>Vraag een paar dagen uitstel</b><small>Verhuurders en energiebedrijven geven dat vaak, als je het vóór de afschrijving vraagt.</small></div><button class="btn sm ghost" data-a="kimScript" data-id="${sf.item.id}">Bericht</button></li>
<li><div><b>Je ${inc && inc.name.includes('Flex') ? 'loon' : 'inkomen'} vangt de rest op</b><small>Wij houden het in de gaten en geven een seintje zodra het binnen is.</small></div></li></ol></section>`
        : `<section class="card calmok"><span class="te">🌿</span><div><h3>Je vaste lasten zijn gedekt</h3><p>Voor de komende twee weken komt alles rond. Mooi zo.</p></div></section>`;
      const groups = [1, 2, 3].map(k => ({ k, rows: rows.filter(r => r.pr === k) })).filter(x => x.rows.length); const unk = rows.filter(r => r.pr === 0);
      return `${L.topbar()}
<div class="titlebar"><div><h1>Eerst dit</h1><p class="mut sm">Rustig aan — we lopen het samen door.</p></div></div>
${alert}
<section class="card wk"><div><small>Tot ${inc ? L.dshort(inc.date) : L.dshort(sts.nextPay)} kun je nog uitgeven</small><b>${E(weekLeft)}</b><span>${weekLeft > 0 ? `≈ ${E(weekLeft / Math.max(1, sts.days))} per dag · vaste lasten al apart gezet` : 'Koop tot dan alleen wat echt nodig is — boodschappen kunnen altijd.'}</span></div><button class="ib" data-a="explainSafe" aria-label="Uitleg">${ic('info', 18)}</button></section>
${unk.length ? `<section class="card unkc">${unk.map(u => `<div class="row">${logo(u.m, 42)}<span class="rm"><b>Klopt dit? ${esc(u.name)}</b><small>${E(-u.amount)} op ${L.dshort(u.date)} · dit kennen wij niet. Flitskredieten zijn vaak duur.</small></span><button class="btn sm" data-a="refuseDD" data-id="${u.id}">Weiger</button></div>`).join('')}</section>` : ''}
${L.sec('Wat eerst?', '<small class="mut">komende 30 dagen</small>')}
${groups.map(g => `<section class="card prio p${g.k}"><div class="prh"><span>${PRIO_T[g.k][0]}</span><div><b>${PRIO_T[g.k][1]}</b><small>${PRIO_T[g.k][2]}</small></div></div>${g.rows.map(r => `<div class="prr">${logo(r.m, 34)}<span class="rm"><b>${esc(r.name.replace('Woonstichting ', ''))}</b><small>${L.dgroup(r.date)}${r.kind === 'directdebit' ? ' · incasso' : ''}</small></span><span class="ra">${E(-r.amount)}</span></div>`).join('')}</section>`).join('')}
${L.sec('Regelingen & achterstanden')}
<div class="card list arr">${(cfg.arrears || []).map(a => { const paid = a.total - a.left; return `<div class="row"><span class="logo emo" style="--sz:42px;background:${a.ok ? 'color-mix(in srgb, var(--ok) 16%, transparent)' : 'color-mix(in srgb, var(--warn) 18%, transparent)'}">${a.ok ? '🤝' : '📬'}</span><span class="rm"><b>${esc(a.n)}</b><small>${esc(a.note)}</small><span class="sbar"><i style="width:${paid / a.total * 100}%;background:${a.ok ? 'var(--ok)' : 'var(--warn)'}"></i></span></span><span class="ra">${E(a.left)}<small class="dl">${a.ok ? E(a.per) + '/mnd' : '<button class="btn sm" data-a="kimRegeling" data-id="' + a.id + '">Regeling</button>'}</small></span></div>`; }).join('')}</div>
${pot ? `${L.sec('Je buffer', '<small class="mut">kleine stappen</small>')}${L.potCard(pot)}<section class="card smallsteps"><div><b>€ 5 per week is € 260 per jaar</b><small>Zet af en toe een klein bedrag opzij — de inleg van je buffer zakt dan vanzelf mee.</small></div><button class="btn sm" data-a="kimFive">+ € 5</button></section>` : ''}
<section class="card toesl"><span class="te">🏛️</span><div><b>Toeslagen: ${E(sum(S.patterns.filter(p => p.dir > 0 && p.cat === 'uitkering').map(p => p.amount)))} per maand</b><small>Je inkomen wisselt. Geef een schatting van je jaarinkomen door (± ${E(Math.round(sum(api.SearchTransactions({ merchant: 'flex', dir: 'in', from: addD(TODAY, -91) }).items.map(t => t.a)) * 4 / 100) * 100)} op basis van je loon), dan hoef je later niets terug te betalen.</small><button class="lnk" data-a="toast" data-msg="Demo: doorverwijzing naar Mijn toeslagen">Zo doe je dat ${ic('chev', 14)}</button></div></section>
<section class="card helpc"><div class="hh"><span>🤝</span><div><h3>Even te veel? Je staat er niet alleen voor.</h3><p>Praat anoniem met iemand die verstand van geld heeft. Gratis, zonder oordeel — en Lumo deelt niets zonder jouw toestemming.</p></div></div><button class="btn block" data-a="kimHelp">Bekijk waar je hulp kunt krijgen</button></section>`;
    }
  };
  A.kimScript = d => { const i = (L._upcoming({}) || []).find(x => x.id === d.id) || {}; const inc = nextIncome(); const txt = `Beste ${M[i.m] ? M[i.m].n : 'verhuurder'},\n\nMijn ${M[i.m] && M[i.m].cat === 'huur' ? 'huur' : 'termijnbedrag'} van ${eur(-(i.amount || 0))} wordt ${i.date ? L.dlong(i.date) : 'binnenkort'} afgeschreven. Door een krappe week staat er dan net te weinig op mijn rekening. Mijn loon komt ${inc ? L.dlong(inc.date) : 'deze week'} binnen.\n\nMag ik het bedrag ${inc ? 'op ' + L.dshort(addD(inc.date, 1)) : 'een paar dagen later'} zelf overmaken, of de afschrijving een paar dagen uitstellen?\n\nAlvast bedankt,\nKim de Graaf`;
    L.openSheet(() => `<div class="sh2"><h2>Uitstel vragen</h2><p class="mut">Een kort, vriendelijk bericht werkt het best. Pas het gerust aan.</p></div><textarea class="txt msg" rows="11">${esc(txt)}</textarea><div class="btnrow"><button class="btn" data-a="kimCopy">Kopieer bericht</button><button class="btn ghost" data-a="closeSheet">Later</button></div><p class="mut sm c">Tip: doe dit vóór de afschrijvingsdag. Dan voorkom je extra kosten.</p>`); };
  A.kimCopy = () => { const t = $('.sheet textarea'); try { navigator.clipboard.writeText(t.value); } catch (e) { } L.toast('📋 Gekopieerd — plak het in de mail of app van de verhuurder'); };
  A.kimFive = () => { const g = S.pots.find(x => x.id === 'kbuf'); if (!g) return; const r = api.LifeGoal({ action: 'deposit', id: g.id, amount: 5, note: 'Kleine stap' }); if (!r) return; L.tap(); L.confetti(30); L.render(true); setTimeout(() => L.potNotify(g, r, { kind: 'deposit', amt: 5 }), 300); };
  A.kimRegeling = d => { const a = (S.cfg.arrears || []).find(x => x.id === d.id); const cf = L.cashflow(); const per = Math.max(15, Math.min(40, Math.round(Math.max(0, cf.headroom) * 0.35 / 5) * 5)); const n = Math.ceil(a.left / per);
    L.openSheet(() => `<div class="sh2"><h2>Regeling voorstellen</h2><p class="mut">${esc(a.n)} · nog ${E(a.left)} open</p></div><div class="card pad"><div class="kv"><span>Voorstel per maand</span><b>${E(per)}</b></div><div class="kv"><span>Aantal termijnen</span><b>${n}</b></div><div class="kv"><span>Past in je budget?</span><b class="pos">Ja, met ruimte voor onverwachte kosten</b></div></div><p class="mut sm">Bedrijven gaan vaak akkoord als je zelf een realistisch voorstel doet — en zo voorkom je incassokosten.</p><button class="btn block big" data-a="kimRegelingGo" data-id="${a.id}" data-amt="${per}">Verstuur voorstel (demo)</button>`); };
  A.kimRegelingGo = d => { const a = (S.cfg.arrears || []).find(x => x.id === d.id); a.ok = true; a.per = +d.amt; a.note = 'Voorstel verstuurd · ' + E(+d.amt) + ' per maand'; L.closeSheet(); L.confetti(40); L.toast('🤝 Voorstel verstuurd — je hoort het binnen een paar dagen'); L.render(true); };
  A.kimHelp = () => { U.kh = U.kh || {}; L.openSheet(khHTML, { full: true }); };
  function khHTML() {
    const u = U.kh; const qs = [['a', 'Heb je achterstanden bij meer dan één bedrijf?'], ['b', 'Lig je er wakker van?'], ['c', 'Lukt het om de vaste lasten op tijd te betalen?']];
    const ans = Object.keys(u).length; const heavy = (u.a === 'ja') + (u.b === 'ja') + (u.c === 'nee') >= 2;
    return `<div class="sh2"><h2>Hulp bij geld</h2><p class="mut">Heel veel mensen hebben het weleens krap. Hulp vragen is slim, niet zwak. Drie korte vragen — anoniem, er wordt niets opgeslagen.</p></div>
${qs.map(([k, q]) => `<div class="khq"><b>${q}</b><div class="seg2"><button class="${u[k] === 'ja' ? 'on' : ''}" data-a="khAns" data-id="${k}" data-v="ja">Ja</button><button class="${u[k] === 'nee' ? 'on' : ''}" data-a="khAns" data-id="${k}" data-v="nee">Nee</button></div></div>`).join('')}
${ans === 3 ? `<div class="verdict ${heavy ? 'near' : 'yes'} sm"><span class="vi">${heavy ? '🤝' : '🌱'}</span><div><b>${heavy ? 'Een gesprek kan je echt verder helpen' : 'Je bent goed bezig'}</b><p>${heavy ? 'Gratis schuldhulp van je gemeente kijkt met je mee, regelt contact met schuldeisers en kan incasso’s stoppen.' : 'Met een kleine buffer en een regeling sta je sterker. Hulp blijft altijd beschikbaar.'}</p></div></div>` : ''}
<div class="opts"><button class="opt" data-a="toast" data-msg="Demo: doorverwijzing naar Schuldhulpverlening Gemeente Zwolle"><span>🏛️</span><div><b>Schuldhulp gemeente Zwolle</b><small>Gratis · binnen 3 werkdagen een eerste gesprek</small></div>${ic('chev', 18)}</button>
<button class="opt" data-a="toast" data-msg="Demo: anonieme geldcheck (Geldfit-achtig)"><span>🧭</span><div><b>Anonieme geldcheck</b><small>5 minuten · je krijgt advies op maat</small></div>${ic('chev', 18)}</button>
<button class="opt" data-a="toast" data-msg="Demo: chat met een vrijwillige geldcoach"><span>💬</span><div><b>Chat met een geldcoach</b><small>Vrijwilligers van bijvoorbeeld Humanitas of SchuldHulpMaatje</small></div>${ic('chev', 18)}</button></div>
<p class="mut sm c">Demo: er wordt niemand gebeld of gemaild. In het echt deelt Lumo alleen gegevens als jij daar uitdrukkelijk toestemming voor geeft.</p>`;
  }
  A.khAns = d => { U.kh[d.id] = d.v; L.refreshSheet(); };
  L.personaQ.kim = () => {
    const sts = L.safeToSpend(); const sf = L.shortfall(); const inc = nextIncome(); const rows = prioList(); const pot = S.pots.find(g => g.id === 'kbuf'); const pl = pot && L.potPlan(pot);
    return [
      { q: 'Kan ik mijn huur betalen?', a: sf ? `Bijna. ${sf.item.name} (${E(-sf.item.amount)}) gaat ${L.rel(sf.date)} af; er komt dan ${E(-sf.balance)} tekort. Zet ${E(Math.min(sf.need, savings()))} uit je buffer over of vraag een paar dagen uitstel — je loon komt ${inc ? L.rel(inc.date) : 'deze week'}.` : 'Ja. Je huur en andere vaste lasten zijn gedekt.', svc: ['UpcomingBalances', 'UpcomingPayments'], cta: { label: 'Wat kan ik doen?', a: 'go', r: 'calm' } },
      { q: 'Wat moet ik eerst betalen?', a: 'Eerst: ' + rows.filter(r => r.pr === 1).map(r => r.name.replace('Woonstichting ', '') + ' ' + E(-r.amount)).join(', ') + '. Daarna je regelingen. ' + (rows.some(r => r.pr === 3) ? 'Kan wachten: ' + rows.filter(r => r.pr === 3).map(r => r.name).join(', ') + '.' : ''), svc: ['UpcomingPayments', 'Predictions'], cta: { label: 'Bekijk volgorde', a: 'go', r: 'calm' } },
      { q: 'Hoeveel kan ik tot mijn loon uitgeven?', a: sts.safe > 0 ? `${E(sts.safe)} tot ${L.dshort(sts.nextPay)}, ongeveer ${E(sts.safe / sts.days)} per dag. Je vaste lasten zijn al apart gezet.` : `Tot ${L.dshort(sts.nextPay)} is er eigenlijk geen ruimte. Koop alleen wat nodig is; je loon komt ${L.rel(sts.nextPay)}.`, svc: ['UpcomingBalances', 'UpcomingPayments'] },
      { q: 'Wanneer komt mijn loon en toeslag?', a: S.patterns.filter(p => p.dir > 0 && ['salaris', 'uitkering'].includes(p.cat)).sort((a, b) => a.next.localeCompare(b.next)).map(p => `${M[p.m].n.replace(' Uitzendbureau', '').replace(' (Belastingdienst)', '')} ${p.approx ? '±' : ''}${E(p.amount)} op ${L.dshort(p.next < TODAY ? TODAY : p.next)}`).join(' · ') + '.', svc: ['Predictions', 'UpcomingPayments'] },
      { q: 'Hoe bouw ik een buffer op?', a: pot ? `Je buffer staat op ${E(pot.current)} van ${E(pot.target)}. ${pl && pl.status === 'ok' ? `Lumo zet automatisch ${E(pl.next.amount)} opzij op ${L.dshort(pl.next.date)} — vlak na je toeslag.` : ''} Elke € 5 extra helpt, en de inleg zakt dan vanzelf mee.` : 'Begin met € 5 per week.', svc: ['LifeGoal'], cta: { label: '+ € 5', a: 'kimFive' } },
      { q: 'Waar kan ik hulp krijgen?', a: 'Gratis en zonder oordeel: schuldhulp van de gemeente, een anonieme geldcheck of een vrijwillige geldcoach. Hulp vragen is slim.', svc: ['Insights'], cta: { label: 'Bekijk hulp', a: 'kimHelp' } }
    ];
  };
  L.personaInsights.kim = (add, h) => {
    const a3 = (S.cfg.arrears || []).find(a => !a.ok); if (a3) add({ id: 'arr-' + a3.id, kind: 'warn', icon: '📬', title: a3.n + ': nog geen regeling', body: `Er staat ${h.E(a3.left)} open. Doe zelf een voorstel van een klein bedrag per maand — dat voorkomt incassokosten.`, cta: { label: 'Regeling voorstellen', a: 'kimRegeling', id: a3.id }, svc: ['SearchTransactions'] });
    add({ id: 'kimhelp', kind: 'info', icon: '🤝', title: 'Hulp is dichtbij — en gratis', body: 'Even te veel aan je hoofd? Praat anoniem met iemand die verstand van geld heeft.', cta: { label: 'Bekijk hulp', a: 'kimHelp' }, svc: ['Insights'] });
  };

  /* ================================================================
     LOTTE & JORIS — "Huis & baby"
     ================================================================ */
  const annuity = (loan, rate, years) => { const r = rate / 1200, n = years * 12; return loan * r / (1 - Math.pow(1 + r, -n)); };
  const loanFor = (pay, rate, years) => { const r = rate / 1200, n = years * 12; return pay * (1 - Math.pow(1 + r, -n)) / r; };
  L.house = function (price) {
    const h = S.cfg.house; const gross = sum(h.gross); const maxPay = gross * 0.27 / 12; const maxLoan = Math.floor(loanFor(maxPay, h.rate, h.years) / 1000) * 1000;
    price = price || U.hp || 425000; const loan = Math.min(price, maxLoan + 0); const bruto = annuity(price, h.rate, h.years); const interest = price * h.rate / 1200; const hra = interest * 0.3748; const netto = bruto - hra;
    const kk = { notaris: 1650, taxatie: 795, advies: 3200, keuring: 450, nhg: price <= 470000 ? Math.round(price * 0.004) : 0, ob: 0, verhuizen: 2500 }; const kkTot = sum(Object.values(kk));
    return { gross, maxPay, maxLoan, price, loan, bruto, netto, hra, interest, kk, kkTot, rent: h.rent, ok: price <= maxLoan };
  };
  const dueDate = () => addD(TODAY, S.cfg.house.due);
  function care(days) { const h = S.cfg.house; const hours = days * 10.5 * 52 / 12; const cost = hours * h.careRate; const pct = 0.68; return { hours: Math.round(hours), cost, toeslag: cost * pct, net: cost * (1 - pct), pct }; }
  function leave() {
    const h = S.cfg.house; const [nl, nj] = h.net; const due = dueDate(); const months = [];
    for (let k = 0; k < 12; k++) { const m0 = addM(TODAY, k, 1); const mm = pD(m0).getMonth(); const md = diffD(m0, due); let l = nl, j = nj, note = '';
      if (md >= -40 && md <= 70) note = 'zwangerschaps- en bevallingsverlof (100%)';
      if (md > 25 && md <= 60) { j = nj - nj * 0.3 * (35 / 30) / 1.2; note = (note ? note + ' · ' : '') + 'Joris aanvullend geboorteverlof (70%)'; }
      if (md > 110 && md <= 290) { l = nl - nl * 0.2 * 0.3; note = 'Lotte ouderschapsverlof 1 dag/week (70%)'; }
      months.push({ m: m0, mm, total: Math.round(l + j), drop: Math.round(nl + nj - l - j), note }); }
    return months;
  }
  V.house = {
    render() {
      const h = L.house(); const H = S.cfg.house; const kp = S.pots.find(g => g.id === 'kkoper'); const bp = S.pots.find(g => g.id === 'baby'); const cdays = U.cdays || H.careDays; const c = care(cdays); const lv = leave(); const mx = Math.max(...lv.map(x => x.total));
      const due = dueDate(); const weeks = Math.round(diffD(due, TODAY) / 7);
      const joint = jointCosts(); const sh = S.data.accounts.find(a => a.id === 'pay').shared; const pro = G.split(joint, sh); const half = joint / 2;
      return `${L.topbar()}<div class="titlebar"><h1>Huis & baby</h1></div>
<section class="card hhero"><div class="hl"><span>Hoeveel huis kunnen jullie kopen?</span><span class="pill">indicatie</span></div><div class="hamt sm"><span data-count="${h.maxLoan}" data-fmt="eur" data-dec="0">${E(h.maxLoan)}</span></div><div class="hsub">maximale hypotheek op basis van ${E(h.gross)} bruto samen · ${String(H.rate).replace('.', ',')}% rente · 30 jaar</div><div class="babyl"><span>👶 Uitgerekend ${L.dshort(due)} ${pD(due).getFullYear()}</span><span>over ${weeks} weken</span></div></section>
${L.sec('Maandlasten-simulator')}
<section class="card hsim"><label>Koopsom <b id="hs-p">${E(h.price)}</b></label><input type="range" min="250000" max="650000" step="5000" value="${h.price}" data-in="hsPrice"><div id="hs-res">${simRes(h)}</div></section>
${L.sec('Kosten koper & verhuizen')}
${kp ? L.potCard(kp) : ''}<div class="card list kk" id="hs-kk">${kkRows(h, kp)}</div>
${L.sec('Kinderopvang & toeslagen', `<small class="mut">vanaf ${L.dshort(addM(due, 4, 1))}</small>`)}
<section class="card cc"><label>Dagen opvang per week <b id="cc-d">${cdays}</b></label><input type="range" min="1" max="5" step="1" value="${cdays}" data-in="ccDays"><div id="cc-res">${ccRes(c)}</div></section>
${L.sec('Inkomen tijdens het verlof', '<small class="mut">netto per maand samen</small>')}
<section class="card lv"><div class="lvbars">${lv.map(x => `<span class="${x.drop > 20 ? 'dip' : ''}${x.note.includes('zwanger') ? ' mat' : ''}" title="${esc(x.note)}"><em>${x.drop > 20 ? '−' + E(x.drop) : ''}</em><i style="height:${x.total / mx * 100}%"></i><s>${L.MON[x.mm]}</s></span>`).join('')}</div>
<div class="lvl">${[...new Set(lv.flatMap(x => x.note ? x.note.split(' · ') : []))].map(n => `<small>• ${esc(n)}</small>`).join('')}</div><p class="mut sm">Zwangerschapsverlof (16 weken) wordt via UWV doorbetaald. Aanvullend geboorteverlof en betaald ouderschapsverlof: 70% van het loon (tot een maximum). Indicatie — check de cao en het UWV.</p>${(() => { const tot = sum(lv.map(x => x.drop)); const bf = S.pots.find(g => g.id === 'lbuf'); return `<div class="aff ${bf && bf.current >= tot ? 'green' : 'orange'} sm"><span class="ad">${bf && bf.current >= tot ? '✓' : '!'}</span><div><b>${E(tot)} minder inkomen in totaal</b><small>${bf ? `Jullie buffer verlof staat op ${E(bf.current)}${bf.current >= tot ? ' — dat vangt het helemaal op.' : ' — nog ' + E(tot - bf.current) + ' te gaan.'}` : ''}</small></div></div>`; })()}</section>
${L.sec('Eerlijk verdelen', '<small class="mut">gezamenlijke rekening</small>')}
<section class="card fair"><p class="mut sm">Gezamenlijke kosten: <b>${E(joint)}</b> per maand (gemiddelde laatste 3 maanden).</p><div class="fairt"><div></div><div><small>50/50</small></div><div><small>Naar rato</small></div><div><small>Nu</small></div>${sh.map((p, i) => `<div><span class="sav" style="background:${p.c}">${p.n[0]}</span>${esc(p.n)}</div><div>${E(half)}</div><div><b>${E(pro[i].amount)}</b><small>${Math.round(pro[i].share * 100)}%</small></div><div>${E([1750, 1500][i])}<small>${Math.round([1750, 1500][i] / 3250 * 100)}%</small></div>`).join('')}</div><div class="aff green sm"><span class="ad">✓</span><div><b>Jullie verdelen nu al bijna naar rato</b><small>Tijdens het verlof daalt Lottes inkomen — verlaag dan tijdelijk haar bijdrage. Lumo rekent het voor je uit.</small></div></div></section>
${bp ? L.potCard(bp) : ''}`;
    }
  };
  function jointCosts() { const [f] = L.fmBounds(TODAY, -3); const [, t] = L.fmBounds(TODAY, -1); const out = api.SearchTransactions({ accounts: ['pay'], from: f, to: t, dir: 'out', limit: 2000 }).items.filter(L.isSpend); return Math.round(-sum(out.map(x => x.a)) / 3 / 10) * 10; }
  function simRes(h) { const d = h.netto - h.rent; return `<div class="hsg"><div><small>Bruto per maand</small><b>${E(h.bruto)}</b></div><div><small>Netto (na renteaftrek)</small><b>${E(h.netto)}</b></div><div><small>Nu huur</small><b>${E(h.rent)}</b></div></div><div class="aff ${h.ok ? (d <= 150 ? 'green' : 'orange') : 'red'} sm"><span class="ad">${h.ok ? (d <= 150 ? '✓' : '!') : '✕'}</span><div><b>${h.ok ? (d <= 0 ? E(-d) + ' per maand minder dan jullie huur' : E(d) + ' per maand meer dan jullie huur') : 'Boven jullie maximale hypotheek'}</b><small>${h.ok ? `Annuïteit 30 jaar, ${String(S.cfg.house.rate).replace('.', ',')}% rente; renteaftrek ±37% in het eerste jaar.` : `Maximaal ± ${E(h.maxLoan)}. Het verschil moet uit eigen geld komen.`}</small></div></div>`; }
  function kkRows(h, kp) { const rows = [['🧾', 'Notaris (akte + hypotheek)', h.kk.notaris], ['🏷️', 'Taxatie', h.kk.taxatie], ['🧑‍💼', 'Hypotheekadvies', h.kk.advies], ['🔎', 'Bouwkundige keuring', h.kk.keuring], ['🛡️', 'NHG-premie (0,4%)', h.kk.nhg], ['📦', 'Verhuizen & klussen', h.kk.verhuizen], ['🏛️', 'Overdrachtsbelasting · startersvrijstelling', 0]]; return rows.map(r => `<div class="row"><span class="te">${r[0]}</span><span class="rm"><b>${r[1]}</b></span><span class="ra">${r[2] ? E(r[2]) : '€ 0'}</span></div>`).join('') + `<div class="row tot"><span class="rm"><b>Totaal kosten koper</b><small>${kp ? `in het potje: ${E(kp.current)} — ${kp.current >= h.kkTot ? 'gedekt ✓' : 'nog ' + E(h.kkTot - kp.current)}` : ''}</small></span><span class="ra">${E(h.kkTot)}</span></div>`; }
  function ccRes(c) { return `<div class="hsg"><div><small>Opvang per maand</small><b>${E(c.cost)}</b><em>${c.hours} uur</em></div><div><small>Toeslag (indicatie)</small><b class="pos">−${E(c.toeslag)}</b><em>${Math.round(c.pct * 100)}%</em></div><div><small>Netto</small><b>${E(c.net)}</b><em>per maand</em></div></div><p class="mut sm">+ kinderbijslag ± € 282 per kwartaal · kindgebonden budget bij jullie inkomen waarschijnlijk € 0. Vraag opvang 3–6 maanden vooraf aan; wachtlijsten zijn lang.</p>`; }
  IN.hsPrice = v => { U.hp = +v; $('#hs-p').textContent = E(+v); const h = L.house(+v); $('#hs-res').innerHTML = simRes(h); $('#hs-kk').innerHTML = kkRows(h, S.pots.find(g => g.id === 'kkoper')); };
  IN.ccDays = v => { U.cdays = +v; $('#cc-d').textContent = v; $('#cc-res').innerHTML = ccRes(care(+v)); };
  L.personaQ.lotte = () => {
    const h = L.house(); const kp = S.pots.find(g => g.id === 'kkoper'); const pl = kp && L.potPlan(kp); const c = care(S.cfg.house.careDays); const lv = leave(); const joint = jointCosts(); const pro = G.split(joint, S.data.accounts.find(a => a.id === 'pay').shared);
    return [
      { q: 'Hoeveel huis kunnen we kopen?', a: `Indicatie: maximaal ± ${E(h.maxLoan)} hypotheek bij ${E(h.gross)} bruto samen (${String(S.cfg.house.rate).replace('.', ',')}%, 30 jaar). Kosten koper (± ${E(h.kkTot)}) betaal je uit eigen geld.`, svc: ['TransactionSeries', 'LifeGoal'], cta: { label: 'Simulator', a: 'go', r: 'house' } },
      { q: `Wat worden onze maandlasten bij ${E(h.price)}?`, a: `${E(h.bruto)} bruto, ± ${E(h.netto)} netto na renteaftrek. Dat is ${h.netto > h.rent ? E(h.netto - h.rent) + ' meer' : E(h.rent - h.netto) + ' minder'} dan jullie huur van ${E(h.rent)}.`, svc: ['UpcomingPayments'], cta: { label: 'Speel ermee', a: 'go', r: 'house' } },
      { q: 'Hoeveel moeten we nog sparen voor kosten koper?', a: kp ? `${E(kp.current)} van ${E(kp.target)} gespaard. ${pl.status === 'ok' ? `Lumo zet ${E(pl.next.amount)} per maand opzij (op de ${kp.day}e, vanaf Lumo Samen); klaar ${L.dshort(pl.doneDate)} ${pD(pl.doneDate).getFullYear()}.` : ''}` : '—', svc: ['LifeGoal'], cta: { label: 'Bekijk potje', a: 'openPot', id: 'kkoper' } },
      { q: 'Wat kost de kinderopvang straks?', a: `${S.cfg.house.careDays} dagen per week: ± ${E(c.cost)} per maand, na toeslag ± ${E(c.net)} (indicatie). Plus kinderbijslag ± € 282 per kwartaal.`, svc: ['UpcomingPayments'], cta: { label: 'Reken mee', a: 'go', r: 'house' } },
      { q: 'Hoeveel minder komt er binnen tijdens het verlof?', a: `In totaal ± ${E(sum(lv.map(x => x.drop)))} minder over de komende maanden, vooral door aanvullend geboorteverlof en ouderschapsverlof (70%). Jullie buffer verlof vangt dit op.`, svc: ['TransactionSeries', 'LifeGoal'] },
      { q: 'Hoe verdelen we de gezamenlijke rekening eerlijk?', a: `Gezamenlijke kosten ± ${E(joint)} per maand. Naar rato: Lotte ${E(pro[0].amount)}, Joris ${E(pro[1].amount)}. Nu: € 1.750 en € 1.500 — bijna precies naar rato.`, svc: ['AmountsByCategory', 'SearchTransactions'], cta: { label: 'Bekijk', a: 'go', r: 'house' } }
    ];
  };
  L.personaInsights.lotte = (add, h) => {
    const due = dueDate(); add({ id: 'opvang', kind: 'opportunity', icon: '🧸', title: 'Kinderopvang nu al aanvragen', body: `De baby wordt rond ${L.dshort(due)} verwacht. Wachtlijsten zijn vaak 6 maanden — schrijf je deze maand in.`, cta: { label: 'Reken de kosten', a: 'go', r: 'house' }, svc: ['Insights'] });
    const hh = L.house(); add({ id: 'hcap', kind: 'info', icon: '🏡', title: 'Jullie kunnen ± ' + h.E(hh.maxLoan) + ' lenen', body: 'Indicatie op basis van jullie inkomen. Bij een koopsom van ' + h.E(hh.price) + ' is de netto maandlast ± ' + h.E(hh.netto) + '.', cta: { label: 'Simulator', a: 'go', r: 'house' }, svc: ['LifeGoal'] });
  };

  /* ================================================================
     MARLOES — "Zorg voor mama": alleen waarschuwingen & samenvattingen over Ria, met haar toestemming
     ================================================================ */
  const band = v => v < 0 ? ['bad', 'Tekort dreigt'] : v < 250 ? ['warn', 'Krap'] : v < 1000 ? ['ok', 'Voldoende'] : ['ok', 'Ruim voldoende'];
  L.careSummary = function () {
    return L.withPersona('ria', () => {
      const sts = L.safeToSpend(); const ub = api.UpcomingBalances({ days: 30 }); const [f] = L.fmBounds(TODAY, 0);
      const inc = ['svb', 'ab'].map(m => { const got = api.SearchTransactions({ merchant: m, dir: 'in', from: addD(TODAY, -35), limit: 1 }).items[0]; const p = S.patterns.find(x => x.m === m && x.dir > 0); return { m, n: m === 'svb' ? 'AOW (SVB)' : 'Pensioen (ABP)', got: got ? got.d : null, next: p ? p.next : null, late: p && p.next < TODAY && diffD(TODAY, p.next) > p.late }; });
      const unknown = S.dds.filter(d => d.flag === 'unknown').map(d => ({ id: d.id, n: M[d.m].n, a: -d.a, date: d.date, status: d.status }));
      const cats = api.AmountsByCategory({ from: addD(TODAY, -30), to: TODAY }).rows.slice(0, 5).map(r => ({ n: r.name, i: r.icon, a: Math.round(r.amount / 10) * 10, c: r.color }));
      const sav = S.data.accounts.find(a => a.type === 'savings'); const pay = S.data.accounts.find(a => a.type === 'payment');
      return { name: S.cfg.full, first: S.cfg.name, city: S.cfg.city, age: S.cfg.age, safe: sts.safe, nextPay: sts.nextPay, low: ub.min.balance, lowDate: ub.min.date, inc, unknown, cats, catTot: Math.round(sum(cats.map(c => c.a)) / 10) * 10, payBal: L.balanceOf(pay), savBal: sav ? L.balanceOf(sav) : 0, audit: (L.shared.riaAudit || []).slice(0, 6) };
    });
  };
  V.care = {
    render() {
      const c = L.careSummary(); const cfg = S.cfg; const sinceD = addD(TODAY, -cfg.care.since); const b = band(c.low);
      const alerts = []; c.unknown.filter(u => u.status === 'announced').forEach(u => alerts.push({ k: 'fraud', icon: '🚨', t: `Onbekende incasso: ${u.n}`, d: `${E(u.a)} op ${L.dlong(u.date)}. ${c.first} heeft hier niet eerder aan betaald.`, acts: [`<button class="btn sm" data-a="careAsk" data-k="refuse" data-id="${u.id}">Help weigeren</button>`, `<button class="btn sm ghost" data-a="careCall">Bel ${c.first}</button>`] }));
      if (c.low < 250) alerts.push({ k: 'warn', icon: '⚠️', t: 'Saldo wordt krap', d: `Rond ${L.dshort(c.lowDate)} wordt het saldo van ${c.first} laag.`, acts: [`<button class="btn sm" data-a="careAsk" data-k="move" data-amt="300">Help geld schuiven</button>`] });
      c.inc.filter(i => i.late).forEach(i => alerts.push({ k: 'warn', icon: '⏳', t: `${i.n} nog niet binnen`, d: `Verwacht op ${L.dshort(i.next)}.`, acts: [`<button class="btn sm ghost" data-a="careCall">Bel ${c.first}</button>`] }));
      const refused = c.unknown.filter(u => u.status === 'refused');
      return `${L.topbar()}
<section class="card carehero"><div class="chd">${'<span class="avatar" style="--sz:54px;background:linear-gradient(135deg,#0A4FD6,#0A7A43);color:#fff">R</span>'}<div><small>Zorg voor</small><h2>${esc(c.name)}</h2><span class="mut sm">${c.age} jaar · ${esc(c.city)} · moeder</span></div></div>
<button class="consent2" data-a="careScope"><span>🔒</span><span><b>Toestemming van ${c.first} sinds ${L.dshort(sinceD)}</b><small>Je ziet alleen waarschuwingen en samenvattingen — geen losse transacties</small></span>${ic('chev', 16)}</button></section>
<section class="card carest ${alerts.length ? 'att' : 'ok'}"><span class="te">${alerts.length ? '🔔' : '💜'}</span><div><h3>${alerts.length ? alerts.length + (alerts.length === 1 ? ' punt vraagt' : ' punten vragen') + ' aandacht' : 'Alles in orde bij ' + c.first}</h3><p>${alerts.length ? 'Help alleen als het nodig is — ' + c.first + ' houdt zelf de regie.' : 'Vaste lasten zijn gedekt en het inkomen is binnen.'}</p></div></section>
${alerts.map(a => `<article class="nudge k-${a.k} carea"><div class="ni">${a.icon}</div><div class="nb"><b>${esc(a.t)}</b><p>${esc(a.d)}</p><div class="nacts">${a.acts.join('')}</div></div></article>`).join('')}
${refused.map(u => `<div class="aff green sm"><span class="ad">✓</span><div><b>${esc(u.n)} geweigerd</b><small>Met toestemming van ${c.first}. De incassant krijgt bericht.</small></div></div>`).join('')}
${L.sec('Inkomen')}<div class="card list">${c.inc.map(i => `<div class="row">${logo(i.m, 42)}<span class="rm"><b>${i.n}</b><small>${i.got ? 'Binnen op ' + L.dshort(i.got) : 'Nog niet gezien'} · volgende ${i.next ? L.dshort(i.next) : '—'}</small></span><span class="ra ${i.got ? 'pos' : ''}">${i.got ? ic('check', 20) : '⏳'}</span></div>`).join('')}</div>
${L.sec('Saldo', '<small class="mut">in banden, niet exact</small>')}
<section class="card bandc"><div class="bandr"><div><small>Komende 30 dagen</small><b class="b-${b[0]}">${b[1]}</b><span>vaste lasten gedekt tot ${L.dshort(c.nextPay)}</span></div><div class="bandm">${['Tekort', 'Krap', 'Voldoende', 'Ruim'].map((x, i) => `<i class="${['Tekort dreigt', 'Krap', 'Voldoende', 'Ruim voldoende'].indexOf(b[1]) === i ? 'on' : ''}">${x}</i>`).join('')}</div></div><p class="mut sm">Exacte bedragen deelt ${c.first} niet — dat is haar keuze. Vraag het haar gewoon als je het wilt weten.</p></section>
${L.sec('Afgelopen 30 dagen bij ' + c.first, '<small class="mut">samenvatting</small>')}
<section class="card csum">${c.cats.map(x => `<div class="csr"><span>${x.i}</span><b>${esc(x.n)}</b><i style="--w:${x.a / Math.max(1, c.cats[0].a) * 100}%;--c:${x.c}"></i><em>≈ ${E(x.a)}</em></div>`).join('')}<p class="mut sm">Afgerond op tientallen · ≈ ${E(c.catTot)} in totaal · geen winkels of losse betalingen.</p></section>
${L.sec('Wat er gebeurde', '<small class="mut">ook zichtbaar voor ' + c.first + '</small>')}
<div class="card hist">${(c.audit.length ? c.audit : [{ d: sinceD, icon: '🔒', t: c.first + ' gaf Marloes toestemming om mee te kijken', s: 'Alleen waarschuwingen en samenvattingen' }]).map(a => `<div class="hrow"><span class="hi2">${a.icon}</span><span class="hm"><b>${esc(a.t)}</b><small>${L.dgroup(a.d)} · ${esc(a.s)}</small></span></div>`).join('')}</div>
${(() => { const mz = -sum(api.SearchTransactions({ tag: '#mantelzorg', from: L.fmBounds(TODAY, 0)[0], to: TODAY, dir: 'out', limit: 500 }).items.map(t => t.a)); return `<section class="card toesl"><span class="te">💜</span><div><b>Jouw mantelzorgkosten deze maand: ${E(mz)}</b><small>Boodschappen, apotheek en benzine voor ${c.first} (tag #mantelzorg). Vraag ook het mantelzorgcompliment van je gemeente aan.</small><button class="lnk" data-a="openTag" data-id="#mantelzorg">Bekijk ${ic('chev', 14)}</button></div></section>`; })()}`;
    }
  };
  A.careScope = () => L.openSheet(() => `<div class="sh2"><h2>Wat mag Marloes zien?</h2><p class="mut">Ria heeft dit zelf ingesteld en kan het altijd intrekken.</p></div><div class="card list">${S.cfg.care.scope.map(s => `<div class="row"><span class="te">✓</span><span class="rm" style="white-space:normal"><b style="white-space:normal">${esc(s)}</b></span></div>`).join('')}</div><div class="card pad"><h4>🔒 Wat Marloes níét ziet</h4><p class="mut sm">Losse transacties, winkels, exacte saldi en Ria’s pincode of inloggegevens. Marloes kan nooit zelf geld overmaken: elke actie moet Ria eerst goedkeuren in haar eigen app.</p></div>`);
  A.careCall = () => L.toast('📞 Demo: hier bel je Ria');
  A.careAsk = d => { U.ca = { k: d.k, id: d.id, amt: +d.amt || 0, step: 0 }; L.openSheet(caHTML); };
  function caHTML() {
    const u = U.ca; const c = L.careSummary(); const dd = u.k === 'refuse' ? c.unknown.find(x => x.id === u.id) : null;
    const what = u.k === 'refuse' ? `de incasso van ${dd.n} (${E(dd.a)}) voor u weigeren` : `${E(u.amt)} van uw spaarrekening naar uw betaalrekening zetten`;
    if (u.step === 0) return `<div class="sh2"><h2>${u.k === 'refuse' ? 'Help weigeren' : 'Help geld schuiven'}</h2><p class="mut">Jij doet het verzoek, ${c.first} beslist. Zonder haar ‘ja’ gebeurt er niets.</p></div><div class="card pad"><div class="kv"><span>Verzoek</span><b>${u.k === 'refuse' ? 'Incasso weigeren' : 'Eigen rekeningen'}</b></div><div class="kv"><span>${u.k === 'refuse' ? 'Incassant' : 'Bedrag'}</span><b>${u.k === 'refuse' ? esc(dd.n) : E(u.amt)}</b></div><div class="kv"><span>Wie bevestigt</span><b>${c.first}, in haar eigen app</b></div></div><button class="btn block big" data-a="caSend">Verzoek naar ${c.first} sturen</button>`;
    return `<div class="sh2"><h2>Wacht op ${c.first}…</h2><p class="mut">Zo ziet ${c.first} het verzoek op haar telefoon. <b>Demo:</b> tik namens ${c.first}.</p></div>
<div class="riaphone"><div class="rpt"><span class="avatar" style="--sz:44px;background:linear-gradient(135deg,#6B4FA0,#3F8F7A);color:#fff">M</span><div><small>Verzoek van</small><b>Marloes (dochter)</b></div></div><p>Marloes wil ${what}. Is dat goed?</p><button class="btn block big rpyes" data-a="caYes">Ja, doe maar</button><button class="btn block big ghost" data-a="caNo">Nee, liever niet</button><small>U kunt de toestemming voor Marloes altijd intrekken bij Hulp.</small></div>`;
  }
  A.caSend = () => { U.ca.step = 1; L.tap(); L.refreshSheet(); };
  A.caNo = () => { L.closeSheet(); L.toast('Ria wil dit liever niet — er is niets veranderd'); audit({ icon: '✋', t: 'Ria wees een verzoek af', s: U.ca.k === 'refuse' ? 'Incasso weigeren' : 'Geld schuiven' }); L.render(true); };
  A.caYes = () => {
    const u = U.ca; let txt = '';
    L.withPersona('ria', () => {
      if (u.k === 'refuse') { const d = L.refuseDD(u.id); txt = `Incasso ${M[d.m].n} (${E(-d.a)}) geweigerd`; }
      else { const sa = S.data.accounts.find(a => a.type === 'savings'), pay = S.data.accounts.find(a => a.type === 'payment'); const ts = Date.now(); S.data.tx.unshift({ id: 'cm' + ts, d: TODAY, a: u.amt, m: 'xfer', acc: pay.id, cat: 'interne', transfer: true, note: 'Met hulp van Marloes', geo: null, tags: [] }, { id: 'cn' + ts, d: TODAY, a: -u.amt, m: 'xfer', acc: sa.id, cat: 'interne', transfer: true, geo: null, tags: [] }); txt = `${E(u.amt)} van spaar- naar betaalrekening gezet`; }
    });
    audit({ icon: '✅', t: txt, s: 'Op verzoek van Marloes · bevestigd door Ria' });
    (L.shared.riaInbox = L.shared.riaInbox || []).push({ id: 'care-' + Date.now(), kind: 'goal', dir: 'down', title: '✅ Marloes heeft u geholpen', body: txt + ', met uw toestemming. Vragen? Bel Marloes of de bank.', actions: [] });
    L.closeSheet(); L.confetti(50); L.tap(); L.toast('✅ Gedaan — met toestemming van Ria'); L.render(true);
  };
  function audit(e) { (L.shared.riaAudit = L.shared.riaAudit || []).unshift(Object.assign({ d: TODAY }, e)); }
  L.familyExtra = function () {
    const cfg = S.cfg;
    if (cfg.care) { const c = L.careSummary(); const n = c.unknown.filter(u => u.status === 'announced').length + (c.low < 250 ? 1 : 0); return `<button class="card carem" data-a="go" data-r="care"><span class="avatar" style="--sz:46px;background:linear-gradient(135deg,#0A4FD6,#0A7A43);color:#fff">R</span><span class="rm"><small>Zorg voor mama</small><b>${n ? n + ' punt' + (n > 1 ? 'en' : '') + ' vraagt aandacht' : 'Alles in orde bij Ria'}</b><em>${c.inc.every(i => i.got) ? 'AOW en pensioen zijn binnen' : 'Inkomen nog niet compleet'}</em></span><span class="pill ${n ? 'bad' : 'cert'}">${n ? 'Bekijk' : '✓'}</span></button>`; }
    if (cfg.house) { const h = L.house(); const due = dueDate(); return `<button class="card carem" data-a="go" data-r="house"><span class="te">🏡</span><span class="rm"><small>Huis & baby</small><b>Tot ± ${E(h.maxLoan)} hypotheek</b><em>👶 over ${Math.round(diffD(due, TODAY) / 7)} weken · kosten koper ${E((S.pots.find(g => g.id === 'kkoper') || {}).current || 0)} gespaard</em></span>${ic('chev', 18)}</button>`; }
    return '';
  };
  L.personaQ.marloes = () => {
    const c = L.careSummary(); const sts = L.safeToSpend(); const un = c.unknown.filter(u => u.status === 'announced'); const mz = -sum(api.SearchTransactions({ tag: '#mantelzorg', from: addD(TODAY, -90), dir: 'out', limit: 999 }).items.map(t => t.a));
    return [
      { q: 'Is alles bij mama in orde?', a: un.length || c.low < 250 ? `Er ${un.length + (c.low < 250 ? 1 : 0) === 1 ? 'is één punt' : 'zijn punten'} om naar te kijken: ${un.map(u => 'onbekende incasso van ' + u.n + ' (' + E(u.a) + ')').concat(c.low < 250 ? ['saldo wordt krap'] : []).join(', ')}.` : 'Ja. Vaste lasten zijn gedekt en het inkomen is binnen.', svc: ['UpcomingPayments', 'UpcomingBalances'], cta: { label: 'Zorg voor mama', a: 'go', r: 'care' } },
      { q: 'Is mama’s AOW en pensioen binnen?', a: c.inc.map(i => `${i.n}: ${i.got ? 'binnen op ' + L.dshort(i.got) : 'nog niet'}${i.next ? ', volgende ' + L.dshort(i.next) : ''}`).join(' · ') + '.', svc: ['SearchTransactions', 'Predictions'] },
      { q: 'Gaat er iets ongewoons af bij mama?', a: un.length ? `Ja: ${un.map(u => u.n + ' wil ' + E(u.a) + ' incasseren op ' + L.dshort(u.date)).join('; ')}. Je kunt helpen weigeren — Ria bevestigt.` : 'Nee, alle incasso’s die eraan komen kennen we.', svc: ['UpcomingPayments', 'Insights'], cta: un.length ? { label: 'Help weigeren', a: 'careAsk', k: 'refuse', id: un[0].id } : null },
      { q: 'Kan mama deze maand alles betalen?', a: `${band(c.low)[1]} — vaste lasten zijn gedekt tot ${L.dshort(c.nextPay)}. (Exacte bedragen deelt Ria niet.)`, svc: ['UpcomingBalances'] },
      { q: 'Hoeveel geef ik uit aan mantelzorg?', a: `${E(mz)} in de afgelopen 3 maanden aan boodschappen, apotheek en benzine voor mama (#mantelzorg). Vergeet het mantelzorgcompliment niet.`, svc: ['SearchTransactions', 'TransactionSeries'], cta: { label: 'Bekijk', a: 'openTag', id: '#mantelzorg' } },
      { q: 'Hoeveel kan ik zelf nog uitgeven?', a: `${E(sts.safe)} tot ${L.dshort(sts.nextPay)}, ongeveer ${E(sts.perDay)} per dag.`, svc: ['UpcomingBalances', 'UpcomingPayments'] }
    ];
  };
  L.personaInsights.marloes = (add, h) => {
    const c = L.careSummary(); c.unknown.filter(u => u.status === 'announced').forEach(u => add({ id: 'care-' + u.id, kind: 'fraud', icon: '💜', title: 'Bij mama: onbekende incasso', body: `${u.n} wil ${h.E(u.a)} van Ria’s rekening halen op ${L.dshort(u.date)}. Help haar weigeren — zij bevestigt zelf.`, cta: { label: 'Help weigeren', a: 'careAsk', k: 'refuse', id: u.id }, cta2: { label: 'Zorg voor mama', a: 'go', r: 'care' }, svc: ['UpcomingPayments'] }));
    add({ id: 'mzc', kind: 'opportunity', icon: '🎁', title: 'Mantelzorgcompliment aangevraagd?', body: 'Veel gemeenten geven mantelzorgers een jaarlijkse waardering. Heemstede gaf jou dit jaar € 200 — vraag hem volgend jaar op tijd opnieuw aan.', svc: ['SearchTransactions'] });
  };
})();
