/* Lumo — hoofdfilm 45 s (9:16, 1080x1920), zonder voice-over. Neemt de live app op via CDP-screencast in real time.
   usage: python3 -m http.server 8123 (in de repo-root)  →  node promo/capture45.js          (opname → promo/frames45/)
                                                         →  node promo/capture45.js --shots  (alleen screenshots per scene, om te finetunen) */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const TEASER = process.argv.includes('--teaser'); const NL = process.argv.includes('--nl'); const SHOTS = process.argv.includes('--shots'); const OUT = path.join(__dirname, (SHOTS ? 'shots' : 'frames') + (TEASER ? '15' : '45') + (NL ? 'nl' : '')); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const TOTAL = TEASER ? 15 : 45;
(async () => {
  const Z = 1080 / 390;
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message)); await p.goto('http://localhost:8123/?p=sem&demo=1'); await p.waitForTimeout(1800);
  await p.addStyleTag({ content: `body{background:#07070C}#stage{position:absolute!important;left:0;top:0;width:390px!important;height:693px!important;display:block!important;gap:0!important;background:none!important;zoom:${Z}}
.phone{width:390px!important;height:693px!important;max-width:none!important;border-radius:0!important;box-shadow:none!important}.brand,.dev{display:none!important}` });
  await p.waitForTimeout(300);
  await p.evaluate((NL) => {
    Lumo.wrapLang = NL ? 'nl' : 'en'; Lumo.S.notifs = [];
    /* ---- English "dubbed" UI voor de opname (de app zelf is Nederlands) ---- */
    const MON = { jan: 'Jan', feb: 'Feb', mrt: 'Mar', apr: 'Apr', mei: 'May', jun: 'Jun', jul: 'Jul', aug: 'Aug', sep: 'Sep', okt: 'Oct', nov: 'Nov', dec: 'Dec' };
    const dict = {
      'Totaal op je rekeningen': 'Total across your accounts', 'Beheer': 'Manage', 'Lumo Betalen': 'Lumo Current', 'Lumo Sparen': 'Lumo Savings', 'Overboeken': 'Transfer', 'Verzoek': 'Request', 'Pas blokkeren': 'Freeze card', 'Lumo kijkt mee': 'Lumo has your back', 'Alle inzichten': 'All insights', 'Uitgaven': 'Spending', 'Potjes': 'Pots', 'Betalen': 'Pay', 'Agenda': 'Agenda', 'Bank': 'Bank', 'Lumo': 'Lumo', 'Alle rekeningen': 'All accounts',
      'Nooit meer een mislukte betaling': 'Never miss a payment again', 'Aanzetten': 'Turn on', 'Laat Lumo je saldo vanzelf aanvullen als een afschrijving niet past': 'Let Lumo top up your balance when a payment doesn’t fit',
      'Kan ik dit betalen?': 'Can I afford this?', 'Bedrag': 'Amount', 'Overboeken op de': 'Transfer on the', 'Vanaf rekening': 'From account', 'Naam van het potje': 'Name of the pot', 'Potje aanmaken': 'Create pot', 'Ja, dat lukt!': 'Yes, you can!', 'Lumo rekent het met je echte cashflow door.': 'Lumo checks it against your real cash flow.',
      'Potjes & doelen': 'Pots & goals', 'Interrail zomer': 'Interrail summer', 'Nieuwe laptop': 'New laptop', 'Terugblik': 'Review', 'HOE STA IK ERVOOR?': 'HOW AM I DOING?', 'Jouw geld in vier vragen': 'Your money in four questions', 'Een eerlijke terugkoppeling — samengesteld uit je echte data.': 'An honest check-in, built from your real data.',
      '🎯 Lig ik op schema voor mijn doelen?': '🎯 Am I on track for my goals?', '🧾 Kan ik alles nog betalen?': '🧾 Can I still pay everything?', '📈 Hoe ontwikkelt mijn vermogen zich?': '📈 How is my wealth developing?', 'Naar je potjes': 'To your pots', 'loopt op': 'growing', 'Trend': 'Trend', 'op': 'up', 'Bekijk je Wrapped': 'See your Wrapped', 'Som van betaal-, spaar-, beleg- en externe rekeningen.': 'Sum of current, savings, investment and external accounts.',
      'Vandaag': 'Today', 'Binnen': 'Within', 'Maak meebewegend potje': 'Create adaptive pot', 'Meebewegend: stort je extra, dan daalt je inleg — neem je op, dan stijgt hij.': 'Adaptive: pay in extra and your deposit drops — withdraw and it rises.', 'Potje aanmaken en plannen': 'Create pot & plan', 'Zet het klaar': 'Set it up', 'Slim sparen': 'Smart saving', 'Afronden naar potje': 'Round up to a pot', 'Abonnementen': 'Subscriptions', 'per maand': 'per month', 'Winkelen': 'Shopping', 'Eerlijke (en grappige) opmerkingen over je uitgaven': 'Honest (and funny) remarks about your spending', 'De inleg past zich automatisch aan als je sport of opneemt': 'Your deposit adapts automatically when you pay in or withdraw', 'Op koers': 'On track', 'LUMO · nu': 'LUMO · now', 'Later': 'Later', 'Slimme inleg': 'Smart deposit', 'rekent mee': 'adapts', 'Meebewegend': 'Adaptive', 'Volgende': 'Next', 'Nog te gaan': 'To go', 'Laatste': 'Last', 'Op koers': 'On track', 'Interrail zomer': 'Interrail summer', 'Ontdekken': 'Discover', 'Roast-modus': 'Roast mode', 'Eerlijke (en grappige) opmerkingen over je uitgaven': 'Honest (and funny) remarks about your spending'
    };
    const money = s => s.replace(/(−?\+?)€[\s\u00a0]([\d.]*\d)(?:,(\d{2}))?/g, (m, sg, i, d) => sg + '€' + i.replace(/\./g, ',') + (d ? '.' + d : ''));
    const rx = [
      [/^Vrij te besteden: (.*)$/, 'Safe to spend: $1'], [/^Vrij te besteden$/, 'Safe to spend'], [/^tot (\d+) (\w{3}) · (€ [\d.,]+) per dag · vaste lasten al verrekend$/, (m, d, mo, a) => 'until ' + d + ' ' + (MON[mo] || mo) + ' · ' + a + ' per day · fixed costs already deducted'],
      [/^Binnen (\d+) maanden$/, 'Within $1 months'], [/^(\d+) maanden$/, '$1 months'], [/^(\d+)e$/, 'the $1th'], [/^Je houdt (.*)\/mnd over en hebt (.*)\/mnd nodig\. Klaar op (\d+) (\w{3})\.$/, (m, a, c, d, mo) => 'You keep ' + a + '/mo and need ' + c + '/mo. Done on ' + d + ' ' + (MON[mo] || mo) + '.'], [/^(.*) op$/, '$1 up'], [/^t\.o\.v\. 3 maanden$/, 'vs. 3 months ago'], [/^(\d+) van (\d+) op schema$/, '$1 of $2 on track'], [/^Alle (\d+) doelen liggen op schema ✅$/, 'All $1 goals are on track ✅'],
      [/^Ja — alle geplande afschrijvingen zijn gedekt ✅$/, 'Yes — all scheduled payments are covered ✅'], [/^Laagste verwachte saldo de komende 5 weken: (.*) \((\d+) (\w{3})\)\. Vandaag vrij te besteden: (.*)\.$/, (m, a, d, mo, c) => 'Lowest expected balance over the next 5 weeks: ' + a + ' (' + d + ' ' + (MON[mo] || mo) + '). Safe to spend today: ' + c + '.'],
      [/^t\.o\.v\. (\d) maanden?$/, 'vs. $1 month(s) ago'], [/^t\.o\.v\. 1 maand$/, 'vs. 1 month ago'], [/^Uitgaven t\.o\.v\. de vorige periode$/, 'Spending vs. the previous period'], [/^vrijwel gelijk$/, 'about the same'],
      [/^Laatste volledige periode \((\d+) (\w{3}) – (\d+) (\w{3})\) tegenover de periode ervoor: (.*)\.$/, (m, a, b2, c, d, e) => 'Last full period (' + a + ' ' + (MON[b2] || b2) + ' – ' + c + ' ' + (MON[d] || d) + ') vs. the one before: ' + e + '.'], [/^(.*) nu · (.*) vorige$/, '$1 now · $2 before'], [/^Eten & drinken$/, 'Food & drink'], [/^Vrije tijd$/, 'Leisure'], [/^Boodschappen$/, 'Groceries'],
      [/^(.*) maand(en)? aan transacties$/, '$1 months of transactions']
    ];
    const tr = n => {
      let t = n.nodeValue; const o = t; const tt = t.trim(); if (!tt) return; const lead = t.match(/^\s*/)[0], trail = t.match(/\s*$/)[0];
      const T1 = x => { let r = dict[x]; if (r == null) for (const [re, to] of rx) { if (re.test(x)) { r = x.replace(re, to); break; } } return r; };
      let r = T1(tt); if (r == null) { const m = tt.match(/^(\S+)\s(.+)$/); if (m) { const r2 = T1(m[2]); if (r2 != null) r = m[1] + ' ' + r2; } }
      if (r != null) t = lead + r + trail; t = money(t); if (t !== o) n.nodeValue = t;
    };
    const walk = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) tr(n); };
    const mo = NL ? { observe() { } } : new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') tr(m.target); m.addedNodes.forEach(a => { if (a.nodeType === 3) tr(a); else if (a.nodeType === 1) walk(a); }); }));
    mo.observe(document.querySelector('#phone'), { subtree: true, childList: true, characterData: true }); if (!NL) walk(document.querySelector('#phone'));
    /* ---- overlays: titelkaarten + captions ---- */
    const css = document.createElement('style'); css.textContent = `#devbtn{display:none!important}.pacts{display:none!important}.shint,.smute{display:none!important}.rv p.mut.sm,.rvl small,.rv .list small{display:none!important}
#vo{position:absolute;inset:0;z-index:300;pointer-events:none;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,sans-serif}
.vo-card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:0 28px;text-align:center;background:radial-gradient(90% 60% at 50% 30%,#2a1c5a 0,transparent 70%),radial-gradient(70% 50% at 50% 100%,#0e3b33 0,transparent 70%),#07070C;opacity:0;transition:opacity .45s}
.vo-card.on{opacity:1}.vo-logo{font-size:76px;font-weight:900;letter-spacing:-.06em;color:#F5F5FA;transform:scale(.7);filter:blur(10px);opacity:0}.vo-logo span{color:#3DF2B0}
.vo-card.on .vo-logo{animation:vlogo .55s cubic-bezier(.2,1.3,.4,1) forwards}.vo-tag{font-size:19px;font-weight:650;color:#9A9AB4;opacity:0;transform:translateY(8px)}.vo-card.on .vo-tag{animation:vtag .5s .25s forwards}
.vo-big{font-size:38px;font-weight:900;letter-spacing:-.04em;line-height:1.05;color:#F5F5FA;opacity:0;transform:scale(.9)}.vo-card.on .vo-big{animation:vlogo .55s cubic-bezier(.2,1.3,.4,1) forwards}.vo-big b{color:#FF9F43}.vo-big .punch{display:inline-block;margin-top:18px;font-size:46px;animation:vpunch .5s cubic-bezier(.2,1.5,.4,1) both}@keyframes vpunch{from{opacity:0;transform:scale(.6) rotate(-3deg)}}
@keyframes vlogo{to{transform:none;filter:none;opacity:1}}@keyframes vtag{to{opacity:1;transform:none}}
#vo-cap{position:absolute;left:18px;right:18px;top:74%;text-align:center;opacity:0;transform:translateY(10px);transition:.28s}#vo-cap.on{opacity:1;transform:none}
#vo-cap b{display:inline-block;padding:10px 16px;border-radius:16px;background:rgba(11,11,18,.86);backdrop-filter:blur(12px);color:#fff;font-size:17px;font-weight:700;letter-spacing:-.01em;box-shadow:0 8px 26px rgba(0,0,0,.45)}
.lumostrip.pulse{animation:vpulse .9s ease-in-out 2}@keyframes vpulse{50%{box-shadow:0 0 0 6px color-mix(in srgb,var(--ac) 35%,transparent);transform:scale(1.015)}}`;
    document.head.appendChild(css);
    const vo = document.createElement('div'); vo.id = 'vo'; vo.innerHTML = `<div class="vo-card on" id="vo-a"><div class="vo-logo">lumo<span>.</span></div><div class="vo-tag">${NL ? 'Je geld, zonder gedoe' : 'Your money, without the hassle'}</div></div><div class="vo-card" id="vo-n"><div class="vo-big" id="vo-nt"></div></div><div class="vo-card" id="vo-z"><div class="vo-big" id="vo-zt"></div><div class="vo-logo" style="font-size:60px">lumo<span>.</span></div><div class="vo-tag">${NL ? 'Je bank, maar dan eerlijk.' : 'Your bank, but honest.'}</div></div><div id="vo-cap"><b></b></div>`;
    document.querySelector('#phone').appendChild(vo);
    window.__cap = t => { const c = document.querySelector('#vo-cap'); c.classList.remove('on'); if (!t) return; setTimeout(() => { c.firstChild.textContent = t; c.classList.add('on'); }, 150); };
    window.__card = (id, html) => { const c = document.querySelector(id); if (html != null) c.querySelector('.vo-big').innerHTML = html; c.classList.toggle('on', html !== false); };
  }, NL);
  await p.waitForTimeout(400);

  /* ---------- tijdlijn (seconden) ---------- */
  const X = NL ? { spend: 'Wat kan ik vandaag uitgeven?', note: 'Lumo regelt het. Jij krijgt een berichtje.', afford: 'Kan ik dit betalen?', track: 'Op koers blijven', pot: 'Festivalticket', potn: 'Festivalticket 🎟️', noor: 'Op je 27e groeit je<br>geld <b>mee</b>.', how: 'Hoe sta ik ervoor?', sem: 'Terug naar <b>Sem</b>…', wrap: 'Jouw maand, als verhaal', truth: 'Wil je de eerlijke waarheid?', flip: 'Zet de roastmodus aan.', setup: 'Bezorgen kwam <b>4×</b> langs deze maand.', punch: 'Je koelkast is <b>jaloers</b>. 🧊', end: 'Roastmodus.<br><b>Geen suikerlaagje.</b>', shortT: '⚠️ Huur morgen — je saldo is te laag', shortB: '€ 495 gaat morgen van je rekening, maar je hebt maar € 312 beschikbaar.', topT: '✅ Automatisch aangevuld', topB: '€ 200 van je spaarrekening verplaatst, zodat je huur gewoon doorgaat. Je hoeft niets te doen.', goalT: '📉 Je inleg is gedaald', goalB: 'Van € 30 naar € 25 per maand dankzij je extra storting — je loopt voor op schema.' } : { spend: 'What can I spend today?', note: 'Lumo handles it. You get a note.', afford: 'Can I afford it?', track: 'Stay on track', pot: 'Festival ticket', potn: 'Festival ticket 🎟️', noor: 'At 27 your<br>money <b>grows</b>.', how: 'How am I doing?', sem: 'Back to <b>Sem</b>…', wrap: 'Your month, wrapped', truth: 'Want the honest truth?', flip: 'Flip on roast mode.', setup: 'Thuisbezorgd stopped by <b>4×</b> this month.', punch: 'Your fridge is <b>jealous</b>. 🧊', end: 'Roast mode.<br><b>No sugarcoating.</b>', shortT: '⚠️ Rent is due tomorrow — your balance won’t cover it', shortB: '€495 leaves your account tomorrow, but only €312 is available.', topT: '✅ Topped up automatically', topB: '€200 moved from Savings so your rent goes through. Nothing to do.', goalT: '📉 Your deposit just dropped', goalB: 'From €30 to €25 a month thanks to your extra deposit — you’re ahead of schedule.' };
  await p.evaluate(x => { window.X = x; }, X);
  const T = [
    [0.0, 'logo', () => { }],
    [2.4, 'home', () => { document.querySelector('#vo-a').classList.remove('on'); Lumo.go('bank'); window.__cap(X.spend); }],
    [4.2, 'pulse', () => { const s = document.querySelector('.lumostrip'); s && s.classList.add('pulse'); }],
    [9.0, 'short', () => { window.__cap(X.note); Lumo.notify({ id: 'v1', kind: 'shortfall', title: X.shortT, body: X.shortB, actions: [] }); }],
    [12.4, 'topup', () => { Lumo.notify({ id: 'v2', kind: 'topup', title: X.topT, body: X.topB, actions: [] }); }],
    [16.0, 'afford', () => { window.__cap(X.afford); document.querySelector('#push').classList.remove('on'); Lumo.go('goals'); setTimeout(() => Lumo.A.afford({ amt: 150, m: 6, n: X.pot, i: '🎟️' }), 300); }],
    [18.6, 'scrollsheet', () => { const sh = document.querySelector('.sheet .sbody'); sh && sh.scrollTo({ top: 230, behavior: 'smooth' }); }],
    [19.4, 'create', () => { const i = document.querySelector('#a-name'); if (i) { i.value = X.potn; i.dispatchEvent(new Event('input', { bubbles: true })); } }],
    [20.4, 'made', () => { Lumo.A.affGo && Lumo.A.affGo(); }],
    [21.4, 'pot', () => { window.__cap(X.track); Lumo.go('goals'); const g = Lumo.S.pots.find(x => x.adaptive) || Lumo.S.pots[0]; setTimeout(() => Lumo.A.openPot({ id: g.id }), 250); }],
    [23.4, 'deposit', () => { Lumo.notify({ id: 'v4', kind: 'goal', dir: 'down', icon: '🚂', title: X.goalT, body: X.goalB, actions: [] }); }],
    [26.0, 'noorcard', () => { Lumo.closeAllSheets(); document.querySelector('#push').classList.remove('on'); window.__cap(''); window.__card('#vo-n', X.noor); }],
    [26.7, 'noor', () => { Lumo.start('noor', true); setTimeout(() => { Lumo.go('review'); window.__card('#vo-n', false); window.__cap(X.how); }, 450); }],
    [29.0, 'scroll', () => { document.querySelector('#view').scrollTo({ top: 330, behavior: 'smooth' }); }],
    [32.0, 'semcard', () => { window.__cap(''); window.__card('#vo-n', X.sem); }],
    [32.6, 'wrapped', () => { document.querySelector('#push').classList.remove('on'); Lumo.start('sem', true); setTimeout(() => { window.__card('#vo-n', false); Lumo.A.wrapped(); window.__cap(X.wrap); }, 450); }],
    [33.8, 'w2', () => { Lumo.A.storyNext(); Lumo.A.storyNext(); Lumo.A.storyNext(); Lumo.A.storyNext(); }],
    [35.0, 'w3', () => { Lumo.A.storyNext(); }],
    [36.0, 'roast', () => { Lumo.A.storyClose(); window.__cap(X.truth); Lumo.go('discover'); setTimeout(() => { const t = document.querySelector('[data-a=toggleRoast]'); t && t.closest('.trow').scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 300); }],
    [37.8, 'roastpush', () => { window.__cap(X.flip); const t = document.querySelector('[data-a=toggleRoast]'); if (t && !t.checked) t.click(); }],
    [38.9, 'setup', () => { window.__cap(''); window.__card('#vo-n', X.setup + '<span class="pl"></span>'); }],
    [41.4, 'punch', () => { document.querySelector('#vo-n .pl').innerHTML = '<br><span class="punch">' + X.punch + '</span>'; }],
    [43.2, 'end', () => { window.__card('#vo-n', false); window.__card('#vo-z', X.end); }]
  ];

  const T15 = [
    [0.0, 'logo', () => { }],
    [2.4, 'home', () => { document.querySelector('#vo-a').classList.remove('on'); Lumo.go('bank'); window.__cap(X.spend); }],
    [4.4, 'short', () => { window.__cap(X.note); Lumo.notify({ id: 'v1', kind: 'shortfall', title: X.shortT, body: X.shortB, actions: [] }); }],
    [5.6, 'topup', () => { Lumo.notify({ id: 'v2', kind: 'topup', title: X.topT, body: X.topB, actions: [] }); }],
    [6.9, 'noor', () => { window.__cap(''); document.querySelector('#push').classList.remove('on'); Lumo.start('noor', true); setTimeout(() => { Lumo.go('review'); window.__cap(X.how); }, 450); }],
    [8.0, 'scroll', () => { document.querySelector('#view').scrollTo({ top: 330, behavior: 'smooth' }); }],
    [8.8, 'setup', () => { window.__cap(''); window.__card('#vo-n', X.setup + '<span class="pl"></span>'); }],
    [11.3, 'punch', () => { document.querySelector('#vo-n .pl').innerHTML = '<br><span class="punch">' + X.punch + '</span>'; }],
    [12.4, 'end', () => { window.__card('#vo-n', false); window.__card('#vo-z', X.end); }]
  ];
  const TL = TEASER ? T15 : T;
  if (SHOTS) {
    for (const [t, name, fn] of TL) { await p.evaluate(fn); await p.waitForTimeout(name === 'afford' ? 1500 : 1100); await p.screenshot({ path: path.join(OUT, String(Math.round(t * 10)).padStart(3, '0') + '-' + name + '.png') }); }
    await b.close(); console.log('shots →', OUT); return;
  }
  const cdp = await ctx.newCDPSession(p); const frames = []; let n = 0;
  cdp.on('Page.screencastFrame', async f => { const i = n++; fs.writeFileSync(path.join(OUT, String(i).padStart(5, '0') + '.png'), Buffer.from(f.data, 'base64')); frames.push({ i, t: f.metadata.timestamp }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) { } });
  await cdp.send('Page.startScreencast', { format: 'png', maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 });
  const t0 = Date.now(); const at = async (sec, fn) => { const d = sec * 1000 - (Date.now() - t0); if (d > 0) await p.waitForTimeout(d); if (fn) await p.evaluate(fn); };
  for (const [t, , fn] of TL) await at(t, fn);
  await at(TOTAL);
  await cdp.send('Page.stopScreencast'); await b.close();
  const t00 = frames[0].t; const rows = frames.map(f => ({ i: f.i, t: +(f.t - t00).toFixed(4) }));
  const lines = []; rows.forEach((r, k) => { const nx = k + 1 < rows.length ? rows[k + 1].t : TOTAL; lines.push(`file 'frames${TEASER ? 15 : 45}${NL ? 'nl' : ''}/${String(r.i).padStart(5, '0')}.png'`, `duration ${Math.max(0.001, nx - r.t).toFixed(4)}`); }); lines.push(`file 'frames${TEASER ? 15 : 45}${NL ? 'nl' : ''}/${String(rows[rows.length - 1].i).padStart(5, '0')}.png'`);
  fs.writeFileSync(path.join(__dirname, 'frames'+(TEASER?15:45)+(NL?'nl':'')+'.txt'), lines.join('\n')); console.log('frames', frames.length, 'span', rows[rows.length - 1].t.toFixed(2) + 's');
})();
