/* cloudnomad.us — interaction layer. No dependencies. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero: ticket routing field ---------- */
  const cv = document.getElementById('flow');
  if (cv) {
    const ctx = cv.getContext('2d');
    let W, H, dpr, gateX, lanes, parts = [];
    const LANES = [
      { name: 'L1', share: .55, c: [237, 233, 224] },
      { name: 'L2', share: .25, c: [185, 181, 172] },
      { name: 'L3', share: .13, c: [124, 140, 255] },
      { name: 'L4', share: .07, c: [255, 90, 31] },
    ];
    const AI_SHARE = .3; // share resolved at the gate (deflection model target)

    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gateX = W * (W < 720 ? .42 : .56);
      const top = H * .32, span = H * .42;
      lanes = LANES.map((l, i) => ({ ...l, y: top + span * (i / (LANES.length - 1)) }));
    };

    const pick = () => {
      let r = Math.random(), acc = 0;
      for (const l of lanes) { acc += l.share; if (r <= acc) return l; }
      return lanes[0];
    };

    const spawn = () => {
      const lane = pick();
      parts.push({
        x: -10 - Math.random() * 40,
        y0: H * (.15 + Math.random() * .7),
        y: 0, lane,
        v: .55 + Math.random() * .9,
        ai: Math.random() < AI_SHARE,
        r: 1.1 + Math.random() * 1.6,
        life: 1, t: 0,
      });
    };

    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    let last = performance.now(), acc = 0;
    const tick = now => {
      const dt = Math.min(48, now - last); last = now;
      acc += dt;
      const rate = W < 720 ? 55 : 26;
      while (acc > rate) { spawn(); acc -= rate; }

      ctx.clearRect(0, 0, W, H);

      // lane guides
      ctx.lineWidth = 1;
      for (const l of lanes) {
        const g = ctx.createLinearGradient(gateX, 0, W, 0);
        g.addColorStop(0, `rgba(${l.c},0)`); g.addColorStop(.25, `rgba(${l.c},.10)`); g.addColorStop(1, `rgba(${l.c},.02)`);
        ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(gateX, l.y); ctx.lineTo(W, l.y); ctx.stroke();
      }
      ctx.font = '500 11px "JetBrains Mono", monospace'; ctx.textAlign = 'right';
      for (const l of lanes) { ctx.fillStyle = `rgba(${l.c},.55)`; ctx.fillText('LEVEL ' + l.name.slice(1), W - 24, l.y - 10); }
      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(155,227,122,.7)'; ctx.fillText('DEFLECTION', gateX + 10, H * .27);
      // gate
      const gg = ctx.createLinearGradient(0, H * .08, 0, H * .92);
      gg.addColorStop(0, 'rgba(155,227,122,0)'); gg.addColorStop(.5, 'rgba(155,227,122,.35)'); gg.addColorStop(1, 'rgba(155,227,122,0)');
      ctx.strokeStyle = gg; ctx.beginPath(); ctx.moveTo(gateX, H * .08); ctx.lineTo(gateX, H * .92); ctx.stroke();

      ctx.globalCompositeOperation = 'lighter';
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.v * dt * .12;
        let col = [237, 233, 224], a = .55;
        if (p.x < gateX) {
          // converge loosely toward the gate
          const k = Math.max(0, p.x) / gateX;
          p.y = p.y0 + (H * .5 - p.y0) * ease(k) * .35 + Math.sin((p.x + p.y0) * .02) * 2;
        } else if (p.ai) {
          // resolved at the gate: burst green and fade
          p.t += dt;
          p.life -= dt * .0022;
          col = [155, 227, 122]; a = Math.max(0, p.life) * .9;
          p.v *= .985;
          p.y += Math.sin(p.t * .01 + p.y0) * .25;
          if (p.life <= 0) { parts.splice(i, 1); continue; }
        } else {
          const k = Math.min(1, (p.x - gateX) / (W * .18));
          const from = p.y0 + (H * .5 - p.y0) * .35;
          p.y = from + (p.lane.y - from) * ease(k);
          col = p.lane.c; a = .75;
        }
        if (p.x > W + 20) { parts.splice(i, 1); continue; }
        if (p.ai && p.x >= gateX) {
          const rr = p.r * (1 + (1 - p.life) * 5);
          const gl = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr * 3);
          gl.addColorStop(0, `rgba(${col},${a * .5})`); gl.addColorStop(1, `rgba(${col},0)`);
          ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(p.x, p.y, rr * 3, 0, 6.283); ctx.fill();
        }
        ctx.fillStyle = `rgba(${col},${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        if (!p.ai || p.x < gateX) {
          ctx.fillStyle = `rgba(${col},${a * .18})`;
          ctx.fillRect(p.x - 14 * p.v, p.y - p.r * .5, 14 * p.v, p.r);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      if (!reduce) requestAnimationFrame(tick);
    };

    size();
    addEventListener('resize', size);
    if (reduce) { for (let i = 0; i < 260; i++) { spawn(); parts[parts.length - 1].x = Math.random() * W; } tick(performance.now()); }
    else requestAnimationFrame(tick);
  }

  /* ---------- nav state ---------- */
  const nav = document.querySelector('.nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const links = [...document.querySelectorAll('.nav ul a')];
  const secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && secs.length) {
    const so = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(s => so.observe(s));
  }

  /* ---------- reveal + count-up ---------- */
  const count = el => {
    const to = parseFloat(el.dataset.to), dec = (el.dataset.to.split('.')[1] || '').length;
    if (reduce) { el.textContent = to.toFixed(dec); return; }
    const t0 = performance.now(), dur = 1600;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = (to * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-to]').forEach(count);
    io.unobserve(e.target);
  }), { threshold: .18 });
  document.querySelectorAll('.rv, .kpi, .photo').forEach(el => io.observe(el));

  /* ---------- card spotlight ---------- */
  document.querySelectorAll('.card').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  /* ---------- cursor ---------- */
  if (matchMedia('(hover: hover)').matches && !reduce) {
    const cur = document.createElement('div'); cur.className = 'cursor'; document.body.appendChild(cur);
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; });
    const loop = () => { cx += (x - cx) * .2; cy += (y - cy) * .2; cur.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); };
    loop();
    document.querySelectorAll('a, button').forEach(el => {
      el.addEventListener('pointerenter', () => cur.classList.add('hot'));
      el.addEventListener('pointerleave', () => cur.classList.remove('hot'));
    });
  }

  /* ---------- year ---------- */
  document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
})();
