/* Lumo — stijl proberen: donker/licht-schakelaar + leeftijdsstijl (18 / 30) bovenop de persona-standaard.
   Bedoeld om te ervaren hoe het voelt, niet als definitieve keuze: "Standaard" zet alles terug. */
(function () {
  'use strict';
  const L = window.Lumo, A = L.A, U = L.U, ic = L.ic;
  const KEY = 'lumo.look';
  const AGE = {
    '18': { n: 'Vibes · 18', e: '⚡', d: 'Neon, afgeronde vormen, grote cijfers, speels', ac: '#C6FF3D', ac2: '#FF5CE1', onac: '#10150A' },
    '30': { n: 'Rust · 30', e: '🌿', d: 'Ingetogen, scherpe lijnen, serif-koppen, veel witruimte', ac: '#5EC4A8', ac2: '#7C93FF', onac: '#06231B' }
  };
  const look = { mode: 'auto', age: 'default' };
  try { Object.assign(look, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(look)); } catch (e) { } };
  L.look = look;

  function apply() {
    const r = document.documentElement; const c = L.S && L.S.cfg; if (!c) return;
    r.dataset.skin = look.mode === 'dark' ? 'dark' : look.mode === 'light' ? 'light' : c.theme;
    if (look.age !== 'default') r.dataset.look = look.age; else delete r.dataset.look;
    const a = AGE[look.age];
    r.style.setProperty('--ac', a ? a.ac : c.ac); r.style.setProperty('--ac2', a ? a.ac2 : c.ac2); r.style.setProperty('--onac', a ? a.onac : c.onac);
    /* in de lichte skin heeft neon-lime te weinig contrast: val dan terug op de persoonlijke accenten voor tekst */
    if (a && r.dataset.skin !== 'dark') { r.style.setProperty('--ac', look.age === '18' ? '#6D28D9' : '#0F766E'); r.style.setProperty('--ac2', look.age === '18' ? '#DB2777' : '#4F46E5'); r.style.setProperty('--onac', '#ffffff'); }
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(r).getPropertyValue('--bg').trim() || m.content;
    pill();
  }
  L.applyLook = apply;
  function pill() {
    let p = document.getElementById('lookpill'); const on = look.mode !== 'auto' || look.age !== 'default';
    if (!on) { p && p.remove(); return; }
    if (!p) { p = document.createElement('button'); p.id = 'lookpill'; p.dataset.a = 'lookReset'; const ph = document.getElementById('phone'); if (ph) ph.appendChild(p); }
    p.innerHTML = '↩ Standaard stijl';
  }
  /* na elke persoonswissel opnieuw toepassen */
  const _start = L.start; L.start = function (pid, s) { _start.call(this, pid, s); apply(); };
  const sheet = () => `<div class="sh2"><h2>🎨 Stijl proberen</h2><p class="mut">Even ervaren hoe Lumo voelt in een andere stijl. Niets is definitief — “Standaard” zet alles terug.</p></div>
<h4>Weergave</h4><div class="seg3">${[['auto', 'Standaard'], ['dark', '🌙 Donker'], ['light', '☀️ Licht']].map(x => `<button class="${look.mode === x[0] ? 'on' : ''}" data-a="lookMode" data-id="${x[0]}">${x[1]}</button>`).join('')}</div>
<h4>Leeftijdsstijl</h4><div class="lookcards"><button class="lk ${look.age === 'default' ? 'on' : ''}" data-a="lookAge" data-id="default"><span>✨</span><div><b>Standaard</b><small>De stijl die bij deze persona hoort</small></div></button>${Object.entries(AGE).map(([k, v]) => `<button class="lk ${look.age === k ? 'on' : ''}" data-a="lookAge" data-id="${k}"><span>${v.e}</span><div><b>${v.n}</b><small>${v.d}</small></div></button>`).join('')}</div>
<button class="btn ghost" data-a="lookReset">↩ Terug naar standaard</button>`;
  A.look = () => L.openSheet(sheet);
  function rerender() { apply(); const sh = document.querySelector('.sheet'); if (sh) { L.closeAllSheets(); L.openSheet(sheet); } L.render && L.render(); }
  A.lookMode = d => { look.mode = d.id; save(); rerender(); };
  A.lookAge = d => { look.age = d.id; save(); rerender(); };
  A.lookReset = () => { look.mode = 'auto'; look.age = 'default'; save(); rerender(); L.toast && L.toast('Standaard stijl hersteld'); };
  L.lookRow = `<button class="row" data-a="look"><span class="te">🎨</span><span class="rm"><b>Stijl proberen</b><small>Donker/licht · 18- of 30-jarigen-look</small></span>${ic('chev', 18)}</button>`;
})();
