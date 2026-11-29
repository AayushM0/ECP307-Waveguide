# ADR-001: Deep Engine Seam, Stable Merge Sort, and Checker-First Layout

- **Status:** Accepted
- **Date:** 2026-11-29

## Context

The ECT 307 Rectangular Waveguide Analyser requires exact physics calculations (Parts A–E), deterministic tie-ordering for degenerate modes, and immediate visibility of all graded outputs for an examiner. Originally, the web frontend led with two full-screen 3D animations and truncated tables, hiding required assignment outputs.

## Decisions

1. **Pure Deep Engine Module (`WG`) as the Single Seam**
   - All physics, sorting, degeneracy detection, propagation, and search logic live in `site/engine.js` with zero DOM dependencies.
   - Both the browser UI (`views.js` + `app.js`) and the verification suite (`site/check.js`) cross this same seam, giving **locality** for bug fixes and **leverage** for callers.
2. **Hand-Written Stable Merge Sort Over Library Sort**
   - `WG` implements a top-down merge sort ($O(N \log N)$ best/average/worst case, $O(N)$ extra space) instead of relying on runtime-dependent library sorts.
   - Stability guarantees deterministic ordering of degenerate pairs (`TE11` before `TM11`) and unlocks $O(N)$ adjacent-scan degeneracy grouping and $O(\log N)$ prefix binary search.
3. **Single Impedance Field (`z`) and Explicit Three-State Status**
   - Each mode record stores one `z` value ($Z_{\text{TE}}$ or $Z_{\text{TM}}$ by mode type) and an explicit `st` (`prop`, `evan`, `cut`) instead of `NaN` or dual impedance fields.
4. **Checker-First Section Order with Scrollable Result Panels**
   - The page orders sections as: **Analyser (`#try`) $\to$ Algorithms & Complexity (`#build`) $\to$ Benchmarks & Live Checks (`#checks`) $\to$ Visual Appendix (`#modes`)**.
   - Result tabs use bounded scrollable panels (`max-height: 360px`) with sticky table headers so all modes and degenerate groups are inspectable without bloating page height.

## Consequences

- **Positive:** Examiners immediately see inputs, Parts A–E outputs, complexity analysis, and live self-checks (`countCheck`, `prefixCheck`, `vpVgCheck`) without scrolling past 3D animations; `node site/check.js` verifies all 6 benchmarks in milliseconds with zero dependencies.
- **Trade-off:** Static HTML without JS no longer pre-renders full tables, relying on `engine.js` + `views.js` on page load.
