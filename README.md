# Rectangular Waveguide Propagation Analyser

ECT 307 (Microwave Engineering) assignment, IIIT Kota, B.Tech ECE Semester V.

The program takes the inside dimensions of a rectangular waveguide, an operating frequency and the
maximum mode indices. It generates the valid TE and TM modes, finds their cutoff frequencies,
sorts them, works out the propagation characteristics at the operating frequency, and lets the
user search the mode list.

## Files

| File | What it is |
|---|---|
| `main.cpp` | The whole program. Commented section by section (input, Part A, B, C, D). |
| `tests/*.txt` | Saved inputs for test runs. `tests/README.md` explains each one line by line with expected results. |
| `sample_output_wr90_10ghz.txt` | Full output of `./wg < tests/wr90_10ghz.txt`, exactly as the program prints it. |
| `site/` | Front page for presenting: the mode field drawn live, and an in-browser analyser using the same formulas as `main.cpp`. Open `site/index.html`. |
| `.gitignore` | Keeps the compiled program `wg` out of git. |

## Build and run

```
g++ -std=c++17 -O2 main.cpp -o wg
./wg
```

Inputs: a (mm), b (mm), f (GHz), m_max, n_max. After the tables are printed, a menu runs for
Part D. To run a saved test case: `./wg < tests/wr90_10ghz.txt`

## Assumptions

- Air filled guide, perfectly conducting walls, propagation along +z.
- c = 299792458 m/s (exact) and eta0 = 376.730 ohm. Textbooks that use c = 3e8 get
  6.561 GHz for WR-90 TE10 where this program gives 6.557 GHz. The difference is about 0.06%.
- All calculations are done in SI units. mm and GHz are used only for input and output.

## What each part does

**A. Mode generation.** (m/a)^2 and (n/b)^2 are computed once into two arrays. Nested loops over m
and n apply the rules: TE needs m, n >= 0 and not both zero, TM needs m >= 1 and n >= 1. Each mode
is one `Mode` struct in a `vector<Mode>`, so duplicates cannot occur. The counts are checked
against (M+1)(N+1)-1 for TE and M*N for TM.

**B. Cutoff and sorting.** fc = (c/2) sqrt((m/a)^2 + (n/b)^2). TE and TM modes with the same indices
get exactly the same fc. Modes are sorted once with a hand-written merge sort:

- Time complexity is O(N log N) in the best, average and worst case. The array is halved log N times
  and each level does O(N) work to merge.
- It needs O(N) extra space for the merge buffer.
- It is stable, so modes with equal fc stay in generation order (TE11 before TM11). `std::sort`
  is not stable, which is why it is not used.

After sorting, the dominant mode is element 0 and the first five modes are elements 0 to 4.
Degenerate modes are found with one O(N) pass that compares neighbours. Exact groups use
|diff| <= 1e-6 GHz and near groups use a 0.1% relative tolerance. The two lists are printed separately.

**C. Propagation.** For each mode s = sqrt(1 - (fc/f)^2) is computed once. Then:

| Quantity | Formula |
|---|---|
| Phase constant | beta = k s |
| Guide wavelength | lambda_g = lambda / s |
| Phase velocity | vp = c / s |
| Group velocity | vg = c s |
| TE wave impedance | Z_TE = eta / s |
| TM wave impedance | Z_TM = eta s |

Each mode is marked Propagating (fc < f), Evanescent (fc > f, attenuation alpha = kc sqrt(1 - (f/fc)^2)
printed in Np/m) or At cutoff (f = fc). Since the list is sorted, the propagating modes are a prefix of
it, so a binary search gives the count. The program also checks vp * vg = c^2 for every
propagating mode.

**D. Search.**

| Query | Method | Cost |
|---|---|---|
| A single mode, e.g. TE10 | `unordered_map` keyed on (type, m, n) | O(1) average |
| Modes propagating at a frequency (fc below it), with parameters recalculated at that frequency | binary search | O(log N) to find them |
| Modes with fc in [f1, f2] | lower and upper bound binary search | O(log N + k) |

The map key is (type, m, n) rather than the text label, because a label like "TE110" could mean
m = 11, n = 0 or m = 1, n = 10. Labels with an index above 9 are printed as TE(1,10).

**E. Output.** The program prints the TE and TM mode lists, a cutoff table sorted in ascending
order, the dominant mode and first five modes, degenerate groups, the propagation status of every
mode, and the propagation parameters of the propagating modes.

## Validation

| Case | Expected | Program |
|---|---|---|
| WR-90 (22.86 x 10.16 mm), first five | TE10 6.557, TE20 13.114, TE01 14.754, TE11 = TM11 16.145 GHz | matches |
| WR-90 at 10 GHz | only TE10, beta = 158.24 rad/m, lambda_g = 39.71 mm, vp = 1.324c, vg = 0.755c, Z_TE = 499.0 ohm | matches |
| WR-90 at 18 GHz | 5 modes, TE11/TM11 beta = 166.80, Z_TE = 852 ohm, Z_TM = 167 ohm | matches |
| WR-90 at 5 GHz | nothing propagates, TE10 alpha about 89 Np/m | 0 modes, alpha = 88.91 Np/m |
| Square 20 x 20 mm | TE10 = TE01 = 7.495 GHz, no unique dominant mode | matches |
| 30 x 15 mm (2:1) | TE20 = TE01 = 9.993 GHz | matches |
| 25 x 10 mm at 9 GHz | TE10 6.0 GHz, lambda_g = 44.7 mm | 5.996 GHz, 44.67 mm |
| WR-284 (72.14 x 34.04 mm) | fc,10 = 2.078 GHz | 2.078 GHz |

Test inputs are in `tests/`, explained in `tests/README.md`. `sample_output_wr90_10ghz.txt` is a full run of the first case.
