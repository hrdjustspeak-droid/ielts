(() => {
  const stage = document.getElementById('stage');
  const slides = [...stage.querySelectorAll('.slide')];
  const pager = document.getElementById('pager');
  const progress = document.getElementById('progress');
  const brand = document.getElementById('brand');
  const lightbox = document.getElementById('lightbox');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SVGNS = 'http://www.w3.org/2000/svg';
  let index = 0;

  /* ---------- fit 1920×1080 stage to the window ---------- */
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `scale(${s})`;
  }
  addEventListener('resize', fit);
  fit();

  /* ---------- Task 1 chart-type slides (31–37) ---------- */
  const t1 = slides.filter(s => s.dataset.t1);
  t1.forEach(s => {
    const n = +s.dataset.t1;
    const dots = t1.map((_, i) =>
      `<i style="display:block;width:${i + 1 === n ? 40 : 12}px;height:12px;border-radius:6px;background:${i + 1 === n ? 'var(--g)' : '#d2d2d7'}"></i>`).join('');
    s.innerHTML = `
      <div class="grow phi" style="grid-template-columns:580px 1fr;gap:52px">
        <div class="stack">
          <p class="eyebrow r">Task 1 · visual type ${n} / 7</p>
          <h2 class="t-l r">${s.dataset.t1name}</h2>
          <div class="r" style="display:flex;gap:10px;margin-top:52px">${dots}</div>
        </div>
        <div class="frame r pop" style="padding:20px">
          <div style="width:100%;aspect-ratio:1500/790;overflow:hidden;border-radius:12px">
            <img class="zoomable" src="assets/img/t1-${n}.png" alt="${s.dataset.t1name} example" style="width:100%;max-height:none;margin-top:-22.5%;border-radius:0">
          </div>
        </div>
      </div>`;
  });

  /* ---------- sunburst ---------- */
  document.querySelectorAll('[data-sunburst]').forEach(svg => {
    let d = '';
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      d += `M0 0L${(Math.cos(a) * 100).toFixed(2)} ${(Math.sin(a) * 100).toFixed(2)}`;
    }
    svg.innerHTML = `<path d="${d}" stroke="#fff" stroke-width=".08" fill="none"/>`;
  });

  /* ---------- ambient light: colour orbs + speech bubbles ----------
     Deterministic per slide so the deck looks the same every time.
     Orbs sit at the edges (never behind the reading line); small
     iMessage-style bubbles fill empty corners without touching content. */
  const rnd = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const CORNERS = [[0, -4], [80, -6], [94, 72], [4, 86], [50, 104], [102, 26]];
  slides.forEach((s, i) => {
    if (s.classList.contains('divider') || s.querySelector('[data-sunburst]')) return;
    const R = rnd(i * 7919 + 13);
    const amb = document.createElement('div');
    amb.className = 'ambient';
    amb.setAttribute('aria-hidden', 'true');
    let html = '';
    const start = i % CORNERS.length;
    for (let k = 0; k < 3; k++) {
      const [x, y] = CORNERS[(start + k * 2) % CORNERS.length];
      const size = 620 + Math.round(R() * 480);
      html += `<i class="orb o${(i + k) % 3}" style="left:${x + R() * 8}%;top:${y + R() * 8}%;width:${size}px;height:${size}px;--dx:${Math.round(R() * 120 - 60)}px;--dy:${Math.round(R() * 120 - 60)}px;--t:${38 + Math.round(R() * 20)}s"></i>`;
    }
    amb.innerHTML = html;
    amb._rnd = R;
    s.prepend(amb);
  });

  /* Speech bubbles go only where they touch nothing: placed after fonts and
     images have laid out, testing candidates against every text line,
     card and picture on the slide (in 1920×1080 stage units). */
  const placeBubbles = () => {
    slides.forEach(s => {
      const amb = s.querySelector(':scope > .ambient');
      if (!amb || amb.dataset.placed) return;
      amb.dataset.placed = '1';
      const R = amb._rnd;
      const box = s.getBoundingClientRect();
      const k = box.width / 1920;
      const solids = [];
      // anything that carries its own text counts too (spans, labels, numbers)
      s.querySelectorAll('*').forEach(e => {
        if (e.closest('.ambient') || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
        const r = e.getBoundingClientRect();
        if (r.width && r.height) solids.push([(r.left - box.left) / k, (r.top - box.top) / k, (r.right - box.left) / k, (r.bottom - box.top) / k]);
      });
      s.querySelectorAll('h1,h2,h3,h4,p,li,td,th,table,img,video,svg,.msg,.chat,.card,.score,.scores,.skill,.practice,.check,.answer,.ladder,.stats,.frame,.stat,.prompt,.vs-col,.part,.note,.rung,.chip,.stair,.socials').forEach(e => {
        if (e.closest('.ambient')) return;
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height) return;
        solids.push([(r.left - box.left) / k, (r.top - box.top) / k, (r.right - box.left) / k, (r.bottom - box.top) / k]);
      });
      solids.push([0, 930, 420, 1080], [1560, 940, 1920, 1080]); // logo + pager corners
      const placed = [];
      const green = s.classList.contains('green');
      const want = 1 + Math.floor(R() * 2);
      for (let tries = 0; tries < 80 && placed.length < want; tries++) {
        // a decorative speech bubble: "typing…" or two placeholder lines
        const typing = R() < .45;
        const side = green ? 'in' : (R() < .5 ? 'in' : 'out');
        const w = typing ? 120 : 210 + Math.round(R() * 110);
        const h = typing ? 64 : 90;
        const cx = 40 + R() * 1840, cy = 40 + R() * 1000;
        const pad = 56; // clear of content, plus drift room
        const hit = cx - w / 2 < 24 || cx + w / 2 > 1896 || cy - h / 2 < 24 || cy + h / 2 > 1056 ||
          solids.some(([a, b, c, d]) => cx + w / 2 + pad > a && cx - w / 2 - pad < c && cy + h / 2 + pad > b && cy - h / 2 - pad < d);
        const crowd = placed.some(p => Math.abs(p.cx - cx) < (p.w + w) / 2 + 80 && Math.abs(p.cy - cy) < (p.h + h) / 2 + 80);
        if (hit || crowd) continue;
        placed.push({ cx, cy, w, h, typing, side, l2: 45 + Math.round(R() * 35) });
      }
      amb.insertAdjacentHTML('beforeend', placed.map(p => {
        const style = `left:${(p.cx / 19.2).toFixed(2)}%;top:${(p.cy / 10.8).toFixed(2)}%;${p.typing ? '' : `width:${p.w}px;`}--dx:${Math.round(R() * 40 - 20)}px;--dy:${Math.round(R() * 40 - 20)}px;--t:${24 + Math.round(R() * 14)}s`;
        return p.typing
          ? `<span class="msg deco ${p.side} typing" style="${style}"><i></i><i></i><i></i></span>`
          : `<span class="msg deco ${p.side} lines" style="${style}"><s></s><s style="width:${p.l2}%"></s></span>`;
      }).join(''));
    });
  };
  Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))
  ]).then(placeBubbles);

  /* ---------- bar chart (modes of transport) ---------- */
  const DATA = {
    bus:  [20, 27.5, 17.5],
    car:  [7.5, 25, 38],
    bike: [27.5, 22.5, 8],
    foot: [35, 17.5, 10]
  };
  const YEARS = ['1950', '1970', '1990'];
  const COLORS = ['#1d1d1f', '#86868b', '#d2d2d7'];
  const ARROW = { car: '#00a982', bike: '#ff3b30', foot: '#ff3b30', bus: '#ff9f0a' };

  function el(tag, attrs, parent) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent && parent.appendChild(n);
    return n;
  }

  function renderChart(svg) {
    const opt = JSON.parse(svg.dataset.chart || '{}');
    const focus = opt.focus || null;
    const arrows = opt.arrows || [];
    const W = 900, H = 640, L = 80, R = 880, T = 70, B = 560;
    const k = (B - T) / 40;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    // legend
    YEARS.forEach((y, i) => {
      el('rect', { x: L + i * 130, y: 4, width: 22, height: 22, rx: 6, fill: COLORS[i], stroke: i === 2 ? '#c7c7cc' : 'none' }, svg);
      el('text', { x: L + i * 130 + 34, y: 22, 'font-size': 20, 'font-weight': 600, fill: '#6e6e73' }, svg).textContent = y;
    });
    // grid
    for (let v = 0; v <= 40; v += 10) {
      const y = B - v * k;
      el('line', { x1: L, x2: R, y1: y, y2: y, stroke: v ? '#e5e5ea' : '#1d1d1f', 'stroke-width': v ? 1.5 : 2 }, svg);
      el('text', { x: L - 16, y: y + 7, 'text-anchor': 'end', 'font-size': 20, 'font-weight': 500, fill: '#a1a1a6' }, svg).textContent = v + '%';
    }

    const groupW = (R - L) / 4, bw = 50, gap = 10;
    const tops = {};
    Object.keys(DATA).forEach((key, gi) => {
      const gx = L + gi * groupW + (groupW - (bw * 3 + gap * 2)) / 2;
      const dim = focus && !focus.includes(key);
      tops[key] = [];
      DATA[key].forEach((v, i) => {
        const x = gx + i * (bw + gap), h = v * k;
        const r = el('rect', {
          class: 'bar' + (dim ? ' dim' : ''),
          x, y: B - h, width: bw, height: h, rx: 8,
          fill: COLORS[i], stroke: i === 2 ? '#c7c7cc' : 'none', 'stroke-width': 1.5
        }, svg);
        r.style.setProperty('--bd', `${200 + gi * 90 + i * 60}ms`);
        tops[key].push([x + bw / 2, B - h - 18]);
      });
      el('text', {
        x: L + gi * groupW + groupW / 2, y: B + 44, 'text-anchor': 'middle',
        'font-size': 26, 'font-weight': 700, fill: dim ? '#c7c7cc' : '#1d1d1f'
      }, svg).textContent = key;
    });

    // arrows
    arrows.forEach((key, ai) => {
      const pts = key === 'bus' ? tops.bus : [tops[key][0], tops[key][2]];
      const color = ARROW[key];
      let d = `M${pts[0][0]} ${pts[0][1]}`, len = 0;
      for (let i = 1; i < pts.length; i++) {
        d += ` L${pts[i][0]} ${pts[i][1]}`;
        len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      }
      const delay = 1300 + ai * 260;
      const p = el('path', {
        class: 'arrowline', d, fill: 'none', stroke: color, 'stroke-width': 7,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }, svg);
      p.style.setProperty('--len', Math.ceil(len));
      p.style.setProperty('--ad', delay + 'ms');
      const [x2, y2] = pts[pts.length - 1], [x1, y1] = pts[pts.length - 2];
      const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      const head = el('path', {
        class: 'head', d: 'M0 0 L-24 -13 L-24 13 Z', fill: color,
        transform: `translate(${x2} ${y2}) rotate(${ang})`
      }, svg);
      head.style.setProperty('--hd', (delay + 900) + 'ms');
    });
  }
  document.querySelectorAll('svg.chart').forEach(renderChart);

  /* ---------- stagger index for entrances ---------- */
  slides.forEach(s => {
    s.querySelectorAll('.r').forEach((n, i) => {
      n.style.setProperty('--d', `${120 + Math.min(i, 16) * 70}ms`);
    });
  });

  /* ---------- navigation ---------- */
  function go(i, push = true) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    const prev = slides[index];
    if (prev && prev !== slides[i]) {
      prev.querySelectorAll('video').forEach(v => v.pause());
    }
    slides.forEach((s, n) => s.classList.toggle('is-active', n === i));
    index = i;
    const s = slides[i];
    stage.dataset.theme = s.dataset.theme || 'light';
    stage.dataset.brand = s.dataset.brand === 'off' ? 'off' : 'on';
    brand.classList.toggle('top', s.dataset.brand === 'top');
    pager.textContent = `${i + 1} / ${slides.length}`;
    progress.style.transform = `scaleX(${(i + 1) / slides.length})`;
    if (push) history.replaceState(null, '', '#' + (i + 1));
  }
  const next = () => go(index + 1);
  const prev = () => go(index - 1);

  document.getElementById('next').addEventListener('click', next);
  document.getElementById('prev').addEventListener('click', prev);

  addEventListener('keydown', e => {
    if (lightbox.classList.contains('on')) {
      if (e.key === 'Escape' || e.key === ' ') { closeLightbox(); e.preventDefault(); }
      return;
    }
    if (e.target.closest && e.target.closest('video') && (e.key === ' ' || e.key.startsWith('Arrow'))) return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case ' ': case 'Enter': next(); e.preventDefault(); break;
      case 'ArrowLeft': case 'PageUp': case 'Backspace': prev(); e.preventDefault(); break;
      case 'Home': go(0); break;
      case 'End': go(slides.length - 1); break;
      case 'f': case 'F':
        document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
        break;
      case 'r': case 'R':
        slides[index].querySelectorAll('.answer').forEach(a => a.classList.add('on'));
        break;
    }
  });

  // swipe
  let sx = null, sy = null;
  addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) dx < 0 ? next() : prev();
    sx = null;
  });

  // show arrows while the mouse moves
  let idle;
  addEventListener('mousemove', () => {
    document.body.classList.add('show-ui');
    clearTimeout(idle);
    idle = setTimeout(() => document.body.classList.remove('show-ui'), 1800);
  });

  /* ---------- interactions ---------- */
  stage.addEventListener('click', e => {
    const ans = e.target.closest('.answer');
    if (ans) { ans.classList.toggle('on'); return; }
    const z = e.target.closest('.zoomable');
    if (z) { openLightbox(z); return; }
  });
  stage.querySelectorAll('.check').forEach(c => {
    c.addEventListener('click', e => { e.preventDefault(); c.classList.toggle('on'); });
  });

  function openLightbox(img) {
    const big = lightbox.querySelector('img');
    big.src = img.src; big.alt = img.alt;
    lightbox.classList.add('on');
  }
  function closeLightbox() { lightbox.classList.remove('on'); }
  lightbox.addEventListener('click', closeLightbox);

  /* ---------- ?static: no motion (for printing / quick review) ---------- */
  if (new URLSearchParams(location.search).has('static')) {
    const st = document.createElement('style');
    st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
    document.head.appendChild(st);
  }

  /* ---------- start ---------- */
  const start = parseInt(location.hash.slice(1), 10);
  // first paint without active, then activate so the entrance plays
  requestAnimationFrame(() => requestAnimationFrame(() => go(Number.isFinite(start) ? start - 1 : 0, false)));
  addEventListener('hashchange', () => {
    const n = parseInt(location.hash.slice(1), 10);
    if (Number.isFinite(n) && n - 1 !== index) go(n - 1, false);
  });
})();
