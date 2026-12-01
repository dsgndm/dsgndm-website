(function(){"use strict";const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
  (function figHero(){
    const hero = document.querySelector('.hero-fx');
    if (!hero) return;
    const win = hero.querySelector('.fig-win'), canvas = hero.querySelector('.fig-canvas');
    if (!win || !canvas) return;
    const $ = (s, r) => (r || hero).querySelector(s);
    const els = {}; canvas.querySelectorAll('[data-el]').forEach(e => els[e.dataset.el] = e);
    const rows = {}; win.querySelectorAll('.fig-layer').forEach(r => rows[r.dataset.l] = r);
    const tools = {}; win.querySelectorAll('.fig-tool').forEach(t => tools[t.dataset.tool] = t);
    const eps = { card: $('.fig-ep[data-ep="card"]', canvas), logo: $('.fig-ep[data-ep="logo"]', canvas), ds: $('.fig-ep[data-ep="ds"]', canvas) };
    const marq = $('.fig-marq', canvas), sel = $('.fig-sel', canvas), ms = $('.fig-ms', canvas), chip = $('.fig-chip', canvas);
    const pin = $('.fig-pin', canvas), pinTxt = pin.querySelector('span'), menu = $('.fig-menu');
    const name = $('.hero-name'), nameSel = $('.hero-sel');
    const msgs = [...hero.querySelectorAll('.fig-msgs li')].map(li => li.textContent.trim());
    const all = { me: $('.fig-cursor.me'), cr: $('.fig-cursor.cr'), de: $('.fig-cursor.de'), sy: $('.fig-cursor.sy'), em: $('.fig-cursor.em') };
    const avail = Object.keys(all).filter(k => getComputedStyle(all[k]).display !== 'none');
    const fb = { cr: 'sy', em: 'de' };
    const C = {}; Object.keys(all).forEach(k => { C[k] = avail.includes(k) ? all[k] : all[fb[k]]; });
    Object.values(all).forEach(c => { c._n = 0; c._q = Promise.resolve(); c._p = { x: hero.clientWidth + 30, y: 80 + Math.random() * 300 }; c.style.transform = `translate(${c._p.x}px,${c._p.y}px)`; });
    const rnd = (a, b) => a + Math.random() * (b - a);
    const wait = ms => new Promise(r => setTimeout(r, ms * .72));
    const frame = () => new Promise(r => requestAnimationFrame(r));
    let live = true; new IntersectionObserver(e => { live = e[0].isIntersecting; }).observe(hero);
    const gate = async () => { while (!live || document.hidden) await wait(300); };
    const R = el => { const r = el.getBoundingClientRect(), h = hero.getBoundingClientRect(); return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height }; };
    const P = (el, fx, fy) => { const r = R(el); return { x: r.x + r.w * fx, y: r.y + r.h * fy }; };
    const CR = () => { const r = canvas.getBoundingClientRect(), h = hero.getBoundingClientRect(); return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height }; };
    const setTool = t => Object.keys(tools).forEach(k => tools[k].classList.toggle('on', k === t));
    const hl = id => { Object.values(rows).forEach(r => r.classList.remove('on')); if (id && rows[id]) rows[id].classList.add('on'); };

    /* queue per cursor so two tasks never fight over one pointer */
    function run(c, fn) { c._n++; const p = c._q.then(fn); c._q = p.catch(() => {}).then(() => { c._n--; }); return p; }
    const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;   /* ease-in-out: slow start, fast middle, soft landing */
    async function go(c, to, ms) {
      const from = c._p, dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy);
      ms = Math.max(480, Math.min(ms * (.5 + d / 520), 2800));
      const bend = (Math.random() < .5 ? -1 : 1) * Math.min(70, d * .2), cx = (from.x + to.x) / 2 - dy / (d || 1) * bend, cy = (from.y + to.y) / 2 + dx / (d || 1) * bend;
      c.style.opacity = 1; c._moving = true;
      const t0 = performance.now();
      await new Promise(res => { (function f(now) {
        const k = Math.min(1, (now - t0) / ms), e = ease(k), u = 1 - e;
        const x = u * u * from.x + 2 * u * e * cx + e * e * to.x, y = u * u * from.y + 2 * u * e * cy + e * e * to.y;
        c.style.transform = `translate(${x}px,${y}px)`;
        if (k < 1) requestAnimationFrame(f); else res(); })(t0); });
      c._p = to; c._moving = false;
    }
    const click = async c => { c.classList.remove('down'); void c.offsetWidth; c.classList.add('down'); await wait(170); };
    const live_pos = c => { const r = c.getBoundingClientRect(), h = hero.getBoundingClientRect(); return { x: r.left - h.left, y: r.top - h.top }; };
    function raf(fn) { let on = true; (function f() { if (!on) return; fn(); requestAnimationFrame(f); })(); return () => { on = false; }; }
    const toCanvas = p => { const c = CR(); return { x: p.x - c.x, y: p.y - c.y }; };
    function setBox(box, ax, ay, bx, by) { const a = toCanvas({ x: Math.min(ax, bx), y: Math.min(ay, by) }); Object.assign(box.style, { left: a.x + 'px', top: a.y + 'px', width: Math.abs(bx - ax) + 'px', height: Math.abs(by - ay) + 'px' }); }
    const emPx = () => parseFloat(getComputedStyle(els.card).fontSize);
    const dpx = n => Math.round(n / emPx() * 8);

    /* ---------- create an element on the canvas: drag a marquee, then it appears ---------- */
    async function reveal(id, c) {
      const el = els[id], row = rows[id];
      el.classList.add('in'); if (row) { row.classList.add('in'); hl(id); setTimeout(() => { if (row.classList.contains('on')) row.classList.remove('on'); }, 1100); }
      const tx = el.classList.contains('tx') ? el : (['title', 'desc', 'head'].includes(id) ? el.querySelector('.tx') : null);
      if (tx && !tx.classList.contains('typed')) {
        const n = tx.textContent.length;
        const a = tx.animate([{ clipPath: 'inset(-3px 100% -3px 0)' }, { clipPath: 'inset(-3px 0% -3px 0)' }], { duration: Math.min(1000, 150 + n * 30), easing: `steps(${Math.max(5, n)})`, fill: 'both' });
        await a.finished.catch(() => {}); tx.classList.add('typed'); a.cancel();
      }
    }
    function draw(c, id, o = {}) {
      return run(c, async () => {
        const el = els[id], r = R(el);
        if (o.tool && c === C.me) setTool(o.tool);
        await go(c, { x: r.x - 4, y: r.y - 4 }, rnd(550, 800));
        marq.style.setProperty('--mc', getComputedStyle(c).getPropertyValue('--c')); marq.style.opacity = 1;
        const ax = r.x - 4, ay = r.y - 4; setBox(marq, ax, ay, ax, ay);
        await click(c);
        const stop = raf(() => { const p = live_pos(c); setBox(marq, ax, ay, p.x, p.y); marq.querySelector('.fig-size').textContent = `${dpx(Math.abs(p.x - ax))} × ${dpx(Math.abs(p.y - ay))}`; });
        await go(c, { x: r.x + r.w, y: r.y + r.h }, rnd(380, 520)); stop();
        marq.style.opacity = 0;
        await reveal(id, c);
      });
    }
    function chipAt(txt, p) { const q = toCanvas(p); chip.textContent = txt; chip.style.left = q.x + 'px'; chip.style.top = q.y + 'px'; chip.style.opacity = 1; }
    const noChip = () => { chip.style.opacity = 0; };
    function measure(c, a, b, label) {
      return run(c, async () => {
        const ra = R(els[a]), rb = R(els[b]);
        await go(c, { x: ra.x + ra.w + 14, y: (ra.y + ra.h + rb.y) / 2 }, rnd(800, 1100));
        const gap = rb.y - (ra.y + ra.h), q = toCanvas({ x: ra.x, y: ra.y + ra.h });
        Object.assign(ms.style, { left: q.x + 'px', top: q.y + 'px', width: ra.w + 'px', height: Math.max(6, gap) + 'px', opacity: 1 });
        ms.querySelector('b').textContent = dpx(gap); await wait(800); ms.style.opacity = 0;
      });
    }
    function selectEl(c, id, txt) {
      return run(c, async () => {
        const r = R(els[id]); await go(c, { x: r.x + r.w * .5, y: r.y + r.h * .5 }, rnd(600, 900)); await click(c);
        const q = toCanvas(r); Object.assign(sel.style, { left: q.x + 'px', top: q.y + 'px', width: r.w + 'px', height: r.h + 'px', opacity: 1 });
        sel.querySelector('.fig-size').textContent = txt || `${dpx(r.w)} × ${dpx(r.h)}`; hl(id); await wait(700); sel.style.opacity = 0; hl(null);
      });
    }
    function comment(c, id) {
      return run(c, async () => {
        const r = R(els[id]), cv = CR();
        await go(c, { x: r.x + r.w * .85, y: r.y + r.h * .4 }, rnd(900, 1200)); setTool('comment'); await click(c);
        pinTxt.textContent = msgs[Math.floor(Math.random() * msgs.length)] || '';
        pin.style.left = r.x - cv.x + r.w * .85 + 'px'; pin.style.top = r.y - cv.y + r.h * .4 + 'px'; pin.classList.add('on');
        await wait(1200); pin.classList.remove('on'); setTool('move');
      });
    }
    async function makeComponent(id, host, label) {
      await run(C.me, async () => {
        setTool('move'); const rr = rows[id]; await go(C.me, rr.getBoundingClientRect().width ? P(rr, .55, .5) : P(host, .5, .1), 1200); await click(C.me);
        menu.querySelector('span').textContent = label || 'Create component'; const p = C.me._p; menu.style.transform = `translate(${p.x + 12}px,${p.y + 14}px)`; menu.style.opacity = 1; await wait(900); await click(C.me);
        menu.style.opacity = 0; host.classList.add('is-comp'); rr.classList.add('comp'); rr.querySelector('svg').outerHTML = diamond;
        await wait(500);
      });
    }

    /* ---------- ambient wandering so every cursor is always alive ---------- */
    async function wander(c) {
      while (true) {
        await gate();
        if (c._n === 0 && c.style.opacity === '1') {
          const cv = CR(); const to = { x: cv.x + rnd(.12, .9) * cv.w, y: cv.y + rnd(.12, .9) * cv.h };
          await run(c, () => go(c, to, rnd(800, 1500)));
        }
        await wait(rnd(250, 800));
      }
    }
    const enter = (keys) => Promise.all(keys.map(async (k, i) => { const cv = CR(); const c = C[k]; await wait(i * 180); if (c.style.opacity !== '1') { c._p = { x: cv.x + cv.w + 40, y: cv.y + rnd(20, cv.h - 20) }; c.style.transform = `translate(${c._p.x}px,${c._p.y}px)`; } await run(c, () => go(c, { x: cv.x + rnd(.15, .85) * cv.w, y: cv.y + rnd(.15, .85) * cv.h }, rnd(800, 1300))); }));

    /* ---------- episodes ---------- */
    const diamond = '<svg viewBox="0 0 12 12" fill="none"><path d="M6 1l5 5-5 5-5-5z" fill="currentColor"/></svg>';
    const origIcons = {}; Object.keys(rows).forEach(k => { origIcons[k] = rows[k].querySelector('svg').outerHTML; });
    const resetAll = async () => {
      Object.values(eps).forEach(e => e.classList.remove('show'));
      await wait(550);
      canvas.querySelectorAll('.in,.typed,.is-comp,.filled').forEach(e => e.classList.remove('in', 'typed', 'is-comp', 'filled'));
      Object.values(rows).forEach(r => r.classList.remove('in', 'on', 'comp'));
      Object.keys(rows).forEach(k => { rows[k].querySelector('svg').outerHTML = origIcons[k]; });
      eps.card.classList.remove('guides'); canvas.querySelectorAll('.lg-s').forEach(p => { p.style.strokeDasharray = ''; });
      canvas.querySelector('.fig-nodes').innerHTML = ''; hl(null); setTool('move');
      [sel, ms, marq, chip].forEach(e => { e.style.opacity = 0; });
    };
    async function epCard() {
      await resetAll(); eps.card.classList.add('show');
      await enter(['me', 'cr', 'de', 'sy', 'em']);
      await draw(C.me, 'card', { tool: 'frame' });
      eps.card.classList.add('guides'); chipAt('Auto layout · 16', P(els.card, .62, -.02)); await wait(700); noChip();
      const pBody = draw(C.sy, 'body'), pImg = draw(C.cr, 'img');
      await pBody;
      const pText = draw(C.de, 'title').then(() => draw(C.de, 'desc'));
      const pBadge = draw(C.sy, 'skills');
      const pBtn = draw(C.em, 'btn').then(() => draw(C.em, 'blabel'));
      await Promise.all([pImg, pText, pBadge, pBtn]);
      await draw(C.cr, 'bicon');
      await makeComponent('card', els.card);
      eps.card.classList.remove('guides');
      await Promise.all([measure(C.de, 'title', 'desc'), selectEl(C.sy, 'body', 'Auto layout ↓ · 8'), comment(C.em, 'btn')]);
      await wait(rnd(800, 1300));
    }
    async function trace(c, path, stroke, from, to, ms, nodes) {
      const L = path.getTotalLength(), ptAt = f => { const q = path.getPointAtLength(f * L), m = path.getScreenCTM(), s = new DOMPoint(q.x, q.y).matrixTransform(m), h = hero.getBoundingClientRect(); return { x: s.x - h.left, y: s.y - h.top }; };
      await go(c, ptAt(from), 800);
      stroke.style.setProperty('--sc', getComputedStyle(c).getPropertyValue('--c')); stroke.style.strokeDashoffset = -from * 1000;
      const t0 = performance.now(); let made = 0;
      await new Promise(res => { (function f(now) {
        const k = Math.min(1, (now - t0) / ms), e = ease(k), fr = from + (to - from) * e, p = ptAt(fr);
        stroke.style.strokeDasharray = `${(fr - from) * 1000} 4000`; c._p = p; c.style.transform = `translate(${p.x}px,${p.y}px)`;
        while (made < Math.floor(e * 7)) { made++; const q = toCanvas(ptAt(from + (to - from) * made / 7)); const n = document.createElement('i'); n.style.left = q.x + 'px'; n.style.top = q.y + 'px'; nodesBox.appendChild(n); }
        if (k < 1) requestAnimationFrame(f); else res(); })(performance.now()); });
    }
    const nodesBox = canvas.querySelector('.fig-nodes');
    async function epLogo() {
      await resetAll(); eps.logo.classList.add('show');
      await enter(['me', 'cr', 'de', 'sy', 'em']);
      await draw(C.me, 'lg', { tool: 'pen' });
      const wrap = els.lg, svg = wrap.querySelector('svg'); const strokes = [...svg.querySelectorAll('.lg-s')];
      const pathOf = i => svg.querySelectorAll('.lg-fill')[i];
      const ord = [C.cr, C.de, C.sy, C.em], idx = [0, 1, 2, 3];
      rows.lgA.classList.add('in'); rows.lgB.classList.add('in'); hl('lgA');
      const base = canvas.querySelector('.fig-ep[data-ep="logo"]');
      await Promise.all(strokes.map((st, k) => { const pi = +st.dataset.i, h = +st.dataset.h; return run(ord[k], () => trace(ord[k], pathOf(pi), st, h ? .5 : 0, h ? 1 : .5, rnd(2400, 3200))); }));
      hl(null); await wait(1100);
      await run(C.me, async () => { setTool('move'); await go(C.me, P(rows.lgC, .5, .5), 1000); await click(C.me); rows.lgC.classList.add('in'); hl('lgC'); wrap.classList.add('filled'); });
      await wait(900); await makeComponent('lg', wrap);
      await wait(rnd(1100, 1600));
    }
    async function epDS() {
      await resetAll(); eps.ds.classList.add('show');
      await enter(['me', 'cr', 'de', 'sy', 'em']);
      await draw(C.me, 'ds', { tool: 'frame' });
      const pHead = draw(C.me, 'head').then(() => draw(C.me, 'mark', { tool: 'pen' }));
      const pCol = draw(C.cr, 'colors').then(() => Promise.all([draw(C.cr, 'cVolt').then(() => draw(C.cr, 'cPaper')), draw(C.sy, 'cInk').then(() => draw(C.sy, 'cMuted')), draw(C.em, 'cLine')]));
      const pTy = draw(C.de, 'type').then(() => draw(C.de, 'tDisplay')).then(() => draw(C.de, 'tMono'));
      const pSp = draw(C.em, 'space').then(() => draw(C.em, 'sp'));
      await Promise.all([pHead, pCol, pTy, pSp]);
      await makeComponent('ds', els.ds, 'Publish library');
      await Promise.all([selectEl(C.sy, 'colors', 'Color styles · 5'), comment(C.em, 'sp')]);
      await wait(rnd(800, 1300));
    }
    async function interlude() {
      await run(C.me, async () => { setTool('text'); await go(C.me, P(name, rnd(.35, .6), .5), rnd(1100, 1500)); await click(C.me); nameSel.classList.add('in'); await wait(1000); nameSel.classList.remove('in'); setTool('move'); });
    }

    /* ---------- boot ---------- */
    const qep = new URLSearchParams(location.search).get('ep');
    if (reduceMotion) {
      Object.values(els).forEach(e => e.classList.add('in', 'typed')); Object.values(rows).forEach(r => { if (r.dataset.ep === 'card') r.classList.add('in'); });
      els.card.classList.add('is-comp'); eps.card.classList.add('show');
      const pos = { me: 'card', cr: 'img', de: 'title', sy: 'body', em: 'btn' };
      Object.keys(pos).forEach(k => { const p = P(els[pos[k]], .6, .6); all[k]._p = p; all[k].style.transform = `translate(${p.x}px,${p.y}px)`; all[k].style.opacity = 1; });
      return;
    }
    Object.keys(all).forEach(k => { if (all[k] === C[k]) wander(all[k]); });
    (async function loop() {
      await wait(1200);
      let n = 0;
      while (true) {
        await gate();
        const which = qep || ['logo', 'ds', 'card'][n % 3];
        try { await (which === 'logo' ? epLogo() : which === 'ds' ? epDS() : epCard()); } catch (e) { console.error('fig', e); await wait(1500); }
        if (Math.random() < .3) { try { await interlude(); } catch (e) { console.error('fig', e); } }
        n++;
      }
    })();
  })();
})();
/* Home impact moments */
(function homeImpact(){
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* 1. reactive headings: letters settle from light/wide to bold on entering */
  var hs=[].slice.call(document.querySelectorAll('.hx-h'));
  function split(h){
    var n=0;h.setAttribute('aria-label',h.textContent.replace(/\s+/g,' ').trim());
    (function walk(node){
      [].slice.call(node.childNodes).forEach(function(ch){
        if(ch.nodeType===3){
          var frag=document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(function(tok){
            if(!tok)return;
            if(/^\s+$/.test(tok)){frag.appendChild(document.createTextNode(' '));return;}
            var w=document.createElement('span');w.className='w';w.setAttribute('aria-hidden','true');
            tok.split('').forEach(function(c){var s=document.createElement('span');s.className='c';s.textContent=c;s.style.setProperty('--i',n++);w.appendChild(s);});
            frag.appendChild(w);
          });
          node.replaceChild(frag,ch);
        }else if(ch.nodeType===1&&ch.tagName!=='BR'&&!ch.classList.contains('w'))walk(ch);
      });
    })(h);
    h.classList.add('hx');
  }
  if(!rm&&'IntersectionObserver' in window){
    var io=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.35});
    hs.forEach(function(h){split(h);io.observe(h);});
  }
  /* 2. statement band: scroll drives speed, direction and width */
  var box=document.querySelector('.mq-box');
  if(box&&!rm){
    var rows=[].slice.call(box.querySelectorAll('.mq-row')).map(function(r){var t=r.querySelector('.mq-track');t.innerHTML+=t.innerHTML;return {t:t,d:+r.dataset.dir,x:0};});
    var last=scrollY,vel=0,vis=false;
    new IntersectionObserver(function(e){vis=e[0].isIntersecting;},{rootMargin:'100px'}).observe(box);
    (function loop(){
      requestAnimationFrame(loop);
      var y=scrollY;vel+=((y-last)-vel)*.15;last=y;
      if(!vis)return;
      var r=box.getBoundingClientRect(),p=Math.min(1,Math.max(0,1-(r.top+r.height/2)/innerHeight));
      rows.forEach(function(o,i){
        o.t.style.setProperty('--mw',(i?125-p*50:75+p*50).toFixed(1));
        var half=o.t.scrollWidth/2||1;
        o.x+=o.d*(.6+Math.abs(vel)*.35)*(vel<0?-1:1)*(vel===0?1:1);
        if(o.x<=-half)o.x+=half;if(o.x>=0&&o.d>0)o.x-=half;if(o.d<0&&o.x>0)o.x-=half;
        o.t.style.transform='translate3d('+o.x+'px,0,0)';
      });
    })();
  }
  /* 3. giant "Let's talk": letters react to the pointer, a cursor wanders when idle */
  var bt=document.querySelector('.bt-t');
  if(bt&&!rm){
    var txt=bt.textContent;bt.textContent='';
    var cs=txt.split('').map(function(c){var s=document.createElement('span');s.className='c';s.textContent=c===' '?' ':c;bt.appendChild(s);return {el:s,w:800,x:100};});
    function fit(){bt.style.fontSize='100px';bt.style.letterSpacing='-.03em';cs.forEach(function(c){c.el.style.fontVariationSettings='"wght" 800,"wdth" 112';});var w=0;cs.forEach(function(c){w+=c.el.getBoundingClientRect().width;});var W=bt.clientWidth;bt.style.fontSize=Math.max(40,Math.floor(100*W/w*.97))+'px';}
    fit();addEventListener('resize',fit);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
    var wrap=document.querySelector('.big-talk'),cur=wrap.querySelector('.bt-cur'),P=null,vis2=false,t0=0;
    wrap.addEventListener('pointermove',function(e){var r=wrap.getBoundingClientRect();P=[e.clientX-r.left,e.clientY-r.top];clearTimeout(wrap._t);wrap._t=setTimeout(function(){P=null;},2000);});
    wrap.addEventListener('pointerleave',function(){P=null;});
    new IntersectionObserver(function(e){vis2=e[0].isIntersecting;if(vis2)t0=performance.now();},{threshold:.3}).observe(wrap);
    var ease=function(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
    (function loop(now){
      requestAnimationFrame(loop);if(!vis2)return;
      var r=wrap.getBoundingClientRect(),W=r.width,Hh=r.height,t=((now-t0)/1000)%12,pt=P;
      /* idle cursor path: eased sweep across letters */
      var wps=[[0,.05,.7],[2.2,.3,.4],[4.5,.62,.6],[7,.9,.35],[9.5,.55,.8],[12,.05,.7]],pp=null;
      for(var k=0;k<wps.length-1;k++){if(t>=wps[k][0]&&t<wps[k+1][0]){var u=ease((t-wps[k][0])/(wps[k+1][0]-wps[k][0])),A=wps[k],B=wps[k+1],dx=(B[1]-A[1])*W,dy=(B[2]-A[2])*Hh,cx=(A[1]+B[1])/2*W-dy*.2,cy=(A[2]+B[2])/2*Hh+dx*.08;
        var ax=A[1]*W,ay=A[2]*Hh,bx=B[1]*W,by=B[2]*Hh;pp=[(1-u)*(1-u)*ax+2*(1-u)*u*cx+u*u*bx,(1-u)*(1-u)*ay+2*(1-u)*u*cy+u*u*by];break;}}
      var p=pt||pp;
      if(pp&&!pt){cur.classList.add('on');cur.style.transform='translate3d('+pp[0]+'px,'+pp[1]+'px,0)';}else cur.classList.remove('on');
      cs.forEach(function(c){var b=c.el.getBoundingClientRect(),cx=b.left-r.left+b.width/2,cy=b.top-r.top+b.height/2,kk=0;
        if(p){var d=Math.hypot(p[0]-cx,(p[1]-cy)*.7);kk=Math.max(0,1-d/(W*.16));}
        var tw=800+100*kk*(1),tx=100+25*kk;if(kk===0){tw=600;tx=96;}else{tw=620+280*kk;}
        c.w+=(tw-c.w)*.12;c.x+=(tx-c.x)*.12;c.el.style.fontVariationSettings='"wght" '+c.w.toFixed(0)+',"wdth" '+c.x.toFixed(1);});
    })(performance.now());
  }
})();

