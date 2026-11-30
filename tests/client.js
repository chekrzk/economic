const assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const { defaults, stockDefaults, capital, project, irr } = require("../model");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "economics-"));
try {
  execFileSync("Rscript", ["tests/model.R", dir], { stdio: "inherit" });
  const cases = [
    {},
    { g: 2, s: 2, r: 25, k1: defaults.k1 * 1.3, k2: defaults.k2 * 1.3 },
    {
      extended: true,
      service: 1200,
      price: -2,
      decline: 1,
      wc: 200,
      salvage: 300,
      a: 40,
    },
    { r: 0 },
    { g: 0, s: 0, a: 0 },
    { k1: 0, k2: 0 },
  ];
  cases.forEach((change, i) => {
    const { rows, ...metrics } = project({ ...defaults, ...change });
    const [head, ...lines] = fs.readFileSync(
      path.join(dir, (i + 1) + ".csv"),
      "utf8",
    ).trim().split(/\r?\n/);
    const keys = head.replaceAll('"', "").split(",");
    lines.forEach((line, t) =>
      line.split(",").forEach((s, j) => {
        const val = { ...rows[t], ...metrics }[keys[j]];
        if (s === "NA") assert.equal(val, null);
        else {assert.ok(
            Math.abs(val - Number(s)) < 1e-7,
            keys[j] + " year " + (t + 1),
          );}
      })
    );
  });
  assert.deepEqual(Object.values(capital(stockDefaults)), [
    5,
    20,
    100,
    80,
    20,
    25,
    6,
    60,
    1 / 6,
    300,
    2700,
    360 / 54,
    40,
    2000,
    2,
    1.5,
    .25,
  ]);
  assert.throws(() => project({ ...defaults, T: 0 }), RangeError);
  assert.throws(() => capital({ ...stockDefaults, days: 0 }), RangeError);
  const coursework = [
    [4, 8, 15, 1, 1310285.38],
    [8, 4, 15, 1, 1454113.02],
    [3, 3, 15, 1, 623235.21],
    [8, 8, 25, 1, 1289757.18],
    [8, 8, 15, 1.3, 1999278.87],
    [2, 2, 25, 1.3, 221706.03],
  ];
  for (const [g, s, r, mult, expected] of coursework) {
    const result = project({
      ...defaults,
      g,
      s,
      r,
      k1: defaults.k1 * mult,
      k2: defaults.k2 * mult,
    });
    assert.ok(Math.abs(result.npv - expected) < 0.01);
  }
  assert.equal(irr([-1, 3, -1]), null);
  assert.equal(irr([1, 2]), null);
  console.log(
    "R / JavaScript parity passed for all annual rows and indicators in six cases.",
  );
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
