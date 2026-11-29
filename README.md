# Rectangular Waveguide Propagation Analyser (ECT 307)

Interactive browser-based analyser for rectangular waveguide propagation characteristics (IIIT Kota, B.Tech ECE Semester V — ECT 307 Microwave Engineering).

**Team:** Aayush Mittal (`2024KUEC2001`), Parijat Biswas (`2024KUEC2002`), Vidit Kumawat (`2024KUEC2009`), Kartik Acharya (`2024KUEC2040`), Neha Chaudhary (`2024KUEC2043`).

## Quick Start

Open [site/index.html](site/index.html) directly in a browser, or serve it locally:

```powershell
python -m http.server 8080 -d site
```

Run the benchmark verification suite (requires Node.js):

```powershell
node site/check.js
```

## Architecture (Deep-Module Overview)

The application is structured around one **deep module** (`WG`) with a small **interface** and zero external dependencies:

| Module | Role | Interface / Seam |
|---|---|---|
| `site/engine.js` (`WG`) | **Deep Module** — physics, mode generation, stable merge sort, degeneracy scan, propagation, search | `C0`, `analyse(aMM, bMM, fGHz, M, N)`, `find(r, text)`, `belowFreq(r, fGHz)`, `range(r, f1, f2)`, `at(mode, fHz)`, `field(...)` |
| `site/views.js` (`WGV`) | Pure HTML **Adapter** — formats `WG` results into tables, SVG cutoff ladder, and search summaries | `summary`, `ladder`, `modesList`, `cutoffs`, `atf`, `pairs`, `found`, `belowFreq`, `range` |
| `site/app.js` | DOM & Canvas **Adapter** — reads form inputs, invokes `WG` + `WGV`, renders 3D field point-cloud | Browser DOM events & `<canvas>` |
| `site/check.js` | Verification **Adapter** — exercises the `WG` **seam** against 6 reference benchmarks | `node site/check.js` |

## Documentation

- [Domain & Design Glossary](docs/GLOSSARY.md)
- [ADR-001: Deep Engine Seam & Checker-First Layout](docs/ADR-001-architecture.md)
