# Rectangular Waveguide Propagation Analyser (ECT 307)

Interactive web analyser for rectangular waveguide propagation characteristics — built for **ECT 307 (Microwave Engineering)**, IIIT Kota (B.Tech ECE, Semester V).

## Team

| Name | Roll Number |
|---|---|
| Aayush Mittal | `2024KUEC2001` |
| Parijat Biswas | `2024KUEC2002` |
| Vidit Kumawat | `2024KUEC2009` |
| Kartik Acharya | `2024KUEC2040` |
| Neha Chaudhary | `2024KUEC2043` |

## What It Does (Parts A–E)

1. **Part A — Geometry & Mode Generation:** Accepts broad wall $a$ (mm), narrow wall $b$ (mm), operating frequency $f$ (GHz), and maximum indices $m_{\max}, n_{\max}$. Validates inputs, warns on $b > a$ or $a = b$, generates all valid $\text{TE}_{mn}$ and $\text{TM}_{mn}$ modes without duplicates, and verifies counts against $(M+1)(N+1)-1$ and $M \cdot N$.
2. **Part B — Cutoff Ranking & Degeneracy:** Computes $f_{c,mn} = \frac{c}{2}\sqrt{(m/a)^2 + (n/b)^2}$, sorts once with a hand-written stable merge sort ($O(N \log N)$ time, $O(N)$ space), identifies the dominant mode and first 5 modes, and detects both exact ($|\Delta f_c| \le 10^{-6}\text{ GHz}$) and near ($\le 0.1\%$) degenerate groups in an $O(N)$ adjacent scan.
3. **Part C — Propagation at $f$:** Computes the master factor $s = \sqrt{1 - (f_c/f)^2}$ once per propagating mode and derives $\beta$, $\lambda_g$, $v_p$, $v_g$, and wave impedance ($Z_{\text{TE}}$ or $Z_{\text{TM}}$). Computes attenuation $\alpha$ for evanescent modes, handles $f = f_c$ (`At cutoff`), identifies the propagating mode(s) with highest $v_p$ and lowest $v_g$, and runs live prefix and $v_p \cdot v_g = c^2$ checks.
4. **Part D — Search & Filter:**
   - Exact mode lookup (`TE10`, `TM11`, `TE(1,10)`) via $O(1)$ hash map keyed on `(type, m, n)`
   - Modes propagating at an arbitrary frequency $f'$ ($f_c < f'$) via $O(\log N)$ binary search
   - Modes with cutoff in $[f_1, f_2]$ via $O(\log N + k)$ lower/upper binary searches
5. **Visual Appendix:** Interactive 3D transverse $E$-field point-cloud visualizer and frequency slider to watch modes transition across cutoff.

## Constants & Conventions

- Air-filled rectangular waveguide, perfectly conducting walls, propagation along $+z$.
- Exact speed of light $c = 299{,}792{,}458\text{ m/s}$ and free-space impedance $\eta_0 = 376.730313\ \Omega$ (note: textbooks using $c = 3 \times 10^8\text{ m/s}$ differ by $\sim 0.06\%$, e.g. $6.561\text{ GHz}$ vs. $6.557\text{ GHz}$ for WR-90 $\text{TE}_{10}$).
- All internal calculations use SI units; mm and GHz are used only at input/output boundaries.

## Run Locally & Verify

Open [site/index.html](site/index.html) directly in a browser, or serve `site/` locally:

```powershell
python -m http.server 8080 -d site
```

Run the 6-benchmark verification suite (WR-90 at 10/18/5 GHz, Square $20 \times 20$, $2{:}1$ $30 \times 15$, $25 \times 10$ at 9 GHz) with Node.js:

```powershell
node site/check.js
```

## Architecture

| Module | Role | Interface / Seam |
|---|---|---|
| [site/engine.js](site/engine.js) (`WG`) | Deep module — physics, merge sort, degeneracy scan, propagation, search | `C0`, `analyse`, `find`, `belowFreq`, `range`, `at`, `field` |
| [site/views.js](site/views.js) (`WGV`) | Pure HTML adapter — tables, SVG cutoff ladder, search summaries | `summary`, `ladder`, `modesList`, `cutoffs`, `atf`, `pairs`, `found`, `belowFreq`, `range` |
| [site/app.js](site/app.js) | DOM & `<canvas>` adapter — inputs, live checks, 3D field point-cloud | Browser events & `<canvas>` |
| [site/check.js](site/check.js) | Verification adapter — asserts all 6 benchmarks against `WG` | `node site/check.js` |

## Documentation

- [Domain & Design Glossary](docs/GLOSSARY.md)
- [ADR-001: Deep Engine Seam & Checker-First Layout](docs/ADR-001-architecture.md)
