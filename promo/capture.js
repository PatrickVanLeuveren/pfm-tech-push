/* Lumo — 5-second promo (9:16, 1080x1920). Records the live app via CDP screencast at real time.
   usage: node promo/capture.js   (needs `python3 -m http.server 8123` in the repo root, and playwright) */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.join(__dirname, 'frames'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const Z = 1080 / 390;
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); await p.goto('http://localhost:8123/?p=noor'); await p.waitForTimeout(1800);
  await p.addStyleTag({ content: `body{background:#07070C}#stage{position:absolute!important;left:0;top:0;width:390px!important;height:693px!important;display:block!important;gap:0!important;background:none!important;zoom:${Z}}
.phone{width:390px!important;height:693px!important;max-width:none!important;border-radius:0!important;box-shadow:none!important}.brand,.dev{display:none!important}` });
  await p.waitForTimeout(300);
  await p.evaluate(() => {
    Lumo.go('bank');
    /* ---- English "dubbed" UI for the capture (the app itself is Dutch) ---- */
    const MON = { mrt: 'Mar', mei: 'May', okt: 'Oct' };
    const dict = { 'Totaal op je rekeningen': 'Total across your accounts', 'Beheer': 'Manage', 'Lumo Betalen': 'Lumo Current', 'Lumo Sparen': 'Lumo Savings', 'Overboeken': 'Transfer', 'Verzoek': 'Request', 'Pas blokkeren': 'Freeze card', 'Lumo kijkt mee': 'Lumo has your back', 'Alle inzichten': 'All insights', 'Uitgaven': 'Spending', 'Potjes': 'Pots', 'Betalen': 'Pay', 'Binnenkort': 'Coming up', 'Agenda': 'Agenda' };
    const money = s => s.replace(/(−?)€ ([\d.]*\d)(?:,(\d{2}))?/g, (m, sg, i, d) => sg + '€' + i.replace(/\./g, ',') + (d ? '.' + d : ''));
    const tr = n => {
      let t = n.nodeValue; const o = t; const tt = t.trim(); const par = n.parentElement;
      if (par && par.closest('.at1') && tt === 'Betalen') t = 'Current'; else if (par && par.closest('.at1') && tt === 'Sparen') t = 'Savings';
      else if (dict[tt]) t = t.replace(tt, dict[tt]);
      t = t.replace('Vrij te besteden', 'Safe to spend').replace(/tot (\d+) (\w{3}) · (€ [\d.,]+) per dag · vaste lasten al verrekend/, (m, d, mo, a) => 'until ' + d + ' ' + (MON[mo] || mo[0].toUpperCase() + mo.slice(1)) + ' · ' + a + ' per day · fixed costs already covered').replace('voorlopig', 'preliminary');
      t = t.replace(/^LUMO · nu$/, 'LUMO · now'); t = money(t); if (t !== o) n.nodeValue = t;
    };
    const walk = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) tr(n); };
    const mo = new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') tr(m.target); m.addedNodes.forEach(a => { if (a.nodeType === 3) tr(a); else if (a.nodeType === 1) walk(a); }); }));
    mo.observe(document.querySelector('#phone'), { subtree: true, childList: true, characterData: true }); walk(document.querySelector('#phone'));
    /* ---- overlays ---- */
    const css = document.createElement('style'); css.textContent = `#devbtn{display:none!important}.quick~*{display:none!important}.pacts{display:none!important}#vo-cap{bottom:auto!important;top:73%!important}#vo-cap b{font-size:20px!important;padding:12px 18px!important}
#vo{position:absolute;inset:0;z-index:300;pointer-events:none;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,sans-serif}
.vo-card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(90% 60% at 50% 30%,#2a1c5a 0,transparent 70%),radial-gradient(70% 50% at 80% 100%,#0f3a3a 0,transparent 70%),#0B0B12;opacity:0;transition:opacity .35s}
.vo-card.on{opacity:1}.vo-logo{font-size:76px;font-weight:900;letter-spacing:-.06em;color:#F5F5FA;transform:scale(.7);filter:blur(10px);opacity:0}.vo-logo span{color:#3DF2B0}
.vo-card.on .vo-logo{animation:vlogo .55s cubic-bezier(.2,1.3,.4,1) forwards}.vo-tag{font-size:17px;font-weight:600;color:#9A9AB4;opacity:0;transform:translateY(8px)}.vo-card.on .vo-tag{animation:vtag .5s .25s ease-out forwards}
@keyframes vlogo{to{transform:none;filter:none;opacity:1}}@keyframes vtag{to{opacity:1;transform:none}}
#vo-cap{position:absolute;left:18px;right:18px;bottom:104px;text-align:center;opacity:0;transform:translateY(10px);transition:.28s}#vo-cap.on{opacity:1;transform:none}
#vo-cap b{display:inline-block;padding:10px 16px;border-radius:16px;background:rgba(11,11,18,.82);backdrop-filter:blur(12px);color:#fff;font-size:17px;font-weight:700;letter-spacing:-.01em;box-shadow:0 10px 30px rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.1)}
.lumostrip.pulse{animation:vpulse .9s ease-in-out 2}@keyframes vpulse{50%{box-shadow:0 0 0 6px color-mix(in srgb,var(--ac) 35%,transparent);transform:scale(1.015)}}`;
    document.head.appendChild(css);
    const vo = document.createElement('div'); vo.id = 'vo'; vo.innerHTML = `<div class="vo-card on" id="vo-a"><div class="vo-logo">lumo<span>.</span></div><div class="vo-tag">Your money, without the hassle.</div></div><div class="vo-card" id="vo-b"><div class="vo-logo">lumo<span>.</span></div><div class="vo-tag">Your money, without the hassle.</div></div><div id="vo-cap"><b></b></div>`;
    document.querySelector('#phone').appendChild(vo);
    window.__cap = t => { const c = document.querySelector('#vo-cap'); if (!t) { c.classList.remove('on'); return; } c.classList.remove('on'); setTimeout(() => { c.firstChild.textContent = t; c.classList.add('on'); }, 120); };
    Lumo.S.notifs = [];
  });
  await p.waitForTimeout(400);
  const cdp = await ctx.newCDPSession(p); const frames = []; let n = 0;
  cdp.on('Page.screencastFrame', async f => { const i = n++; fs.writeFileSync(path.join(OUT, String(i).padStart(5, '0') + '.png'), Buffer.from(f.data, 'base64')); frames.push({ i, t: f.metadata.timestamp }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) { } });
  await cdp.send('Page.startScreencast', { format: 'png', maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 });
  const t0 = Date.now(); const at = async (ms, fn) => { const d = ms - (Date.now() - t0); if (d > 0) await p.waitForTimeout(d); if (fn) await p.evaluate(fn); };
  await at(550, () => { document.querySelector('#vo-a').classList.remove('on'); Lumo.go('bank'); });            // "Lumo." → app
  await at(950, () => window.__cap('Always know what you can spend'));
  await at(1900, () => { const s = document.querySelector('.lumostrip'); s && s.classList.add('pulse'); });
  await at(2650, () => { window.__cap('…and never miss a payment'); Lumo.notify({ id: 'v1', kind: 'shortfall', title: '⚠️ Rent due tomorrow — your balance won’t cover it', body: '€1,150 leaves your account tomorrow, but you only have €516 available.', actions: [] }); });
  await at(3700, () => { Lumo.notify({ id: 'v2', kind: 'topup', title: '✅ Topped up automatically', body: '€640 moved from Savings so your rent goes through. Nothing to do.', actions: [] }); });
  await at(4400, () => { window.__cap(''); document.querySelector('#vo-b').classList.add('on'); });
  await at(5050);
  await cdp.send('Page.stopScreencast'); await b.close();
  const t00 = frames[0].t; const rows = frames.map(f => ({ i: f.i, t: +(f.t - t00).toFixed(4) })); fs.writeFileSync(path.join(__dirname, 'frames.json'), JSON.stringify(rows));
  const lines = []; rows.forEach((r, k) => { const nx = k + 1 < rows.length ? rows[k + 1].t : 5.05; lines.push(`file 'frames/${String(r.i).padStart(5, '0')}.png'`, `duration ${Math.max(0.001, nx - r.t).toFixed(4)}`); }); lines.push(`file 'frames/${String(rows[rows.length - 1].i).padStart(5, '0')}.png'`);
  fs.writeFileSync(path.join(__dirname, 'frames.txt'), lines.join('\n')); console.log('frames', frames.length, 'span', rows[rows.length - 1].t.toFixed(2) + 's');
})();
