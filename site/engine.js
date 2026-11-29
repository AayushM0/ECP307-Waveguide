// Same pipeline as main.cpp: generate, cutoff, stable merge sort, propagate, groups, search.
(function (root) {
  const C0 = 299792458, ETA = 376.730313, TOL = 1e3, NEAR = 1e-3;

  const label = (t, m, n) => (m < 10 && n < 10) ? t + m + n : `${t}(${m},${n})`;

  function generate(a, b, M, N) {
    const X = [], Y = [], ms = [];
    for (let i = 0; i <= M; ++i) X[i] = (i / a) ** 2;
    for (let j = 0; j <= N; ++j) Y[j] = (j / b) ** 2;
    for (let i = 0; i <= M; ++i) for (let j = 0; j <= N; ++j) {
      if (i === 0 && j === 0) continue;
      const fc = C0 / 2 * Math.sqrt(X[i] + Y[j]);
      ms.push({ t: 'TE', m: i, n: j, lb: label('TE', i, j), fc });
      if (i >= 1 && j >= 1) ms.push({ t: 'TM', m: i, n: j, lb: label('TM', i, j), fc });
    }
    return ms;
  }

  function mergeSort(v) {
    const tmp = v.slice();
    (function mrg(l, r) {
      if (r - l <= 1) return;
      const md = (l + r) >> 1;
      mrg(l, md); mrg(md, r);
      let i = l, j = md, k = l;
      while (i < md && j < r) tmp[k++] = v[j].fc < v[i].fc ? v[j++] : v[i++];
      while (i < md) tmp[k++] = v[i++];
      while (j < r) tmp[k++] = v[j++];
      for (let x = l; x < r; ++x) v[x] = tmp[x];
    })(0, v.length);
    return v;
  }

  function at(md, f) {
    const k = 2 * Math.PI * f / C0, lam = C0 / f;
    if (Math.abs(f - md.fc) <= 1e-9 * f) return { st: 'cut' };
    if (md.fc < f) {
      const s = Math.sqrt(1 - (md.fc / f) ** 2);
      return { st: 'prop', s, beta: k * s, lg: lam / s, vp: C0 / s, vg: C0 * s, z: md.t === 'TE' ? ETA / s : ETA * s };
    }
    return { st: 'evan', alpha: (2 * Math.PI * md.fc / C0) * Math.sqrt(1 - (f / md.fc) ** 2) };
  }

  function lowb(ms, x) { let l = 0, r = ms.length; while (l < r) { const m = (l + r) >> 1; if (ms[m].fc < x) l = m + 1; else r = m; } return l; }
  function upb(ms, x) { let l = 0, r = ms.length; while (l < r) { const m = (l + r) >> 1; if (ms[m].fc <= x) l = m + 1; else r = m; } return l; }
  const propagating = (ms, f) => lowb(ms, f * (1 - 1e-9));

  function groups(ms, rel, ab) {
    const g = []; let i = 0;
    while (i < ms.length) {
      const tl = Math.max(ab, rel * ms[i].fc); let j = i + 1;
      while (j < ms.length && ms[j].fc - ms[i].fc <= tl) ++j;
      if (j - i > 1 && (rel === 0 || ms[j - 1].fc - ms[i].fc > TOL)) g.push(ms.slice(i, j));
      i = j;
    }
    return g;
  }

  function parse(s) {
    const u = s.replace(/[()\s]/g, '').toUpperCase();
    const p = u.slice(0, 2), r = u.slice(2);
    if (p !== 'TE' && p !== 'TM') return null;
    let m, n;
    if (r.includes(',')) { const [x, y] = r.split(','); if (!/^\d{1,5}$/.test(x) || !/^\d{1,5}$/.test(y)) return null; m = +x; n = +y; }
    else { if (!/^\d\d$/.test(r)) return null; m = +r[0]; n = +r[1]; }
    return { t: p, m, n };
  }

  function analyse(aMM, bMM, fGHz, M, N) {
    const a = aMM * 1e-3, b = bMM * 1e-3, f = fGHz * 1e9;
    const raw = generate(a, b, M, N);
    const te = raw.filter((x) => x.t === 'TE').map((x) => x.lb);
    const tm = raw.filter((x) => x.t === 'TM').map((x) => x.lb);
    const countCheck = {
      te: te.length, expectedTe: (M + 1) * (N + 1) - 1,
      tm: tm.length, expectedTm: M * N,
      ok: te.length === (M + 1) * (N + 1) - 1 && tm.length === M * N,
    };
    const ms = mergeSort(raw);
    const idx = new Map(ms.map((x, i) => [`${x.t}:${x.m}:${x.n}`, i]));
    ms.forEach((x) => Object.assign(x, at(x, f)));
    const np = propagating(ms, f);
    const prop = ms.slice(0, np);
    const prefixCheck = ms.every((x, i) => (i < np) === (x.st === 'prop'));
    const vpVgCheck = prop.every((x) => Math.abs((x.vp * x.vg) / (C0 * C0) - 1) <= 1e-9);
    let highestVp = null, lowestVg = null;
    if (np > 0) {
      const maxVp = Math.max(...prop.map((x) => x.vp));
      const minVg = Math.min(...prop.map((x) => x.vg));
      highestVp = { value: maxVp, modes: prop.filter((x) => Math.abs(x.vp - maxVp) <= 1e-9 * maxVp).map((x) => x.lb) };
      lowestVg = { value: minVg, modes: prop.filter((x) => Math.abs(x.vg - minVg) <= 1e-9 * minVg).map((x) => x.lb) };
    }
    return { a, b, f, M, N, te, tm, countCheck, ms, idx, np, exact: groups(ms, 0, TOL), near: groups(ms, NEAR, 0), highestVp, lowestVg, prefixCheck, vpVgCheck };
  }

  function find(r, text) {
    const q = parse(text);
    if (!q) return { err: 'Write a mode like TE10, TM21 or TE1,10.' };
    const i = r.idx.get(`${q.t}:${q.m}:${q.n}`);
    if (i !== undefined) return { i, mode: r.ms[i] };
    const l = label(q.t, q.m, q.n);
    if (q.t === 'TE' && q.m === 0 && q.n === 0) return { err: 'TE00 does not exist: a constant Hz gives no transverse field.' };
    if (q.t === 'TM' && (q.m === 0 || q.n === 0)) return { err: `${l} does not exist: TM needs m and n both at least 1.` };
    return { err: `${l} is valid but outside m ≤ ${r.M}, n ≤ ${r.N}.` };
  }

  function field(t, m, n, a, b, u, v) {
    const cu = Math.cos(m * Math.PI * u), su = Math.sin(m * Math.PI * u);
    const cv = Math.cos(n * Math.PI * v), sv = Math.sin(n * Math.PI * v);
    const ex = t === 'TE' ? (n / b) * cu * sv : (m / a) * cu * sv;
    const ey = t === 'TE' ? -(m / a) * su * cv : (n / b) * su * cv;
    return Math.hypot(ex, ey);
  }

  function belowFreq(r, fGHz) {
    if (!(fGHz > 0)) return { err: 'Enter a frequency above zero.' };
    const fq = fGHz * 1e9, k = propagating(r.ms, fq);
    return {
      fGHz,
      modes: r.ms.slice(0, k).map((m) => Object.assign({}, m, at(m, fq))),
      atCut: r.ms.slice(k).filter((m) => at(m, fq).st === 'cut'),
    };
  }

  function range(r, f1GHz, f2GHz) {
    if (!(f1GHz >= 0) || !(f2GHz >= 0)) return { err: 'Enter non-negative bounds.' };
    const lo = Math.min(f1GHz, f2GHz), hi = Math.max(f1GHz, f2GHz);
    const l = lowb(r.ms, lo * 1e9 * (1 - 1e-12)), h = upb(r.ms, hi * 1e9 * (1 + 1e-12));
    return { f1GHz: lo, f2GHz: hi, modes: r.ms.slice(l, h) };
  }

  root.WG = { C0, analyse, find, belowFreq, range, at, field };
})(typeof window !== 'undefined' ? window : globalThis);
