/* Lumo — roast-modus: een bibliotheek zinnen, willekeurig gekozen (per dag + schakelmoment) en altijd gekoppeld aan een echt patroon.
   Geen LLM: {placeholders} worden gevuld met cijfers uit de services. Nooit bij persona's met cfg.noRoast (geldstress). */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S;
  const LINES = {
    bezorgen: ['{n}× bezorgd deze maand. De bezorger weet inmiddels hoe je kat heet.', 'Je keuken staat er prachtig bij. Ongebruikt, maar prachtig. ({n} bestellingen, {sum})', '{sum} aan bezorgen. Voor dat geld had je een kookcursus gehad — en eten.', 'Thuisbezorgd stuurt je straks een kerstkaart. {n} bestellingen deze maand.', 'Fun fact: een pan kost minder dan je laatste {n} bezorgmaaltijden samen ({sum}).'],
    koffie: ['{sum} aan koffie. Je bent geen persoon meer, je bent een abonnement.', 'De barista kent je naam én je gemoedstoestand. {n} bakjes deze maand.', '{sum} koffie: technisch gezien ben je co-eigenaar van {top}.', 'Je loopt op cafeïne en op {sum} van je salaris.', 'Een thermoskan kost € 15. Zeg maar niks.'],
    streaming: ['{n} streamingdiensten, één bank en nul tijd. {sum} per maand.', 'Je betaalt {sum}/mnd om te scrollen door wat je wilt kijken.', 'Ken je ze nog uit elkaar? {n} diensten, {sum} per maand.', 'Abonnementen-verzamelaar level: expert ({n} streamers).'],
    uitgaan: ['{sum} aan uitgaan. Je weekend heeft een eigen begroting nodig.', 'Je portemonnee heeft na het weekend ook een kater ({sum}).', 'Het nachtleven draait mede dankzij jou: {n} keer, {sum}.'],
    shoppen: ['{n} pakketjes. Je brievenbus doet aan krachttraining.', 'Retourneren is cardio, toch? {sum} aan online shoppen.', 'Bol.com noemt je intern “de vaste klant”. {n} bestellingen.'],
    price: ['Wéér duurder. {name} rekent nu {to} — loyaliteit wordt niet beloond.', '{name} ging omhoog. Jij ook? Nee? Dacht ik al.', '+{year} per jaar voor exact hetzelfde. Gefeliciteerd, {name} bedankt je.'],
    spike: ['Je portemonnee huilt. {cat} staat al op {sum}.', '{cat}: {sum}. De maand is nog niet eens om. Moedig.', 'Lumo heeft even moeten gaan zitten na je {cat}-uitgaven ({sum}).', 'Statistisch gezien ben je een {cat}-influencer geworden.'],
    goal: ['{goal}? Droom maar lekker door — of leg {need} per maand in.', 'Je {goal}-potje kijkt je verwachtingsvol aan. Nog {gap} te gaan.', 'Op dit tempo haal je {goal} ergens rond je pensioen.'],
    salary: ['Het is weer even feest. Tot de 3e.', 'Salaris binnen! Nu even niet alles naar Zalando.', 'Rijk! Voor ongeveer 72 uur.'],
    wrapped_up: ['meer dan vorige periode — de portemonnee huilt', 'meer dan vorige periode. Iemand heeft het naar zijn zin gehad', 'meer dan vorige periode. We zeggen niks. (We zeggen het wel.)'],
    wrapped_top: ['Je koelkast is jaloers.', 'Dit is geen categorie meer, dit is een levensstijl.', 'Respect voor de toewijding.']
  };
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  L.roastSeed = 1;
  /* kies een zin: willekeurig, maar stabiel tot de volgende dag of tot je de roast-modus opnieuw aanzet */
  L.roastLine = function (kind, ctx) {
    if (!S.roast || (S.cfg && S.cfg.noRoast)) return ''; const a = LINES[kind]; if (!a) return '';
    const t = a[hash(kind + L.dt.TODAY + L.roastSeed + (ctx && ctx.key || '')) % a.length];
    return t.replace(/\{(\w+)\}/g, (m, k) => ctx && ctx[k] != null ? ctx[k] : '');
  };
  L.ROAST_LINES = LINES;
  /* roast-nudges gekoppeld aan echte patronen (deze periode) */
  L.roastInsights = function (add) {
    if (!S.roast || S.cfg.noRoast) return; const E = L.eur0; const f = L.dt.addD(L.dt.TODAY, -30); const api = L.api;
    const by = id => api.SearchTransactions({ category: id, from: f, dir: 'out', limit: 500 }).items.filter(L.isSpend);
    const sum = a => -a.reduce((s, t) => s + t.a, 0);
    const bz = by('bezorgen'); if (bz.length >= 2) add({ id: 'roast-bz', kind: 'info', icon: '🔥', title: 'Roast: bezorgen', body: L.roastLine('bezorgen', { n: bz.length, sum: E(sum(bz)) }), svc: ['SearchTransactions'] });
    const kf = by('koffie'); if (sum(kf) > 15) { const top = api.AmountsByMerchant({ from: f, to: L.dt.TODAY, category: 'koffie', limit: 1 }).rows[0]; add({ id: 'roast-kf', kind: 'info', icon: '🔥', title: 'Roast: koffie', body: L.roastLine('koffie', { n: kf.length, sum: E(sum(kf)), top: top ? top.name : 'de koffietent' }), svc: ['AmountsByMerchant'] }); }
    const st = L.subscriptions().filter(s => s.cat === 'streaming'); if (st.length >= 2) add({ id: 'roast-st', kind: 'info', icon: '🔥', title: 'Roast: streaming', body: L.roastLine('streaming', { n: st.length, sum: E(st.reduce((s, x) => s + x.monthly, 0)) }), svc: ['Predictions'] });
    const ui = by('uitgaan'); if (sum(ui) > 40) add({ id: 'roast-ui', kind: 'info', icon: '🔥', title: 'Roast: uitgaan', body: L.roastLine('uitgaan', { n: ui.length, sum: E(sum(ui)) }), svc: ['SearchTransactions'] });
    const on = by('online').concat(by('kleding').filter(t => (L.M[t.m] || {}).online)); if (on.length >= 2) add({ id: 'roast-on', kind: 'info', icon: '🔥', title: 'Roast: pakketjes', body: L.roastLine('shoppen', { n: on.length, sum: E(sum(on)) }), svc: ['SearchTransactions'] });
  };
})();
