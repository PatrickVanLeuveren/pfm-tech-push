/* Lumo — app-shell: routing, tabs, acties, onboarding, dev-paneel */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const A = L.A, V = L.V, U = L.U, IN = L.IN; const { ic, esc } = L; const { addD, TODAY } = L.dt;
  const M_ = id => (L.M[id] || {}).n || id; const $ = (s, r) => (r || document).querySelector(s); const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

  const SHELL = {
    young: [['bank', 'Bank', 'wallet'], ['home', 'Lumo', 'spark'], ['spend', 'Uitgaven', 'pie'], ['upcoming', 'Agenda', 'cal'], ['goals', 'Potjes', 'target']],
    family: [['bank', 'Bank', 'wallet'], ['home', 'Overzicht', 'spark'], ['spend', 'Uitgaven', 'pie'], ['upcoming', 'Agenda', 'cal'], ['wealth', 'Vermogen', 'layers']],
    senior: [['home', 'Nu', 'home'], ['upcoming', 'Eraan', 'cal'], ['spend', 'Uitgaven', 'pie'], ['goals', 'Potjes', 'target'], ['help', 'Hulp', 'shield']]
  };
  const stack = [];
  SHELL.kim = [['bank', 'Bank', 'wallet'], ['home', 'Lumo', 'spark'], ['calm', 'Eerst dit', 'shield'], ['upcoming', 'Agenda', 'cal'], ['goals', 'Buffer', 'target']];
  SHELL.starter = [['bank', 'Bank', 'wallet'], ['home', 'Overzicht', 'spark'], ['spend', 'Uitgaven', 'pie'], ['upcoming', 'Agenda', 'cal'], ['house', 'Huis & baby', 'home']];
  SHELL.care = [['bank', 'Bank', 'wallet'], ['home', 'Overzicht', 'spark'], ['care', 'Mama', 'heart'], ['upcoming', 'Agenda', 'cal'], ['goals', 'Potjes', 'target']];
  SHELL.biz = [['bank', 'Bank', 'wallet'], ['home', 'Lumo', 'spark'], ['biz', 'Zaak', 'briefcase'], ['upcoming', 'Agenda', 'cal'], ['goals', 'Potjes', 'target']];
  const shell = () => SHELL[S.cfg.shell || (S.cfg.biz ? 'biz' : S.cfg.group)] || SHELL[S.cfg.group];
  L.shell = shell;
  const isTab = r => shell().some(t => t[0] === r) || (L.pager && L.pager().includes(r));
  const startRoute = () => (S.cfg.group === 'senior' ? 'home' : 'bank');

  function viewFor(route) {
    const g = S.cfg.group;
    if (route === 'home') return g === 'young' ? V.homeYoung : g === 'family' ? V.homeFamily : V.homeSenior;
    if (route === 'spend') return g === 'senior' ? V.spendSenior : V.spend;
    if (route === 'more' && g === 'senior') return V.help;
    return V[route] || V.homeYoung;
  }
  function renderTabbar() {
    const tabs = shell();
    $('#tabbar').innerHTML = tabs.map(t => `<button class="tab${S.route === t[0] ? ' on' : ''}" data-a="tab" data-r="${t[0]}" aria-label="${t[1]}">${ic(t[2], S.cfg.group === 'senior' ? 28 : 24)}<span>${t[1]}</span></button>`).join('');
  }
  L.render = function (keep) {
    const root = $('#view'); const sc = root.scrollTop; const view = viewFor(S.route);
    try { root.innerHTML = view.render(); } catch (e) { console.error(e); root.innerHTML = `<div class="card pad"><h3>Oeps</h3><pre class="code">${esc(e.stack || e)}</pre></div>`; return; }
    if (!keep) { root.scrollTop = 0; root.classList.remove('enter'); void root.offsetWidth; root.classList.add('enter'); L.animateCounts(root); setTimeout(() => { delete root.dataset.dir; }, 700); } else root.scrollTop = sc;
    if (view.after) { try { view.after(root); } catch (e) { console.error(e); } }
    renderTabbar(); devUpdate(); if (L.pagerDots) L.pagerDots();
  };
  L.go = function (route, o) {
    o = o || {}; L.closeAllSheets(); if (route === 'more' && S.cfg.group === 'senior') route = 'help';
    const only = { wealth: 'family', help: 'senior', discover: 'young' }; if (only[route] && only[route] !== S.cfg.group) route = 'home'; if (route === 'bank' && S.cfg.group === 'senior') route = 'home'; if (route === 'biz' && !S.cfg.biz) route = 'home'; const own = { calm: 'kim', house: 'starter', care: 'care' }; if (own[route] && S.cfg.shell !== own[route]) route = 'home'; if (route === 'wealth' && !S.data.accounts.some(a => a.type === 'invest' || a.type === 'mortgage')) route = 'home';
    if (o.dir) $('#view').dataset.dir = o.dir;
    if (isTab(route)) { stack.length = 0; } else if (S.route !== route) { stack.push(S.route); try { history.pushState({ r: 1 }, ''); } catch (e) { } }
    S.route = route; document.body.dataset.route = route; L.render();
  };
  A.go = d => L.go(d.r);
  A.tab = d => { if (S.route === d.r) { $('#view').scrollTo({ top: 0, behavior: 'smooth' }); return; } L.tap(); L.go(d.r); };
  A.back = () => { const r = stack.pop(); S.route = r || startRoute(); L.render(); };
  A.avatar = () => (S.cfg.group === 'senior' ? A.persona() : L.go('more'));
  A.closeSheet = () => L.closeSheet();
  A.toastUndo = () => { const t = $('#toast'); if (t._undo) t._undo(); t.classList.remove('on'); };
  A.toast = d => L.toast(d.msg);
  A.dismissNudge = d => { L.dismissInsight(d.id); L.render(true); };

  /* tabs binnen schermen */
  A.upMode = d => { U.up.mode = d.id; L.render(true); }; A.upFilter = d => { U.up.filter = d.id; L.render(true); }; A.upIncl = (d, el) => { U.up.incl = el.checked; L.render(true); };
  A.calDay = d => { U.up.day = d.id; L.render(true); }; A.calNav = d => { U.up.calOff = Math.max(0, Math.min(2, U.up.calOff + +d.d)); U.up.day = null; L.render(true); };
  A.spendGran = d => { U.spend.gran = d.id; U.spend.off = 0; U.spend.sel = null; L.render(true); };
  A.spendOff = d => { U.spend.off = Math.min(0, U.spend.off + +d.d); U.spend.sel = null; L.render(true); };
  A.spendTab = d => { U.spend.tab = d.id; L.render(true); }; A.spendBar = d => { U.spend.off = +d.i - 5; U.spend.sel = null; L.render(true); };
  A.cutCat = d => { U.cut.cat = d.id; L.render(true); };
  A.cutDo = d => { const g = S.pots.find(x => !L.goalStatus(x).onTrack) || S.pots[0]; const amt = Math.round(+d.amt); if (g) api_update(g, amt); L.confetti(60); L.toast(`✂️ Uitdaging gestart — +${L.eur0(amt)}/mnd naar ‘${g ? g.n : 'je potje'}’`); L.render(true); };
  const api_update = (g, amt) => L.api.LifeGoal({ action: 'update', id: g.id, patch: { inlay: Math.round(g.inlay + amt) } });

  /* input-handlers */
  document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && IN[el.dataset.in]) IN[el.dataset.in](el.value, el); });
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]'); if (!el || el.tagName === 'FORM') return; const fn = A[el.dataset.a]; if (!fn) return;
    if (el.tagName === 'A' && el.dataset.a !== 'callbank') { } fn(el.dataset, el, e);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (L.sheets.length) L.closeSheet(); } });
  window.addEventListener('popstate', () => { if (L._skipPop) { L._skipPop = false; return; } if (L.sheets.length) { L.closeSheet(true); return; } if (stack.length) A.back(); });

  /* ---------- onboarding / persona ---------- */
  function onboarding() {
    const el = $('#onb'); el.classList.add('on');
    el.innerHTML = `<div class="onbin"><div class="lg2">lumo<span>.</span></div><h1>Je geld, zonder gedoe.</h1><p>De PFM-app die voor je meekijkt, voorspelt en pas iets zegt als het ertoe doet. Kies hieronder een ervaring.</p>
${L.PGROUPS.map(([t, ids]) => `<div class="pgrp"><h4>${t}</h4><div class="pcards">${L.personaCards(ids)}</div></div>`).join('')}
<small class="mut">Demo met synthetische data · wissel later op elk moment</small></div>`;
  }
  A.pickPersona = d => { L.closeAllSheets(); $('#onb').classList.remove('on'); L.start(d.id); };
  L.start = function (pid, silent) {
    L.closeAllSheets(); const st = U.story; if (st) A.storyClose();
    L.load(pid); const c = S.cfg; const r = document.documentElement; r.dataset.skin = c.theme; r.style.setProperty('--ac', c.ac); r.style.setProperty('--ac2', c.ac2); r.style.setProperty('--onac', c.onac);
    r.style.setProperty('--fs', c.group === 'senior' ? (U.fs || 1.25) : 1); document.body.dataset.group = c.group; document.body.classList.toggle('hc', !!(U.contrast && c.group === 'senior'));
    const tc = $('meta[name=theme-color]'); if (tc) tc.content = c.theme === 'dark' ? '#0B0B12' : c.theme === 'senior' ? '#FFFFFF' : '#F4F2EC';
    stack.length = 0; S.route = startRoute(); S.notifs = []; S.rule = null; S.ruleLog = []; S.cold = null; if (pid === 'ria' && L.shared && L.shared.riaInbox && L.shared.riaInbox.length) { const inb = L.shared.riaInbox.splice(0); setTimeout(() => inb.forEach(n => L.notify(n)), 1500); } U.frozen = false; U.spend = { gran: 'fmonth', off: 0, tab: 'cat', sel: null, city: null }; U.up = { mode: 'list', filter: 'all', incl: false, calOff: 0, day: null }; U.joined = {}; S.roast = false;
    try { localStorage.setItem('lumo.persona', pid); } catch (e) { } try { history.replaceState(null, '', '#' + pid); } catch (e) { }
    $('#loading').classList.add('on'); setTimeout(() => { $('#loading').classList.remove('on'); L.render(); devUpdate(); if (!silent) { setTimeout(() => L.toast(c.group === 'senior' ? 'Tik op de luidspreker om voorgelezen te worden' : '↔ Swipe door de schermen · ↓ sleep omlaag voor Vraag Lumo', { ms: 5200 }), 900); } setTimeout(() => { if (!L.pushCheck() && c.group === 'senior') { const d = S.dds.find(x => x.flag === 'unknown' && x.status === 'announced'); if (d) L.notify({ id: 'fraud-' + d.id, kind: 'fraud', title: '🚨 Onbekende incasso aangekondigd', body: M_(d.m) + ' wil ' + L.eur(-d.a) + ' van uw rekening halen. Kent u deze partij niet? Weiger de incasso.', actions: [{ label: 'Weiger incasso', a: 'refuseDD', id: d.id }] }); } }, 4200); }, silent ? 150 : 650);
  };

  /* ---------- dev-paneel ---------- */
  let devQ = false;
  function devUpdate() { if (devQ) return; devQ = true; requestAnimationFrame(() => { devQ = false; const p = $('#devpanel'); if (p) p.innerHTML = L.devHTML(); const n = $('#devn'); if (n) n.textContent = Object.values(S.counts).reduce((a, b) => a + b, 0); const dp = $('.devpane'); if (dp) dp.innerHTML = L.devHTML(); const ll = $('#loglist'); if (ll) ll.innerHTML = L.logHTML(14); }); }
  S.onlog = devUpdate;

  /* aside: persona-snelkeuze op desktop */
  function aside() { const a = $('#brand'); if (!a) return; a.innerHTML = `<div class="lg2">lumo<span>.</span></div><h2>De PFM-app die voor je meekijkt.</h2><p>Eén codebase, tien levens. Wissel van persona en zie hoe data, thema, tone-of-voice en navigatie meeveren.</p><div class="qp">${L.PGROUPS.flatMap(g => g[1]).map(i => L.PERSONAS[i]).map(p => `<button data-a="pickPersona" data-id="${p.id}" class="${S.pid === p.id ? 'on' : ''}"><span style="background:linear-gradient(135deg,${p.ac},${p.ac2});color:${p.onac}">${p.name[0]}</span><b>${p.name}</b><small>${p.age_band}</small></button>`).join('')}</div><small class="mut">Demo · synthetische data · mobile-first</small>`; }
  const _start = L.start; L.start = function (pid, s) { _start(pid, s); setTimeout(aside, 0); };

  /* ---------- boot ---------- */
  function boot() {
    let pid = null; try { const q = new URLSearchParams(location.search).get('p'); pid = q || location.hash.replace('#', '') || localStorage.getItem('lumo.persona'); } catch (e) { }
    let rt = null, demo = false; try { const q = new URLSearchParams(location.search); rt = q.get('r'); demo = q.get('demo') === '1'; } catch (e) { }
    if (demo) document.documentElement.classList.add('demo'); /* opnamemodus: geen dev-paneel/merklabel, geen swipe-hint */
    aside(); if (pid && L.PERSONAS[pid]) { L.start(pid, true); if (rt && L.V[rt]) setTimeout(() => L.go(rt), 60); } else onboarding();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { navigator.serviceWorker.register('sw.js').catch(() => { }); }
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot); else boot();
  window.Lumo.A.back = A.back;
})();
