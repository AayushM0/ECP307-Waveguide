// Pure HTML builders shared by the browser and build.js, so the page has real content with scripting off.
(function (root) {
  const G = (hz, d = 3) => (hz / 1e9).toFixed(d);
  const ST = { prop: 'Propagating', evan: 'Evanescent', cut: 'At cutoff' };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function summary(r) {
    const d = r.ms.length > 1 && r.ms[1].fc - r.ms[0].fc <= 1e3
      ? `No single dominant mode: ${r.ms.filter((x) => x.fc - r.ms[0].fc <= 1e3).map((x) => x.lb).join(' and ')} share ${G(r.ms[0].fc)}&#8239;GHz.`
      : `Dominant mode ${r.ms[0].lb} at ${G(r.ms[0].fc)}&#8239;GHz.`;
    return `<strong class="num">${r.np}</strong> of <span class="num">${r.ms.length}</span> modes propagate at <span class="num">${G(r.f, 2)}</span>&#8239;GHz. ${d}`;
  }

  function ladder(r) {
    const W = 1000, H = 250, padL = 16, padR = 16, base = 196;
    const span = Math.max(r.ms[r.ms.length - 1].fc, r.f) * 1.06;
    const step = span / 1e9 > 60 ? 20 : span / 1e9 > 24 ? 10 : 5;
    const x = (hz) => padL + (hz / span) * (W - padL - padR);
    let s = `<svg class="ladder" viewBox="0 0 ${W} ${H}" role="img" aria-label="Chart of cutoff frequencies: ${r.np} of ${r.ms.length} modes lie below the operating frequency">`;
    s += `<line class="ladder__axis" x1="${padL}" x2="${W - padR}" y1="${base}" y2="${base}"/>`;
    for (let g = 0; g * 1e9 <= span; g += step) s += `<line class="ladder__tick" x1="${x(g * 1e9)}" x2="${x(g * 1e9)}" y1="${base}" y2="${base + 8}"/><text class="ladder__t" x="${x(g * 1e9)}" y="${base + 30}" text-anchor="middle">${g}</text>`;
    const grp = [];
    r.ms.forEach((m) => { const g = grp[grp.length - 1]; if (g && Math.abs(g[0].fc - m.fc) <= 1e3) g.push(m); else grp.push([m]); });
    let lastX = -1e9, shown = 0;
    grp.forEach((g) => {
      const cx = x(g[0].fc);
      g.forEach((m, k) => { s += `<circle class="ladder__dot ladder__dot--${m.st}" cx="${cx.toFixed(1)}" cy="${base - 20 - k * 20}" r="7"/>`; });
      if (shown < 6 && cx - lastX > 120) { const hgt = Math.max(...grp.filter((q) => Math.abs(x(q[0].fc) - cx) < 40).map((q) => q.length)); s += `<text class="ladder__l" x="${cx.toFixed(1)}" y="${base - 20 - (hgt - 1) * 20 - 18}" text-anchor="middle">${g.map((m) => m.lb).join(' ')}</text>`; lastX = cx; shown++; }
    });
    const fx = x(r.f);
    s += `<line class="ladder__f" x1="${fx}" x2="${fx}" y1="18" y2="${base}"/><text class="ladder__ft" x="${fx + 8}" y="28">f ${G(r.f, 2)} GHz</text>`;
    return s + '</svg>';
  }

  function cutoffs(r) {
    let s = '<table><thead><tr><th scope="col">#</th><th scope="col">Mode</th><th scope="col" class="r">fc (GHz)</th><th scope="col">At f</th></tr></thead><tbody>';
    r.ms.slice(0, 5).forEach((m, i) => { s += `<tr${m.st === 'prop' ? ' class="is-prop"' : ''}><td class="num">${i + 1}</td><th scope="row">${m.lb}</th><td class="num r">${G(m.fc)}</td><td>${ST[m.st]}</td></tr>`; });
    s += '</tbody></table>';
    if (r.ms.length > 5) s += `<p class="tablenote">${r.ms.length - 5} more below, in the same order.</p>`;
    return s;
  }

  function atf(r) {
    if (!r.np) return `<p class="tablenote">Nothing propagates at ${G(r.f, 2)}&#8239;GHz. ${r.ms[0].lb} is evanescent, falling by 1/e every <span class="num">${(1e3 / r.ms[0].alpha).toFixed(1)}</span>&#8239;mm.</p>`;
    let s = '<table><thead><tr><th scope="col">Mode</th><th scope="col" class="r">β (rad/m)</th><th scope="col" class="r">λg (mm)</th><th scope="col" class="r">vp</th><th scope="col" class="r">vg</th><th scope="col" class="r">Z (Ω)</th></tr></thead><tbody>';
    r.ms.slice(0, Math.min(r.np, 6)).forEach((m) => {
      s += `<tr><th scope="row">${m.lb}</th><td class="num r">${m.beta.toFixed(2)}</td><td class="num r">${(m.lg * 1e3).toFixed(2)}</td><td class="num r">${(m.vp / 299792458).toFixed(3)}c</td><td class="num r">${(m.vg / 299792458).toFixed(3)}c</td><td class="num r">${m.z.toFixed(1)} <span class="u">${m.t === 'TE' ? 'TE' : 'TM'}</span></td></tr>`;
    });
    s += '</tbody></table>';
    s += `<p class="tablenote">vp × vg = c² in every row.</p>`;
    return s;
  }

  function pairs(r) {
    if (!r.exact.length && !r.near.length) return '<p class="tablenote">No two modes share a cutoff in this range.</p>';
    let s = '<table><thead><tr><th scope="col" class="r">fc (GHz)</th><th scope="col">Modes with the same cutoff</th></tr></thead><tbody>';
    r.exact.slice(0, 3).forEach((g) => { s += `<tr><td class="num r">${G(g[0].fc)}</td><td>${g.map((m) => m.lb).join(', ')}</td></tr>`; });
    r.near.slice(0, 2).forEach((g) => { s += `<tr><td class="num r">${G(g[0].fc)}</td><td>${g.map((m) => m.lb).join(', ')}, within 0.1%</td></tr>`; });
    return s + '</tbody></table>' + (r.exact.length > 3 ? `<p class="tablenote">${r.exact.length - 3} more groups.</p>` : '');
  }

  function found(res) {
    if (res.err) return esc(res.err);
    const m = res.mode;
    const tail = m.st === 'prop' ? `propagating, β = ${m.beta.toFixed(2)} rad/m, λg = ${(m.lg * 1e3).toFixed(2)} mm, Z = ${m.z.toFixed(1)} Ω`
      : m.st === 'evan' ? `evanescent, α = ${m.alpha.toFixed(2)} Np/m` : 'exactly at cutoff';
    return `${m.lb}: rank ${res.i + 1}, fc = ${G(m.fc)} GHz, ${tail}.`;
  }

  root.WGV = { summary, ladder, cutoffs, atf, pairs, found, ST, G };
})(typeof window !== 'undefined' ? window : globalThis);
