/* Rooktest: opent elk scherm voor elke persona in de gebouwde app en faalt bij een 'Oeps'-scherm of pagina-fout.
   usage: node build.js && node test/routes-smoke.js   (vereist playwright) */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, '..', 'dist', 'lumo.html')); await p.waitForTimeout(600);
  const ids = await p.evaluate(() => Object.keys(window.Lumo.PERSONAS)); let bad = 0;
  for (const id of ids) {
    await p.evaluate(id => window.Lumo.A.pickPersona({ id }), id); await p.waitForTimeout(500);
    const routes = await p.evaluate(() => Object.keys(window.Lumo.V));
    for (const r of routes) { const o = await p.evaluate(r => { try { window.Lumo.go(r); return document.querySelector('#view').innerText.includes('Oeps') ? 'OEPS' : 'ok'; } catch (e) { return 'THROW ' + e.message; } }, r); if (o !== 'ok') { bad++; console.log(id, r, o); } }
  }
  console.log(ids.length + ' persona\'s,', bad + ' foute schermen,', errs.length + ' paginafouten'); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
