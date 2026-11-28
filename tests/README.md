# Test cases

Each `.txt` file here is typed input for the program, one value per line, in the same order the
program asks for it. Run a test with:

```
./wg < tests/wr90_10ghz.txt
```

The input files can't contain comments: the program reads every line as an input value, so
a comment line would be treated as a wrong entry. This file explains them instead.

Input order in every file:

| Line | Meaning |
|---|---|
| 1 | broad dimension a (mm) |
| 2 | narrow dimension b (mm) |
| 3 | operating frequency f (GHz) |
| 4 | m_max |
| 5 | n_max |
| 6 onwards | Part D menu choices, ending with `0` to exit |

The expected values come from the approach PDF (`ect307-waveguide-research.pdf`, Section 05).
The program uses the exact value of c, so its numbers can differ by about 0.06% from textbooks
that use c = 3e8.

---

## wr90_10ghz.txt: standard WR-90 guide at 10 GHz (main test)

```
22.86   a = 22.86 mm (WR-90)
10.16   b = 10.16 mm
10      f = 10 GHz, inside the X-band
3       m_max = 3
3       n_max = 3
1       menu: search a mode
TE10      the dominant mode
1       menu: search a mode
TM11      a TM mode, below cutoff at 10 GHz
2       menu: modes propagating at a frequency
15        at 15 GHz
3       menu: modes with fc in a range
14        f1 = 14 GHz
20        f2 = 20 GHz
0       exit
```

What it checks: Parts A to D on the standard guide, plus all three menu options.

Expected:
- 24 modes (15 TE + 9 TM), count check OK
- First five: TE10 6.557, TE20 13.114, TE01 14.754, TE11 16.145, TM11 16.145 GHz
- Only TE10 propagates: beta = 158.24 rad/m, lambda_g = 39.71 mm, vp = 1.3245c, vg = 0.7550c, Z_TE = 499.0 ohm
- TM11 search: evanescent, alpha = 265.655 Np/m
- At 15 GHz: TE10, TE20, TE01 propagate, with parameters recalculated at 15 GHz
- Range 14 to 20 GHz: TE01, TE11, TM11, TE30, TE21, TM21

The full output is in `../sample_output_wr90_10ghz.txt`.

## wr90_18ghz.txt: WR-90 at 18 GHz (several propagating modes)

```
22.86   a (mm)
10.16   b (mm)
18      f = 18 GHz, above the cutoff of the first five modes
3       m_max
3       n_max
0       exit straight away
```

What it checks: Part C with more than one propagating mode, and ties in the extremes.

Expected:
- Exactly 5 propagate: TE10, TE20, TE01, TE11, TM11
- TE11 and TM11 share beta = 166.80 rad/m, vp = 6.78e8 m/s, vg = 1.33e8 m/s
- They differ only in impedance: Z_TE = 852.1 ohm, Z_TM = 166.6 ohm
- Highest vp and lowest vg are both reported as the pair "TE11 TM11"

## wr90_5ghz.txt: WR-90 at 5 GHz (nothing propagates)

```
22.86   a (mm)
10.16   b (mm)
5       f = 5 GHz, below the TE10 cutoff of 6.557 GHz
3       m_max
3       n_max
0       exit
```

What it checks: the evanescent branch. No NaN and no crash when every mode is below cutoff.

Expected:
- Total propagating modes: 0 of 24
- Every mode marked Evanescent, TE10 alpha = 88.91 Np/m (about 7.7 dB/cm)
- Parameter table says "none", and the highest vp / lowest vg lines are skipped

## square_20x20.txt: square guide (no unique dominant mode)

```
20      a = 20 mm
20      b = 20 mm, same as a
10      f = 10 GHz
2       m_max
2       n_max
0       exit
```

What it checks: degeneracy when a = b, and dominant mode handling when two modes tie.

Expected:
- Warning printed: a = b
- "No unique dominant mode": TE01 and TE10 both at 7.495 GHz
- Degenerate groups include TE02 = TE20 (14.990 GHz) and a group of four: TE12, TM12, TE21, TM21 (16.759 GHz)
- TE01 and TE10 both propagate at 10 GHz and tie for highest vp

## ratio2_30x15.txt: exact 2:1 guide (TE20 = TE01)

```
30      a = 30 mm
15      b = 15 mm, exactly a/2
10      f = 10 GHz
2       m_max
2       n_max
0       exit
```

What it checks: the aspect-ratio degeneracy. When a = 2b, TE20 and TE01 have the same cutoff.

Expected:
- TE10 dominant at 4.997 GHz
- Degenerate group TE01, TE20 at 9.993 GHz (on top of the usual TE/TM pairs)
- 3 modes propagate at 10 GHz. TE01 and TE20 sit just above cutoff, so their vp is very large (about 26.9c). That's correct: vp has no upper limit near cutoff.

## guide_25x10_9ghz.txt: 25 x 10 mm guide at 9 GHz

```
25      a = 25 mm
10      b = 10 mm
9       f = 9 GHz
2       m_max
2       n_max
0       exit
```

What it checks: a second, non-standard guide, compared against the approach PDF numbers.

Expected:
- TE10 5.996, TE20 11.992, TE01 14.990, TE11 = TM11 16.144 GHz
- Only TE10 propagates: lambda_g = 44.67 mm (4.47 cm), vg = 0.7458c (s = 0.745)
