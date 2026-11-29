# Domain & Design Glossary

## Waveguide Domain Terms

- **Broad / Narrow Wall ($a, b$)**: Inside dimensions of the rectangular waveguide in millimeters at input, converted to meters (SI) internally. Assumes $a \ge b$ so $\text{TE}_{10}$ is the dominant mode; warns if $b > a$ or $a = b$.
- **Cutoff Frequency ($f_c$)**: $f_{c,mn} = \frac{c}{2}\sqrt{(m/a)^2 + (n/b)^2}$ where $c = 299{,}792{,}458\text{ m/s}$. Independent of TE/TM label and operating frequency $f$.
- **Master Factor ($s$)**: $s = \sqrt{1 - (f_c/f)^2}$ for $f > f_c$ ($0 < s < 1$). Computed once per propagating mode; $\beta = k s$, $\lambda_g = \lambda / s$, $v_p = c / s$, $v_g = c s$, $Z_{\text{TE}} = \eta_0 / s$, and $Z_{\text{TM}} = \eta_0 s$ all derive from $s$.
- **Mode Status (`prop` / `evan` / `cut`)**:
  - `prop` (Propagating): $f_c < f$ (within $10^{-9}f$ guard).
  - `cut` (At cutoff): $|f - f_c| \le 10^{-9}f$.
  - `evan` (Evanescent): $f_c > f$; $s$ is imaginary, so only attenuation $\alpha = k_c\sqrt{1 - (f/f_c)^2}\text{ [Np/m]}$ is computed.
- **Degeneracy (Exact vs. Near)**: Distinct modes sharing cutoff frequency via TE/TM same-index ($m,n \ge 1$), square guide ($a = b$), or aspect-ratio coincidence ($a = 2b$). Exact groups use $|\Delta f_c| \le 10^{-6}\text{ GHz}$; near groups use $\le 0.1\%$ relative tolerance.

## Codebase Design Terms

- **Module**: Anything with an interface and an implementation (`WG`, `WGV`, `Cloud`).
- **Interface**: Everything a caller must know to use a module correctly: function signatures, SI vs. mm/GHz unit contracts, invariants (sorted prefix, $v_p v_g = c^2$), and performance guarantees.
- **Implementation**: The internal logic hidden behind a module's interface (precomputed `X`/`Y` tables, top-down merge sort, `Map` index, binary searches).
- **Depth**: Leverage at the interface—`WG` hides mode generation, sorting, degeneracy grouping, propagation math, and self-checks behind 7 functions.
- **Seam**: The location where `WG`'s interface lives; both the browser adapters (`app.js`, `views.js`) and the Node benchmark suite (`check.js`) cross this exact seam.
- **Adapter**: Concrete code sitting at a seam (`WGV` for HTML formatting, `app.js` for DOM/Canvas, `check.js` for Node assertions).
- **Locality**: Physics formulas, tolerances, and invariants live in `engine.js` alone—fixing a calculation there fixes the UI, the 3D field, and the benchmark suite together.
