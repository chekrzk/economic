const defaults = {
  q: 29500,
  g: 8,
  c: 21180,
  s: 8,
  p: 35500,
  r: 15,
  tax: 25,
  k1: 188411.4,
  k2: 72818.6,
  a: 33.3,
  L: 3,
  T: 10,
  extended: false,
  service: 0,
  price: 0,
  decline: 0,
  wc: 0,
  salvage: 0,
};
const stockDefaults = {
  annual: 1800,
  days: 360,
  current: 12,
  prep: 2,
  safety: 6,
  target: 8,
  daily: 5,
  cycle: 10,
  factor: 0.5,
  sales: 18000,
  assets: 3000,
  after: 54,
  dio: 35,
  dso: 25,
  dpo: 20,
  oa: 4000,
  ko: 2000,
  inventory: 1000,
  cash: 350,
  securities: 150,
};
function checkNumbers(values, schema) {
  for (const key of Object.keys(schema)) {
    if (key === "extended") continue;
    if (!Number.isFinite(values[key]) || (key !== "price" && values[key] < 0)) {
      throw new RangeError("Недопустимое значение параметра " + key);
    }
  }
}
function capital(x) {
  checkNumbers(x, stockDefaults);
  if (Math.min(x.days, x.assets, x.sales, x.after) <= 0 || x.factor > 1) {
    throw new RangeError(
      "Проверьте длительность периода, капитал, выручку и коэффициент нарастания.",
    );
  }
  const use = x.annual / x.days,
    norm = x.current + x.prep + x.safety,
    turn = x.sales / x.assets,
    duration = x.days / turn;
  return {
    use,
    norm,
    stock: use * norm,
    optimized: use * (x.target + x.prep + x.safety),
    saved: use * (x.current - x.target),
    wip: x.daily * x.cycle * x.factor,
    turn,
    duration,
    fixed: 1 / turn,
    released: x.sales / x.days * (duration - x.after),
    newAssets: x.sales / x.days * x.after,
    newTurn: x.days / x.after,
    ccc: x.dio + x.dso - x.dpo,
    net: x.oa - x.ko,
    currentRatio: x.ko ? x.oa / x.ko : null,
    quick: x.ko ? (x.oa - x.inventory) / x.ko : null,
    absolute: x.ko ? (x.cash + x.securities) / x.ko : null,
  };
}
function npv(flows, rate) {
  return flows.reduceRight((v, cf) => cf + v / (1 + rate), 0);
}
function irr(flows) {
  const signs = flows.filter(Boolean).map(Math.sign);
  if (signs.filter((v, i) => i && v !== signs[i - 1]).length !== 1) return null;
  let low = -0.999999, high = 1;
  const sign = Math.sign(npv(flows, low));
  while (Math.sign(npv(flows, high)) === sign && high < 1e12) {
    high = 2 * high + 1;
  }
  if (Math.sign(npv(flows, high)) === sign) return null;
  for (let i = 0; i < 120; i++) {
    const mid = (low + high) / 2;
    if (Math.sign(npv(flows, mid)) === sign) low = mid;
    else high = mid;
  }
  return 100 * (low + high) / 2;
}
function project(x) {
  checkNumbers(x, defaults);
  if (
    !Number.isInteger(x.T) || x.T < 2 || x.T > 30 || !Number.isInteger(x.L) ||
    x.L < 1 || x.price <= -100 || Math.max(x.s, x.tax, x.a, x.decline) > 100
  ) {
    throw new RangeError(
      "Проверьте горизонт, период амортизации и процентные ставки.",
    );
  }
  let cumulative = 0, pvK = 0, payback = null;
  const rows = [];
  for (let t = 1; t <= x.T; t++) {
    const ext = x.extended,
      q = x.q * (1 + x.g / 100) ** t,
      c = x.c * (1 - x.s / 100) ** t,
      p = x.p * (ext ? (1 + x.price / 100) ** t : 1),
      baseQ = x.q * (ext ? (1 - x.decline / 100) ** t : 1);
    const profit = (p - c) * q / 1000,
      base = (p - x.c) * baseQ / 1000,
      k = t === 1 ? x.k1 : t === 2 ? x.k2 : 0;
    const amort = (amount, age) =>
      age < 0 || age >= x.L
        ? 0
        : amount * (ext
          ? Math.min(x.a / 100, Math.max(0, 1 - age * x.a / 100))
          : x.a / 100);
    const a1 = amort(x.k1, t - 1), a2 = amort(x.k2, t - 2), a = a1 + a2;
    const net = (profit - base - (ext ? x.service + a : 0)) * (1 - x.tax / 100),
      cf = net + a - k + (ext ? -x.wc + (t === x.T ? x.salvage : 0) : 0);
    const discount = (1 + x.r / 100) ** (1 - t),
      dcf = cf * discount,
      prev = cumulative;
    cumulative += dcf;
    pvK += k * discount;
    if (payback === null && cumulative >= 0 && (prev < 0 || t === 1 && k > 0)) {
      payback = t === 1 ? 1 : t - 1 - prev / dcf;
    }
    rows.push({
      t,
      q,
      baseQ,
      c,
      profit,
      base,
      net,
      a1,
      a2,
      k,
      cf,
      discount,
      dcf,
      cumulative,
    });
  }
  return {
    rows,
    npv: cumulative,
    pi: pvK ? 1 + cumulative / pvK : null,
    irr: irr(rows.map((v) => v.cf)),
    payback,
  };
}
if (typeof module !== "undefined") {
  module.exports = { defaults, stockDefaults, project, capital, irr, npv };
}
