/* Lumo — gebaren zoals in een native app: live paginaswipe met rubber-band en stipjes, pull-to-ask met weerstand en haptiek,
   sheets/push/toast/stories wegslepen (volgt de vinger 1-op-1, sluit op afstand óf snelheid, veert anders terug).
   Touch via touch-events (zodat we native scrollen kunnen overnemen), muis via pointer-events. Alleen transform/opacity. */
(function () {
  'use strict';
  const L = window.Lumo; const S = L.S; const A = L.A, U = L.U;
  const $ = (s, r) => (r || document).querySelector(s); const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const haptic = ms => { try { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; navigator.vibrate && navigator.vibrate(ms || 10); } catch (e) { } };
  const rubber = (d, lim) => (1 - 1 / (Math.abs(d) / lim * 0.55 + 1)) * lim * Math.sign(d); // iOS-achtige weerstand
  const SPRING = 'cubic-bezier(.2,.9,.25,1)';
  /* niet storen: horizontaal scrollbare onderdelen, sliders, grafieken met scrub, kaarten, invoervelden */
  const NOX = '.hscroll,.nudges,.chips.scroll,.bars,.mbars,.spark,.mrow2,.banks,.cgrid,.days,.smtrack,input,select,textarea,.lmap.real,[data-nogesture]';
  const NOY = 'input[type=range],.lmap.real,.spark,[data-nogesture]';
  L.gest = { active: null, suppressClick: 0 };

  /* ---------- tracker: één bron voor touch + muis ---------- */
  function velocity(h) { const n = h.length; if (n < 2) return { x: 0, y: 0 }; const a = h[n - 1]; let b = h[0]; for (let i = n - 2; i >= 0; i--) { if (a.t - h[i].t > 90) { b = h[i]; break; } b = h[i]; } const dt = Math.max(1, a.t - b.t); return { x: (a.x - b.x) / dt, y: (a.y - b.y) / dt }; }
  function tracker(root, pick) {
    let g = null; // { h: handler, s, last, hist }
    const P = (x, y, t) => ({ x, y, t: t || performance.now() });
    const begin = (p, target, e, kind) => { const h = pick(target, p, kind); if (!h) return; g = { h, s: p, last: p, hist: [p], kind, moved: false }; h.start && h.start(g, e); };
    const step = (p, e) => { if (!g) return; g.last = p; g.hist.push(p); if (g.hist.length > 8) g.hist.shift(); g.dx = p.x - g.s.x; g.dy = p.y - g.s.y; if (Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8) g.moved = true; const used = g.h.move(g, e); if (used && e.cancelable) e.preventDefault(); };
    const finish = cancel => { if (!g) return; const v = velocity(g.hist); const used = g.h.end(g, v, cancel); if (used || (g.moved && g.kind === 'mouse' && g.h.dragging)) L.gest.suppressClick = performance.now() + 350; g = null; };
    root.addEventListener('touchstart', e => { if (e.touches.length > 1) { finish(true); return; } const t = e.touches[0]; begin(P(t.clientX, t.clientY), e.target, e, 'touch'); }, { passive: true });
    root.addEventListener('touchmove', e => { if (!g) return; if (e.touches.length > 1) { finish(true); return; } const t = e.touches[0]; step(P(t.clientX, t.clientY), e); }, { passive: false });
    root.addEventListener('touchend', () => finish(false)); root.addEventListener('touchcancel', () => finish(true));
    root.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; begin(P(e.clientX, e.clientY), e.target, e, 'mouse'); });
    window.addEventListener('pointermove', e => { if (g && g.kind === 'mouse') { step(P(e.clientX, e.clientY), e); if (g && g.h.dragging) e.preventDefault(); } });
    window.addEventListener('pointerup', e => { if (g && g.kind === 'mouse') finish(false); });
    window.addEventListener('blur', () => finish(true));
  }
  /* klik na een sleepbeweging onderdrukken (muis) */
  document.addEventListener('click', e => { if (performance.now() < L.gest.suppressClick) { e.stopPropagation(); e.preventDefault(); L.gest.suppressClick = 0; } }, true);

  /* ================================================================
     1. Paginaswipe (live, rubber-band, richting) + 2. pull-to-ask
     ================================================================ */
  let dots, hint;
  function pagerUI() {
    const ph = $('#phone'); if (!ph) return;
    dots = document.createElement('div'); dots.id = 'pdots'; dots.setAttribute('aria-hidden', 'true'); ph.appendChild(dots);
    hint = document.createElement('div'); hint.id = 'edgehint'; hint.setAttribute('aria-hidden', 'true'); ph.appendChild(hint);
  }
  const LABEL = { bank: 'Bank', home: 'Lumo', spend: 'Uitgaven', upcoming: 'Agenda', goals: 'Potjes', discover: 'Ontdek', wealth: 'Vermogen', more: 'Meer', help: 'Hulp', biz: 'Zaak', care: 'Zorg' };
  const lbl = r => ((L.shell && L.shell().find(t => t[0] === r)) || [])[1] || LABEL[r] || r;
  L.pagerDots = function () {
    if (!dots || !S.cfg) return; const o = L.pager(); const i = o.indexOf(S.route);
    if (i < 0) { dots.classList.remove('on'); dots.innerHTML = ''; return; }
    dots.innerHTML = o.map((r, k) => `<i class="${k === i ? 'on' : ''}" title="${lbl(r)}"></i>`).join(''); dots.classList.add('on');
    dots.classList.add('flash'); clearTimeout(dots._t); dots._t = setTimeout(() => dots.classList.remove('flash'), 1400);
  };
  const viewH = {
    start(g) { g.v = $('#view'); g.pull = $('#pull'); g.mode = null; g.noX = !!g.target0 && !!g.target0.closest(NOX); g.noY = !!g.target0 && !!g.target0.closest(NOY); },
    move(g, e) {
      const v = g.v;
      if (!g.mode) {
        if (Math.abs(g.dx) < 10 && Math.abs(g.dy) < 10) return false;
        if (Math.abs(g.dx) > Math.abs(g.dy) * 1.2 && !g.noX) g.mode = 'x';
        else if (g.dy > 0 && Math.abs(g.dy) > Math.abs(g.dx) && v.scrollTop <= 0 && !g.noY) g.mode = 'pull';
        else { g.mode = 'none'; return false; }
        this.dragging = true; v.style.transition = 'none'; v.style.willChange = 'transform'; g.s = { x: g.last.x, y: g.last.y, t: g.last.t }; g.dx = 0; g.dy = 0;
        if (g.mode === 'x') { const o = L.pager(); g.idx = o.indexOf(S.route); g.order = o; dots && dots.classList.add('drag'); }
        if (g.mode === 'pull') { g.pull.classList.add('show'); g.ready = false; }
      }
      if (g.mode === 'x') {
        const W = v.clientWidth; const next = g.order[g.idx + (g.dx < 0 ? 1 : -1)]; const edge = g.idx < 0 || !next;
        const x = edge ? rubber(g.dx, W * 0.22) : g.dx; g.tx = x;
        v.style.transform = `translate3d(${x}px,0,0)`; v.style.opacity = String(1 - Math.min(0.25, Math.abs(x) / W * 0.4));
        if (hint) { hint.textContent = next ? (g.dx < 0 ? '' : '‹ ') + lbl(next) + (g.dx < 0 ? ' ›' : '') : ''; hint.className = next ? (g.dx < 0 ? 'r' : 'l') : ''; hint.style.opacity = next ? String(Math.min(1, Math.abs(g.dx) / 90)) : '0'; }
        return true;
      }
      if (g.mode === 'pull') {
        const TH = 92; const d0 = Math.max(0, g.dy) * 0.55; const p = d0 < 110 ? d0 : 110 + rubber(d0 - 110, 70); v.style.transform = `translate3d(0,${p}px,0)`;
        const k = Math.min(1, p / TH); g.pull.style.setProperty('--k', k.toFixed(3)); g.pull.style.opacity = String(Math.min(1, p / 40));
        const ready = p >= TH; if (ready !== g.ready) { g.ready = ready; g.pull.classList.toggle('ready', ready); g.pull.querySelector('b').textContent = ready ? 'Laat los voor je vragen' : 'Sleep door voor Vraag Lumo'; if (ready) haptic(12); }
        return true;
      }
      return false;
    },
    end(g, vel, cancel) {
      const v = g.v; this.dragging = false; if (!g.mode || g.mode === 'none') return false;
      const back = () => { v.style.transition = RM() ? 'none' : `transform .45s ${SPRING}, opacity .3s`; v.style.transform = ''; v.style.opacity = ''; setTimeout(() => { v.style.willChange = ''; v.style.transition = ''; }, 460); };
      if (hint) hint.style.opacity = '0'; dots && dots.classList.remove('drag');
      if (g.mode === 'x') {
        const W = v.clientWidth; const dir = g.dx < 0 ? 1 : -1; const next = g.order[g.idx + dir];
        const go = !cancel && next && (Math.abs(g.dx) > W * 0.28 || (Math.abs(vel.x) > 0.45 && Math.sign(vel.x) === -dir && Math.abs(g.dx) > 24));
        if (go) {
          v.style.transition = RM() ? 'none' : 'transform .17s ease-in, opacity .17s ease-in'; v.style.transform = `translate3d(${-dir * W * 0.5}px,0,0)`; v.style.opacity = '0';
          setTimeout(() => { v.style.transition = 'none'; v.style.transform = ''; v.style.opacity = ''; v.style.willChange = ''; haptic(8); L.go(next, { dir: dir > 0 ? 'l' : 'r' }); requestAnimationFrame(() => { v.style.transition = ''; }); }, RM() ? 0 : 160);
        } else back();
        return true;
      }
      if (g.mode === 'pull') {
        const go = !cancel && g.ready; g.pull.classList.remove('ready'); back();
        setTimeout(() => { g.pull.classList.remove('show'); g.pull.style.opacity = ''; g.pull.style.setProperty('--k', 0); }, go ? 260 : 380);
        if (go) { g.pull.classList.add('go'); setTimeout(() => g.pull.classList.remove('go'), 500); A.ask(); }
        return true;
      }
      return false;
    }
  };

  /* ================================================================
     3. Sheets wegslepen (ook Vraag Lumo, persona-wissel, details)
     ================================================================ */
  const sheetH = {
    start(g) { g.wrap = g.target0.closest('.sheetwrap'); g.sheet = $('.sheet', g.wrap); g.body = $('.sbody', g.wrap); g.scrim = $('.scrim', g.wrap); g.onGrab = !!g.target0.closest('.grab'); g.no = !g.onGrab && !!g.target0.closest(NOY + ',.days,.chips.scroll,.mrow2,.hscroll,.levers input'); g.mode = null; g.base = 0; },
    move(g) {
      if (g.no) return false;
      if (!g.mode) {
        if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) return false;
        if (Math.abs(g.dx) > Math.abs(g.dy)) { g.mode = 'none'; return false; }
        const atTop = !g.body || g.body.scrollTop <= 0;
        if (g.dy > 0 && (atTop || g.onGrab)) { g.mode = 'drag'; } else { g.mode = 'scroll'; return false; }
        this.dragging = true; g.s = { x: g.last.x, y: g.last.y, t: g.last.t }; g.dy = 0; g.sheet.style.transition = 'none'; g.scrim.style.transition = 'none'; g.sheet.style.willChange = 'transform'; g.h0 = g.sheet.offsetHeight;
      }
      if (g.mode === 'scroll') { // terug naar boven gescrold en verder naar beneden? → alsnog slepen
        if (g.body && g.body.scrollTop <= 0 && g.last.y > g.hist[g.hist.length - 2].y + 1) { g.mode = null; g.s = { x: g.last.x, y: g.last.y, t: g.last.t }; g.dx = g.dy = 0; }
        return false;
      }
      if (g.mode !== 'drag') return false;
      const y = g.dy >= 0 ? g.dy : rubber(g.dy, 40); g.y = y;
      g.sheet.style.transform = `translate3d(0,${y}px,0)`; g.scrim.style.opacity = String(Math.max(0, 1 - Math.max(0, y) / (g.h0 * 0.9)));
      return true;
    },
    end(g, vel, cancel) {
      this.dragging = false; if (g.mode !== 'drag') return false;
      const close = !cancel && (g.y > g.h0 * 0.3 || (vel.y > 0.55 && g.y > 20));
      const sh = g.sheet, sc = g.scrim;
      sh.style.transition = RM() ? 'none' : `transform ${close ? '.26s cubic-bezier(.3,.6,.4,1)' : '.42s ' + SPRING}`; sc.style.transition = RM() ? 'none' : 'opacity .26s';
      if (close) {
        sh.style.transform = 'translate3d(0,105%,0)'; sc.style.opacity = '0'; haptic(6);
        const idx = L.sheets.findIndex(s => s.wrap === g.wrap); setTimeout(() => { if (idx >= 0 && L.sheets[idx]) { while (L.sheets.length > idx + 1) L.closeSheet(true); L.closeSheet(); } }, RM() ? 0 : 200);
      } else { sh.style.transform = ''; sc.style.opacity = ''; setTimeout(() => { sh.style.transition = ''; sc.style.transition = ''; sh.style.willChange = ''; }, 440); }
      return true;
    }
  };

  /* ================================================================
     4. Push omhoog wegvegen · toast opzij wegvegen
     ================================================================ */
  const pushH = {
    start(g) { g.el = $('#push'); clearTimeout(g.el._t); g.mode = null; },
    move(g) {
      if (!g.mode) { if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) return false; g.mode = Math.abs(g.dy) >= Math.abs(g.dx) ? 'y' : 'none'; if (g.mode === 'y') { this.dragging = true; g.el.style.transition = 'none'; } }
      if (g.mode !== 'y') return false; const y = g.dy < 0 ? g.dy : rubber(g.dy, 30); g.y = y; g.el.style.transform = `translate3d(0,${y}px,0)`; g.el.style.opacity = String(1 - Math.min(0.6, Math.max(0, -y) / 220)); return true;
    },
    end(g, vel, cancel) {
      const el = g.el; this.dragging = false; const autohide = () => { el._t = setTimeout(() => el.classList.remove('on'), 6000); };
      if (g.mode !== 'y') { autohide(); return false; }
      const close = !cancel && (g.y < -50 || vel.y < -0.45);
      el.style.transition = RM() ? 'none' : `transform ${close ? '.22s ease-in' : '.4s ' + SPRING}, opacity .22s`;
      if (close) { el.style.transform = 'translate3d(0,-160%,0)'; el.style.opacity = '0'; setTimeout(() => { el.classList.remove('on'); el.style.transition = 'none'; el.style.transform = ''; el.style.opacity = ''; requestAnimationFrame(() => { el.style.transition = ''; }); }, 230); }
      else { el.style.transform = ''; el.style.opacity = ''; setTimeout(() => { el.style.transition = ''; }, 400); autohide(); }
      return true;
    }
  };
  const toastH = {
    start(g) { g.el = $('#toast'); g.mode = null; },
    move(g) {
      if (!g.mode) { if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) return false; g.mode = Math.abs(g.dx) > Math.abs(g.dy) ? 'x' : 'none'; if (g.mode === 'x') { this.dragging = true; g.el.style.transition = 'none'; } }
      if (g.mode !== 'x') return false; g.el.style.transform = `translate3d(${g.dx}px,0,0)`; g.el.style.opacity = String(1 - Math.min(0.8, Math.abs(g.dx) / 260)); return true;
    },
    end(g, vel, cancel) {
      const el = g.el; this.dragging = false; if (g.mode !== 'x') return false; const close = !cancel && (Math.abs(g.dx) > 90 || Math.abs(vel.x) > 0.5);
      el.style.transition = RM() ? 'none' : '.28s ' + SPRING;
      if (close) { el.style.transform = `translate3d(${Math.sign(g.dx || vel.x) * 130}%,0,0)`; el.style.opacity = '0'; setTimeout(() => { el.classList.remove('on'); el.style.transition = 'none'; el.style.transform = ''; el.style.opacity = ''; requestAnimationFrame(() => { el.style.transition = ''; }); }, 280); }
      else { el.style.transform = ''; el.style.opacity = ''; setTimeout(() => { el.style.transition = ''; }, 300); }
      return true;
    }
  };

  /* ================================================================
     5. Wrapped: omlaag = sluiten, links/rechts = vorige/volgende, vasthouden = pauze
     ================================================================ */
  const storyH = {
    start(g) { g.el = $('#story'); g.mode = null; g.onBtn = !!g.target0.closest('.btn,.sx'); g.hold = setTimeout(() => { if (!g.mode) { g.mode = 'hold'; L.storyPause && L.storyPause(true); } }, 220); },
    move(g) {
      if (g.mode === 'hold') return true;
      if (!g.mode) { if (Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8) return false; clearTimeout(g.hold); g.mode = g.dy > 0 && Math.abs(g.dy) > Math.abs(g.dx) ? 'y' : Math.abs(g.dx) > Math.abs(g.dy) ? 'x' : 'none'; if (g.mode !== 'none') { this.dragging = true; g.el.style.transition = 'none'; L.storyPause && L.storyPause(true); } }
      if (g.mode === 'y') { const y = Math.max(0, g.dy); g.el.style.transform = `translate3d(0,${y}px,0) scale(${1 - Math.min(0.12, y / 2200)})`; g.el.style.borderRadius = Math.min(28, y / 6) + 'px'; g.el.style.opacity = String(1 - Math.min(0.5, y / 700)); return true; }
      if (g.mode === 'x') { g.el.querySelector('.sslide').style.transform = `translate3d(${g.dx * 0.5}px,0,0)`; return true; }
      return false;
    },
    end(g, vel, cancel) {
      clearTimeout(g.hold); const el = g.el; this.dragging = false;
      if (g.mode === 'hold') { L.storyPause && L.storyPause(false); return true; } // vasthouden: niet ook nog "tikken"
      if (g.mode === 'y') {
        const close = !cancel && (g.dy > 120 || vel.y > 0.6);
        if (close) { el.style.transition = RM() ? 'none' : 'transform .25s ease-in, opacity .25s'; el.style.transform = 'translate3d(0,100%,0) scale(.9)'; el.style.opacity = '0'; setTimeout(() => A.storyClose(), RM() ? 0 : 240); }
        else { el.style.transition = `transform .4s ${SPRING}, opacity .3s, border-radius .3s`; el.style.transform = ''; el.style.opacity = ''; el.style.borderRadius = ''; L.storyPause && L.storyPause(false); }
        return true;
      }
      if (g.mode === 'x') { const s = el.querySelector('.sslide'); s.style.transition = `transform .3s ${SPRING}`; s.style.transform = ''; if (!cancel && (Math.abs(g.dx) > 60 || Math.abs(vel.x) > 0.4)) (g.dx < 0 ? A.storyNext : A.storyPrev)(); else L.storyPause && L.storyPause(false); return true; }
      return false;
    }
  };

  /* onboarding: wegslepen als er al een persona actief is */
  const onbH = {
    start(g) { g.el = $('#onb'); g.mode = null; },
    move(g) { if (!S.cfg) return false; if (!g.mode) { if (Math.abs(g.dy) < 8) return false; g.mode = g.dy > 0 && g.el.scrollTop <= 0 ? 'y' : 'none'; if (g.mode === 'y') { this.dragging = true; g.el.style.transition = 'none'; } } if (g.mode !== 'y') return false; g.el.style.transform = `translate3d(0,${Math.max(0, g.dy)}px,0)`; return true; },
    end(g, vel) { this.dragging = false; if (g.mode !== 'y') return false; const el = g.el; const close = g.dy > 140 || vel.y > 0.6; el.style.transition = '.3s ' + SPRING; el.style.transform = close ? 'translate3d(0,100%,0)' : ''; if (close) setTimeout(() => { el.classList.remove('on'); el.style.transform = ''; el.style.transition = ''; }, 300); return true; }
  };

  function pick(target, p, kind) {
    if (!S.cfg && !target.closest('#onb')) return null;
    let h = null;
    if (target.closest('#story')) h = storyH;
    else if (target.closest('#push.on')) h = pushH;
    else if (target.closest('#toast.on')) h = toastH;
    else if (target.closest('.sheetwrap.on')) h = sheetH;
    else if (target.closest('#onb.on')) h = onbH;
    else if (target.closest('#view') && !L.sheets.length) h = viewH;
    if (!h) return null;
    if (kind === 'mouse' && target.closest('button,a,input,select,textarea,label') && h !== sheetH && h !== pushH && h !== toastH) { /* muis: knoppen blijven klikbaar; slepen start pas na beweging */ }
    const o = Object.create(h); o.dragging = false; L.gest.active = o;
    const wrap = { start: (g, e) => { g.target0 = target; o.start(g, e); }, move: (g, e) => o.move(g, e), end: (g, v, c) => { const r = o.end(g, v, c); L.gest.active = null; return r; } };
    Object.defineProperty(wrap, 'dragging', { get: () => o.dragging });
    return wrap;
  }

  function init() {
    const ph = $('#phone'); if (!ph) return; pagerUI(); tracker(ph, pick);
    // muis: geen tekstselectie tijdens slepen
    ph.addEventListener('dragstart', e => e.preventDefault());
    document.addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '') || L.sheets.length || $('#story')) return; if (e.key === 'ArrowRight') L.swipe(1); if (e.key === 'ArrowLeft') L.swipe(-1); if (e.key === 'ArrowDown' && $('#view').scrollTop <= 0 && e.altKey) A.ask(); });
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', init); else init();
})();
