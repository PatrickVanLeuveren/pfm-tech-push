/* Lumo — Instagram-carrousel (3 beelden, 1080x1350, NL). usage: python3 -m http.server 8123 (repo-root) → node promo/instagram/make.js */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = __dirname; const SL = [
  { f: 'post-1.png', pre: l => l.go('bank'), h: 'Weet je wat je <b>vandaag</b> kunt uitgeven?', s: 'Eén getal. Vaste lasten al verrekend.', c: '#C6FF3D' },
  { f: 'post-2.png', pre: l => { l.go('bank'); l.notify({ id: 'p1', kind: 'topup', title: '✅ Automatisch aangevuld', body: '€ 200 van je spaarrekening verplaatst, zodat je huur gewoon doorgaat. Je hoeft niets te doen.', actions: [] }); }, h: 'Nooit meer <b>rood</b> staan.', s: 'Lumo vult aan. Jij krijgt alleen een berichtje.', c: '#3DF2B0' },
  { f: 'post-3.png', pre: l => { l.S.roast = true; l.wrapLang = 'nl'; l.A.wrapped(); for (let i = 0; i < 3; i++) l.A.storyNext(); }, h: 'Je bank, maar dan <b>eerlijk</b>.', s: 'Roastmodus: “Je koelkast is jaloers.”', c: '#FF9F43' }
];
(async () => {
  const b = await chromium.launch();
  for (const sl of SL) {
    const p = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 3 }); await p.goto('http://localhost:8123/?p=sem&demo=1'); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '.shint,.smute{display:none!important}#push{top:10px}' });
    await p.evaluate(sl.pre.toString().replace(/^l =>/, 'const f = l =>') && `(${sl.pre.toString()})(Lumo)`); await p.waitForTimeout(1600);
    const shot = (await p.screenshot({ type: 'png' })).toString('base64'); await p.close();
    const q = await b.newPage({ viewport: { width: 1080, height: 1350 } });
    await q.setContent(`<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;background:radial-gradient(90% 55% at 50% 0%,#2a1c5a 0,transparent 70%),radial-gradient(70% 40% at 50% 100%,${sl.c}33 0,transparent 70%),#07070C;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,sans-serif;color:#F5F5FA;display:flex;flex-direction:column;align-items:center;overflow:hidden}
.logo{margin-top:54px;font-size:54px;font-weight:900;letter-spacing:-.06em}.logo span{color:#3DF2B0}
h1{margin:26px 70px 0;text-align:center;font-size:76px;line-height:1.02;letter-spacing:-.045em;font-weight:900}h1 b{color:${sl.c}}
p{margin-top:16px;font-size:32px;color:#9A9AB4;font-weight:600;text-align:center}
.ph{margin-top:40px;width:470px;height:940px;border-radius:64px;overflow:hidden;box-shadow:0 0 0 12px #15151f,0 0 0 14px #2a2a3a,0 40px 100px rgba(0,0,0,.6);flex:none}.ph img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}</style>
<div class="logo">lumo<span>.</span></div><h1>${sl.h}</h1><p>${sl.s}</p><div class="ph"><img src="data:image/png;base64,${shot}"></div>`);
    await q.waitForTimeout(300); await q.screenshot({ path: path.join(OUT, sl.f) }); await q.close(); console.log(sl.f);
  }
  await b.close();
})();
