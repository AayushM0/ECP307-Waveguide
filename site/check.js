// Lightweight verification of site/engine.js against the 6 reference benchmarks.
const assert = require('assert');
const fs = require('fs'), vm = require('vm');
vm.runInThisContext(fs.readFileSync(require('path').join(__dirname, 'engine.js'), 'utf8'));

const near = (a, b, tol = 1e-2) => assert(Math.abs(a - b) <= tol, `${a} !≈ ${b}`);

// 1. WR-90 at 10 GHz
const w10 = WG.analyse(22.86, 10.16, 10, 3, 3);
assert.strictEqual(w10.te.length, 15);
assert.strictEqual(w10.tm.length, 9);
assert(w10.countCheck.ok && w10.prefixCheck && w10.vpVgCheck);
assert.strictEqual(w10.np, 1);
assert.strictEqual(w10.ms[0].lb, 'TE10');
near(w10.ms[0].fc / 1e9, 6.557, 1e-3);
near(w10.ms[0].beta, 158.24, 0.05);
near(w10.ms[0].lg * 1e3, 39.71, 0.05);
near(w10.ms[0].z, 499.0, 0.2);
assert.strictEqual(w10.ms[3].lb, 'TE11');
assert.strictEqual(w10.ms[4].lb, 'TM11');
assert.strictEqual(w10.exact.length, 9);
assert.strictEqual(WG.belowFreq(w10, 15).modes.map((m) => m.lb).join(','), 'TE10,TE20,TE01');
assert.strictEqual(WG.range(w10, 20, 14).modes.map((m) => m.lb).join(','), 'TE01,TE11,TM11,TE30,TE21,TM21');

// 2. WR-90 at 18 GHz
const w18 = WG.analyse(22.86, 10.16, 18, 3, 3);
assert.strictEqual(w18.np, 5);
assert.strictEqual(w18.highestVp.modes.join(','), 'TE11,TM11');
assert.strictEqual(w18.lowestVg.modes.join(','), 'TE11,TM11');

// 3. WR-90 at 5 GHz
const w5 = WG.analyse(22.86, 10.16, 5, 3, 3);
assert.strictEqual(w5.np, 0);
assert.strictEqual(w5.highestVp, null);
near(w5.ms[0].alpha, 88.91, 0.1);

// 4. Square 20 x 20 mm
const sq = WG.analyse(20, 20, 10, 2, 2);
near(sq.ms[0].fc / 1e9, 7.495, 1e-3);
near(sq.ms[1].fc / 1e9, 7.495, 1e-3);

// 5. 2:1 30 x 15 mm
const r2 = WG.analyse(30, 15, 10, 2, 2);
assert(r2.exact.some((g) => g.map((m) => m.lb).join(',') === 'TE01,TE20'));

// 6. 25 x 10 mm at 9 GHz + invalid mode errors
const g25 = WG.analyse(25, 10, 9, 2, 2);
assert.strictEqual(g25.np, 1);
near(g25.ms[0].lg * 1e3, 44.67, 0.05);
assert(WG.find(w10, 'TE00').err);
assert(WG.find(w10, 'TM01').err);
assert(WG.find(w10, 'TE(1,10)').err.includes('outside'));

console.log('All 6 benchmark suites passed.');
