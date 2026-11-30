/* Lumo — UI-bouwstenen: formatters, logo's, grafieken, sheets, toasts */
(function () {
  'use strict';
  const L = window.Lumo; const { pD, diffD, TODAY } = L.dt;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  L.$ = $; L.$$ = $$;

  /* ---------- formatters ---------- */
  const nfs = {};
  const nf = d => nfs[d] || (nfs[d] = new Intl.NumberFormat('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d }));
  L.eur = (n, o) => { o = o || {}; const d = o.dec != null ? o.dec : 2; const a = Math.abs(n); const neg = n < 0 && Math.round(a * Math.pow(10, d)) > 0; return (neg ? '−' : (o.plus && n > 0 ? '+' : '')) + '€ ' + nf(d).format(a); };
  L.eur0 = n => L.eur(n, { dec: 0 });
  L.num = (n, d) => nf(d || 0).format(n);
  L.pct = n => Math.round(n * 100) + '%';
  L.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MON = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const MONL = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const WD = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za']; const WDL = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  L.MONL = MONL; L.WD = WD; L.WDL = WDL;
  L.dshort = d => { const x = pD(d); return x.getDate() + ' ' + MON[x.getMonth()]; };
  L.dlong = d => { const x = pD(d); return WDL[x.getDay()] + ' ' + x.getDate() + ' ' + MONL[x.getMonth()]; };
  L.dgroup = d => { const n = diffD(d, TODAY); if (n === 0) return 'Vandaag'; if (n === -1) return 'Gisteren'; if (n === 1) return 'Morgen'; const x = pD(d); const w = WDL[x.getDay()]; return w[0].toUpperCase() + w.slice(1) + ' ' + x.getDate() + ' ' + MON[x.getMonth()]; };
  L.rel = d => { const n = diffD(d, TODAY); if (n === 0) return 'vandaag'; if (n === 1) return 'morgen'; if (n === -1) return 'gisteren'; if (n > 1) return 'over ' + n + ' dagen'; return Math.abs(n) + ' dagen geleden'; };
  L.cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- logo's ---------- */
  L.logo = (mid, sz) => {
    sz = sz || 42; const m = L.M[mid] || { t: '?', c: '#555', n: '?' };
    if (m.pot) return `<span class="logo emo" style="--sz:${sz}px;background:${m.c}33">${m.t}</span>`;
    const len = m.t.length; const fs = len > 2 ? .26 : len > 1 ? .33 : .42;
    if (m.person) return `<span class="logo person" style="--sz:${sz}px;background:linear-gradient(135deg,${m.c},${m.c}aa);color:#fff;font-size:calc(var(--sz)*${fs})">${L.esc(m.t)}</span>`;
    return `<span class="logo" style="--sz:${sz}px;background:${m.c};color:${m.dark ? '#111' : '#fff'};font-size:calc(var(--sz)*${fs})">${L.esc(m.t)}</span>`;
  };
  L.catIcon = (cat, sz) => { const c = L.CATS[cat] || { i: '❔' }; const col = L.catColor(cat); return `<span class="logo emo" style="--sz:${sz || 42}px;background:${col}26">${c.i}</span>`; };
  L.parIcon = (p, sz) => { const c = L.PARENTS[p]; return `<span class="logo emo" style="--sz:${sz || 42}px;background:${c.c}26">${c.i}</span>`; };
  L.avatar = (cfg, sz) => `<span class="avatar" style="--sz:${sz || 40}px;background:linear-gradient(135deg,${cfg.ac},${cfg.ac2});color:${cfg.onac}">${cfg.name[0]}</span>`;

  /* ---------- tellers & animatie ---------- */
  L.animateCounts = root => {
    $$('[data-count]', root).forEach(el => {
      const to = parseFloat(el.dataset.count), d = +(el.dataset.dec || 0), pre = el.dataset.pre || ''; const t0 = performance.now(), dur = 800;
      const fmt = v => el.dataset.fmt === 'eur' ? L.eur(v, { dec: d }) : pre + L.num(v, d);
      const step = t => { const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(to); };
      requestAnimationFrame(step);
    });
  };
  L.tap = () => { try { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; navigator.vibrate && navigator.vibrate(8); } catch (e) { } };

  /* ---------- grafieken ---------- */
  L.donut = (rows, o) => {
    o = o || {}; const sz = o.size || 220, th = o.th || 28, r = (sz - th) / 2, C = 2 * Math.PI * r, c = sz / 2; let off = 0; const tot = rows.reduce((a, b) => a + b.amount, 0) || 1; const gap = rows.length > 1 ? 4 : 0;
    const segs = rows.map((x, i) => {
      const part = x.amount / tot * C; const len = Math.max(0.5, part - gap); const dim = o.sel && o.sel !== x.id;
      const s = `<circle class="dseg${dim ? ' dim' : ''}" ${o.act ? `data-a="${o.act}" data-id="${x.id}"` : ''} cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${x.color}" stroke-width="${o.sel === x.id ? th + 6 : th}" stroke-linecap="round" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 ${c} ${c})" style="--C:${C};animation-delay:${i * 60}ms"/>`;
      off += part; return s;
    }).join('');
    return `<svg viewBox="0 0 ${sz} ${sz}" class="donut"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--s2)" stroke-width="${th}"/>${segs}</svg>`;
  };
  L.ring = (pct, o) => {
    o = o || {}; const sz = o.size || 120, th = o.th || 12, r = (sz - th) / 2, C = 2 * Math.PI * r, c = sz / 2; const v = Math.max(0, Math.min(1, pct));
    return `<svg viewBox="0 0 ${sz} ${sz}" class="ring" width="${sz}" height="${sz}"><defs><linearGradient id="rg${o.id || 0}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${o.c1 || 'var(--ac)'}"/><stop offset="1" stop-color="${o.c2 || 'var(--ac2)'}"/></linearGradient></defs><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${o.track || 'var(--s3)'}" stroke-width="${th}"/><circle class="rv" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="url(#rg${o.id || 0})" stroke-width="${th}" stroke-linecap="round" stroke-dasharray="${C * v} ${C}" transform="rotate(-90 ${c} ${c})" style="--C:${C};--v:${C * v}"/></svg>`;
  };
  function smooth(pts) {
    if (pts.length < 3) return pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join('');
    let d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2; const t = 0.18; d += `C${p1[0] + (p2[0] - p0[0]) * t} ${p1[1] + (p2[1] - p0[1]) * t},${p2[0] - (p3[0] - p1[0]) * t} ${p2[1] - (p3[1] - p1[1]) * t},${p2[0]} ${p2[1]}`; }
    return d;
  }
  /* area-lijn: points [{date,balance}] */
  L.spark = (points, o) => {
    o = o || {}; const W = o.w || 340, H = o.h || 110, pad = o.pad == null ? 8 : o.pad; const vals = points.map(p => p.balance); let mn = Math.min(...vals), mx = Math.max(...vals); if (mx === mn) { mx += 1; mn -= 1; } const span = mx - mn; mn -= span * 0.12; mx += span * 0.08;
    const X = i => pad + i / (points.length - 1) * (W - 2 * pad), Y = v => H - pad - (v - mn) / (mx - mn) * (H - 2 * pad);
    const pts = points.map((p, i) => [X(i), Y(p.balance)]); const line = smooth(pts); const id = 'sg' + (o.id || Math.floor(Math.random() * 1e5));
    let extra = '';
    if (o.minIdx != null) extra += `<circle cx="${pts[o.minIdx][0]}" cy="${pts[o.minIdx][1]}" r="5" fill="var(--bg)" stroke="var(--warn)" stroke-width="2.5"/>`;
    if (o.nowIdx != null) extra += `<circle cx="${pts[o.nowIdx][0]}" cy="${pts[o.nowIdx][1]}" r="5" fill="var(--ac)" stroke="var(--bg)" stroke-width="2.5"/>`;
    if (o.zero && mn < 0 && mx > 0) extra += `<line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--bad)" stroke-dasharray="3 4" opacity=".6"/>`;
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" data-w="${W}" data-h="${H}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.color || 'var(--ac)'}" stop-opacity=".38"/><stop offset="1" stop-color="${o.color || 'var(--ac)'}" stop-opacity="0"/></linearGradient></defs><path d="${line}L${pts[pts.length - 1][0]} ${H}L${pts[0][0]} ${H}Z" fill="url(#${id})"/><path class="ln" d="${line}" fill="none" stroke="${o.color || 'var(--ac)'}" stroke-width="2.6" stroke-linecap="round"/>${extra}<line class="scrubline" x1="0" x2="0" y1="0" y2="${H}" stroke="var(--tx)" stroke-opacity=".5" stroke-width="1" style="display:none"/><circle class="scrubdot" r="5" fill="var(--tx)" style="display:none"/></svg>`;
  };
  /* scrub-interactie op een .spark (touch + muis) */
  L.bindScrub = (root, points, cb) => {
    const svg = $('.spark', root); if (!svg) return; const W = +svg.dataset.w, H = +svg.dataset.h; const vals = points.map(p => p.balance); let mn = Math.min(...vals), mx = Math.max(...vals); if (mx === mn) { mx += 1; mn -= 1; } const span = mx - mn; mn -= span * 0.12; mx += span * 0.08; const pad = 8;
    const line = $('.scrubline', svg), dot = $('.scrubdot', svg);
    const move = e => { const r = svg.getBoundingClientRect(); const cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left; const k = Math.max(0, Math.min(1, cx / r.width)); const i = Math.round(k * (points.length - 1)); const x = pad + i / (points.length - 1) * (W - 2 * pad), y = H - pad - (points[i].balance - mn) / (mx - mn) * (H - 2 * pad); line.setAttribute('x1', x); line.setAttribute('x2', x); dot.setAttribute('cx', x); dot.setAttribute('cy', y); line.style.display = dot.style.display = ''; cb(points[i], i); };
    const end = () => { line.style.display = dot.style.display = 'none'; cb(null); };
    svg.addEventListener('pointerdown', e => { svg.setPointerCapture && svg.setPointerCapture(e.pointerId); move(e); }); svg.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') move(e); else move(e); }); svg.addEventListener('pointerleave', end); svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  };
  /* gestapelde staafgrafiek: buckets uit TransactionSeries (keys: parent) */
  L.bars = (buckets, o) => {
    o = o || {}; const mx = Math.max(...buckets.map(b => b.total), 1);
    /* liggen de afgeronde periodes dicht bij elkaar (vaste lasten domineren), begin de schaal dan hoger zodat hoogte-verschillen zichtbaar worden */
    const done = buckets.filter(b => !b.current && b.total > 0).map(b => b.total); let base = 0;
    if (o.trunc !== false && done.length > 1) { const hi = Math.max(...done), lo = Math.min(...done); if ((hi - lo) / hi < .3) base = Math.max(0, Math.floor((lo - (hi - lo) * 1.6) / 50) * 50); }
    const top = Math.max(mx, base + 1);
    return `<div class="bars">${buckets.map((b, i) => {
      const h = Math.max(4, Math.min(100, (b.total - base) / (top - base) * 100)); const sel = i === o.sel; const keys = Object.entries(b.by || {}).sort((a, c) => c[1] - a[1]);
      const inner = keys.length ? keys.map(([k, v]) => `<i style="height:${v / b.total * 100}%;background:${(L.PARENTS[k] || {}).c || 'var(--ac)'}"></i>`).join('') : '<i style="height:100%;background:var(--ac)"></i>';
      return `<button class="bcol${sel ? ' on' : ''}${b.current ? ' cur' : ''}" data-a="${o.act || 'pick'}" data-i="${i}"><span class="bv">${sel ? L.eur0(b.total) : ''}</span><span class="bc" style="height:${h}%">${inner}</span><span class="bl">${b.label}</span></button>`;
    }).join('')}</div>${base ? `<p class="barnote">Schaal begint bij ${L.eur0(base)} — hogere balk = meer uitgegeven</p>` : ''}`;
  };
  /* kaart van Nederland */
  const OUT = [[51.26, 3.38], [51.5, 3.45], [51.62, 3.85], [51.8, 4.05], [51.98, 4.1], [52.2, 4.38], [52.45, 4.55], [52.75, 4.65], [52.95, 4.74], [53.15, 5.1], [53.3, 5.6], [53.4, 6.2], [53.45, 6.85], [53.33, 7.2], [53.18, 7.18], [52.9, 7.06], [52.6, 7.05], [52.4, 7.04], [52.2, 6.95], [52.05, 6.78], [51.85, 6.42], [51.75, 6.15], [51.55, 6.05], [51.37, 6.17], [51.19, 5.99], [51.0, 5.87], [50.76, 6.02], [50.75, 5.7], [51.0, 5.75], [51.25, 5.55], [51.3, 5.1], [51.4, 4.95], [51.43, 4.55], [51.37, 4.25], [51.35, 3.9]];
  const IJM = [[52.35, 5.25], [52.62, 5.08], [52.9, 5.35], [52.78, 5.78], [52.55, 5.68], [52.45, 5.4]];
  L.mapNL = (pts, o) => {
    o = o || {}; const W = 300, H = 350; const X = lng => (lng - 3.2) / 4.1 * W, Y = lat => (53.7 - lat) / 3.0 * H;
    const poly = a => a.map(p => X(p[1]).toFixed(1) + ',' + Y(p[0]).toFixed(1)).join(' ');
    const g = {}; pts.forEach(p => { const k = p.c; (g[k] = g[k] || { c: k, lat: 0, lng: 0, n: 0, sum: 0 }); g[k].lat += p.lat; g[k].lng += p.lng; g[k].n++; g[k].sum += p.amount; });
    const cl = Object.values(g).filter(x => x.lng / x.n > 3.2 && x.lng / x.n < 7.4 && x.lat / x.n > 50.7).map(x => ({ c: x.c, lat: x.lat / x.n, lng: x.lng / x.n, n: x.n, sum: x.sum })); const mx = Math.max(1, ...cl.map(x => x.sum));
    const bub = cl.sort((a, b) => b.sum - a.sum).map((x, i) => `<g class="mb${o.sel === x.c ? ' on' : ''}" data-a="mapcity" data-id="${x.c}"><circle cx="${X(x.lng)}" cy="${Y(x.lat)}" r="${8 + Math.sqrt(x.sum / mx) * 26}" fill="var(--ac)" opacity=".22" style="animation-delay:${i * 70}ms"/><circle cx="${X(x.lng)}" cy="${Y(x.lat)}" r="${4 + Math.sqrt(x.sum / mx) * 8}" fill="var(--ac)" stroke="var(--bg)" stroke-width="2"/>${i < 4 ? `<text x="${X(x.lng) + 12}" y="${Y(x.lat) + 4}" class="mt">${x.c}</text>` : ''}</g>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="nlmap"><polygon points="${poly(OUT)}" class="land"/><polygon points="${poly(IJM)}" class="water"/>${bub}</svg>`;
  };

  /* ---------- toast ---------- */
  let toastT;
  L.toast = (msg, o) => {
    o = o || {}; const el = $('#toast'); el.innerHTML = `<span>${msg}</span>${o.undo ? '<button data-a="toastUndo">Ongedaan maken</button>' : ''}`; el._undo = o.undo; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), o.ms || 3200);
  };

  /* ---------- sheets (bottom sheets) ---------- */
  const stack = []; L.sheets = stack;
  L.openSheet = (render, o) => {
    o = o || {}; const root = $('#sheets'); const wrap = document.createElement('div'); wrap.className = 'sheetwrap';
    wrap.innerHTML = `<div class="scrim" data-a="closeSheet"></div><div class="sheet${o.full ? ' full' : ''}${o.cls ? ' ' + o.cls : ''}"><div class="grab" data-a="closeSheet"></div><div class="sbody"></div></div>`;
    root.appendChild(wrap); const s = { wrap, render, o, body: $('.sbody', wrap) }; stack.push(s); s.body.innerHTML = render(); requestAnimationFrame(() => wrap.classList.add('on'));
    try { history.pushState({ sheet: 1 }, ''); } catch (e) { } if (o.after) o.after(s.body); L.animateCounts(s.body); L.centerPicks(s.body); return s;
  };
  /* horizontale kiezers (dag van de maand): geselecteerde waarde in beeld */
  L.centerPicks = root => $$('.days', root).forEach(c => { const b = $('.on', c); if (b) c.scrollLeft = b.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2; });
  L.refreshSheet = () => { const s = stack[stack.length - 1]; if (!s) return; const sc = s.body.scrollTop; const xs = $$('.days', s.body).map(c => c.scrollLeft); s.body.innerHTML = s.render(); s.body.scrollTop = sc; const ds = $$('.days', s.body); if (ds.length && ds.length === xs.length) ds.forEach((c, i) => { c.scrollLeft = xs[i]; }); else L.centerPicks(s.body); if (s.o.after) s.o.after(s.body); };
  L.closeSheet = (silent) => {
    const s = stack.pop(); if (!s) return; s.wrap.classList.remove('on'); setTimeout(() => s.wrap.remove(), 320); if (s.o.onClose) s.o.onClose();
    if (!silent) { try { L._skipPop = true; history.back(); } catch (e) { } }
  };
  L.closeAllSheets = () => { while (stack.length) L.closeSheet(true); };

  /* ---------- confetti ---------- */
  L.confetti = (n) => {
    const cv = $('#confetti'); if (!cv) return; const ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight; const cols = ['#7C5CFF', '#FF5C8A', '#3DF2B0', '#FFB84D', '#34C7F2', '#C6FF3D'];
    const ps = Array.from({ length: n || 120 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * 0.55, vx: (Math.random() - .5) * 11, vy: -Math.random() * 14 - 4, s: 4 + Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)], r: Math.random() * 6, vr: (Math.random() - .5) * .4 }));
    let f = 0; (function tick() { ctx.clearRect(0, 0, cv.width, cv.height); ps.forEach(p => { p.vy += .36; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); ctx.restore(); }); if (++f < 120) requestAnimationFrame(tick); else ctx.clearRect(0, 0, cv.width, cv.height); })();
  };
})();
