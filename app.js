(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(document.documentElement);
  const tok = (n) => css.getPropertyValue(n).trim();
  const parseOk = (s) => { const m = s.match(/oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)/); return m ? [+m[1], +m[2], +m[3]] : [60, 0.03, 230]; };
  const lo = parseOk(tok('--point-lo')), mid = parseOk(tok('--point-mid')), hi = parseOk(tok('--point-hi'));
  const RAMP = Array.from({ length: 24 }, (_, i) => {
    const t = i / 23, [p, q, u] = t < 0.5 ? [lo, mid, t * 2] : [mid, hi, (t - 0.5) * 2];
    return `oklch(${(p[0] + (q[0] - p[0]) * u).toFixed(1)}% ${(p[1] + (q[1] - p[1]) * u).toFixed(3)} ${(p[2] + (q[2] - p[2]) * u).toFixed(1)})`;
  });
  const LIME = tok('--color-accent'), RULE = tok('--color-rule-2');

  class Cloud {
    constructor(fig) {
      this.fig = fig; this.cv = fig.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
      this.a = +fig.dataset.a; this.b = +fig.dataset.b; this.L = 92;
      this.f = +fig.dataset.f * 1e9; this.tp = 0;
      this.state = { seen: false, hover: false, focus: false, held: false };
      this.callouts = [...fig.querySelectorAll('[data-anchor]')];
      this.setMode(...fig.dataset.mode.split(':').map((v, i) => (i ? +v : v)));
      this.resize(); new ResizeObserver(() => this.resize()).observe(this.cv);
      new IntersectionObserver(([e]) => { this.state.seen = e.isIntersecting; this.sync(); }).observe(fig);
      [['pointerenter', 'hover', true], ['pointerleave', 'hover', false], ['focusin', 'focus', true], ['focusout', 'focus', false]]
        .forEach(([ev, k, v]) => fig.addEventListener(ev, () => { this.state[k] = v; this.sync(); }));
      const btn = fig.querySelector('[data-pause]');
      if (btn) btn.addEventListener('click', () => { this.state.held = !this.state.held; btn.textContent = this.state.held ? 'Play' : 'Pause'; this.sync(); });
      this.loop = this.loop.bind(this);
    }
    setMode(t, m, n) {
      this.mode = { t, m, n };
      const a = this.a * 1e-3, b = this.b * 1e-3;
      this.fc = WG.C0 / 2 * Math.sqrt((m / a) ** 2 + (n / b) ** 2);
      this.build(); this.retune();
    }
    setF(fGHz) { this.f = fGHz * 1e9; this.retune(); }
    retune() { this.p = WG.at({ t: this.mode.t, fc: this.fc }, this.f); if (!this.running) this.draw(this.tp); }
    build() {
      const { a, b, L } = this, { t, m, n } = this.mode;
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      let max = 0;
      for (let i = 0; i < 400; i++) max = Math.max(max, WG.field(t, m, n, a, b, rnd(), rnd()));
      this.pts = [];
      const count = 14000;
      for (let i = 0; i < count; i++) {
        const u = rnd(), v = rnd(), z = -L / 2 + rnd() * L, e = WG.field(t, m, n, a, b, u, v) / max;
        if (e > 0.1 && rnd() < 0.35 + 0.65 * e) this.pts.push([(u - 0.5) * a, (v - 0.5) * b, z, e]);
      }
      this.walls = [];
      const per = 2 * (a + b);
      const perim = (s) => {
        if (s < a) return [s - a / 2, -b / 2];
        if ((s -= a) < b) return [a / 2, s - b / 2];
        if ((s -= b) < a) return [a / 2 - s, b / 2];
        return [-a / 2, b / 2 - (s - a)];
      };
      for (let i = 0; i < 4200; i++) this.walls.push([...perim(rnd() * per), -L / 2 + rnd() * L]);
      for (const [x, y] of [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]]) for (let i = 0; i < 700; i++) this.walls.push([x, y, -L / 2 + rnd() * L]);
      for (let i = 0; i < 900; i++) this.walls.push([...perim(rnd() * per), rnd() < 0.5 ? -L / 2 : L / 2]);
    }
    resize() {
      const r = this.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      this.W = r.width; this.H = r.height; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
      this.ctx.setTransform(d, 0, 0, d, 0, 0); this.draw(this.tp);
    }
    sync() {
      const run = this.state.seen && !this.state.hover && !this.state.focus && !this.state.held && !reduce;
      if (run && !this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.loop); }
      if (!run) this.running = false;
    }
    loop(now) {
      if (!this.running) return;
      this.tp += (now - this.last) / 1000; this.last = now;
      this.draw(this.tp); requestAnimationFrame(this.loop);
    }
    proj(x, y, z, th, ps) {
      const c = Math.cos(th), s = Math.sin(th), cp = Math.cos(ps), sp = Math.sin(ps);
      const x1 = x * c + z * s, z1 = -x * s + z * c;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const D = 220, k = this.k * D / (D + z2);
      return [this.W / 2 + x1 * k, this.H * 0.5 - y2 * k, z2, D / (D + z2)];
    }
    draw(t) {
      const { ctx, W, H, L } = this; if (!W) return;
      ctx.clearRect(0, 0, W, H);
      this.k = Math.min(W / (L * 1.12), H / (L * 0.72));
      const th = 0.95 + (reduce ? 0 : t * (2 * Math.PI / 70)), ps = 0.5;
      const phase = t * 2 * Math.PI / 1.8, p = this.p;
      const zs = -L / 2 + ((t % 7) / 7) * L * 1.3 - L * 0.15;
      const lift = (z) => Math.exp(-(((z - zs) / 5) ** 2));
      for (const [x, y, z] of this.walls) {
        const [sx, sy, sz, sc] = this.proj(x, y, z, th, ps);
        const l = lift(z), fade = Math.max(0.15, Math.min(1, 1.05 - sz / 140));
        ctx.globalAlpha = fade * (0.45 + 0.55 * l); ctx.fillStyle = l > 0.4 ? RAMP[18] : RAMP[8];
        const r = 0.6 * sc; ctx.fillRect(sx - r, sy - r, 2 * r, 2 * r);
      }
      for (const [x, y, z, e] of this.pts) {
        let g;
        const zm = (z + L / 2) * 1e-3;
        if (p.st === 'prop') g = Math.abs(Math.cos(p.beta * zm - phase)) ** 1.4;
        else if (p.st === 'evan') g = Math.exp(-p.alpha * zm) * (0.6 + 0.4 * Math.cos(phase));
        else g = 0.6 + 0.4 * Math.cos(phase);
        const I = Math.min(1, e * g + 0.25 * lift(z) * e);
        if (I < 0.05) continue;
        const [sx, sy, sz, sc] = this.proj(x, y, z, th, ps);
        const fade = Math.max(0.2, Math.min(1, 1.1 - sz / 150));
        ctx.globalAlpha = fade * (0.25 + 0.75 * I); ctx.fillStyle = RAMP[Math.min(23, Math.round(I * 23))];
        const r = (0.45 + 0.85 * I) * sc; ctx.fillRect(sx - r, sy - r, 2 * r, 2 * r);
      }
      ctx.globalAlpha = 1;
      this.leaders(th, ps);
    }
    leaders(th, ps) {
      if (!this.callouts.length) return;
      const cr = this.cv.getBoundingClientRect(), ctx = this.ctx;
      for (const el of this.callouts) {
        const anchor = el.dataset.anchor === 'field' ? [0, 0, -this.L * 0.3] : [this.a / 2, this.b / 2, this.L * 0.25];
        const [px, py] = this.proj(...anchor, th, ps);
        const r = el.getBoundingClientRect(), right = el.classList.contains('callout--b');
        const lx = (right ? r.left : r.right) - cr.left, ly = r.bottom - cr.top;
        ctx.strokeStyle = RULE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(px, py); ctx.stroke();
        ctx.fillStyle = LIME; ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  const clouds = {};
  document.querySelectorAll('[data-cloud]').forEach((fig) => { clouds[fig.dataset.cloud] = new Cloud(fig); });

  // Modes section
  const modes = document.querySelector('[data-modes]'), freq = document.getElementById('freq'), out = document.getElementById('freq-out'), cap = document.querySelector('[data-modes-cap]');
  const G1 = (v) => v.toFixed(1);
  function updModes() {
    const f = +freq.value, r = WG.analyse(22.86, 10.16, f, 2, 1);
    out.innerHTML = `${G1(f)}<span class="u">&#8239;GHz</span>`;
    modes.querySelectorAll('.mode').forEach((row) => {
      const [t, m, n] = row.dataset.key.split(':'), md = r.ms.find((x) => x.t === t && x.m === +m && x.n === +n);
      row.dataset.st = md.st; row.querySelector('.mode__st').textContent = WGV.ST[md.st];
    });
    const sel = modes.querySelector('input:checked').closest('.mode'), [t, m, n] = sel.dataset.key.split(':');
    const md = r.ms.find((x) => x.t === t && x.m === +m && x.n === +n);
    cap.innerHTML = md.st === 'prop' ? `${md.lb} at ${G1(f)}&#8239;GHz propagates: one wavelength in the guide is ${(md.lg * 1e3).toFixed(1)}&#8239;mm.`
      : md.st === 'evan' ? `${md.lb} at ${G1(f)}&#8239;GHz is evanescent: the field falls by 1/e every ${(1e3 / md.alpha).toFixed(1)}&#8239;mm.`
      : `${md.lb} is exactly at cutoff: nothing moves along the guide.`;
    clouds.modes.setMode(t, +m, +n); clouds.modes.setF(f);
  }
  if (modes) { modes.addEventListener('change', updModes); freq.addEventListener('input', updModes); updModes(); }

  // Analyser
  const form = document.querySelector('[data-bench]');
  const el = (s) => document.querySelector(s);
  function run() {
    const v = ['a', 'b', 'f', 'm', 'n'].map((k) => form.elements[k]);
    const bad = v.filter((i) => !i.checkValidity() || (i.name !== 'm' && i.name !== 'n' && +i.value <= 0) || i.value === '');
    v.forEach((i) => i.setAttribute('aria-invalid', bad.includes(i) ? 'true' : 'false'));
    const err = el('#bench-err');
    if (bad.length) { err.textContent = `Check ${bad.map((i) => i.labels[0].textContent.split(',')[0].split(' (')[0]).join(' and ')}: sizes and f must be above zero, m and n whole numbers from 0 to 12.`; return; }
    if (+v[3].value === 0 && +v[4].value === 0) { err.textContent = 'm max and n max cannot both be 0: no mode exists.'; return; }
    err.textContent = (+v[1].value > +v[0].value)
      ? 'b is larger than a, so the dominant mode is TE01, not TE10.'
      : (+v[0].value === +v[1].value)
        ? 'a equals b (square guide): TE10 and TE01 are degenerate, so there is no unique dominant mode.'
        : '';
    const res = WG.analyse(+v[0].value, +v[1].value, +v[2].value, +v[3].value, +v[4].value);
    el('[data-ladder]').innerHTML = WGV.ladder(res);
    el('[data-summary]').innerHTML = WGV.summary(res);
    el('[data-modes-list]').innerHTML = WGV.modesList(res);
    el('[data-cutoffs]').innerHTML = WGV.cutoffs(res);
    el('[data-atf]').innerHTML = WGV.atf(res);
    el('[data-pairs]').innerHTML = WGV.pairs(res);
    el('[data-live-checks]').innerHTML = `Live run checks: Mode count → <strong>${res.countCheck.ok ? 'OK' : 'MISMATCH'}</strong> · Propagating prefix → <strong>${res.prefixCheck ? 'OK' : 'FAILED'}</strong> · vp × vg = c² → <strong>${res.vpVgCheck ? 'OK' : 'FAILED'}</strong>`;
    const q = form.elements.find.value.trim(); el('[data-found]').innerHTML = q ? WGV.found(WG.find(res, q)) : '';
    const bf = form.elements.below.value.trim(); el('[data-below-out]').textContent = bf ? WGV.belowFreq(WG.belowFreq(res, +bf)) : '';
    const r1 = form.elements.r1.value.trim(), r2 = form.elements.r2.value.trim();
    el('[data-range-out]').textContent = (r1 && r2) ? WGV.range(WG.range(res, +r1, +r2)) : '';
  }
  if (form) {
    let tm; form.addEventListener('input', (e) => { if (['find', 'below', 'r1', 'r2'].includes(e.target.name)) return; form.querySelectorAll('[data-preset]').forEach((b) => b.setAttribute('aria-pressed', 'false')); clearTimeout(tm); tm = setTimeout(run, 120); });
    form.addEventListener('submit', (e) => { e.preventDefault(); run(); const q = form.elements.find; if (!q.value.trim()) { el('[data-found]').textContent = 'Write a mode like TE10, TM21 or TE1,10.'; q.focus(); } });
    el('[data-below-btn]').addEventListener('click', () => { run(); const b = form.elements.below; if (!b.value.trim()) { el('[data-below-out]').textContent = 'Enter a frequency in GHz, e.g. 15.'; b.focus(); } });
    el('[data-range-btn]').addEventListener('click', () => { run(); const r1 = form.elements.r1, r2 = form.elements.r2; if (!r1.value.trim() || !r2.value.trim()) { el('[data-range-out]').textContent = 'Enter both f1 and f2 in GHz, e.g. 14 and 20.'; (!r1.value.trim() ? r1 : r2).focus(); } });
    form.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
      const vals = b.dataset.preset.split(','); ['a', 'b', 'f', 'm', 'n'].forEach((k, i) => { form.elements[k].value = vals[i]; });
      form.querySelectorAll('[data-preset]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run();
    }));
    run();
  }

  // Tabs
  document.querySelectorAll('[data-switch]').forEach((sw) => {
    const tabs = [...sw.querySelectorAll('[role="tab"]')];
    const pick = (t, focus) => { tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; }); if (focus) t.focus(); };
    tabs.forEach((t, i) => { t.addEventListener('click', () => pick(t)); t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } }); });
    pick(tabs[0]);
  });

  Object.values(clouds).forEach((c) => c.sync());
})();
