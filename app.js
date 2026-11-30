const $ = (s) => document.querySelector(s);
const pages = [
    "Обзор",
    "Оборотные средства",
    "Инвестиции",
    "Сценарии",
    "Теория и формулы",
  ],
  ids = ["overview", "capital", "investment", "scenarios", "theory"],
  icons = ["▦", "◫", "⌁", "≋", "▤"];
const descriptions = [
  "Интерактивные модели оборотного капитала и инвестиционной эффективности цифрового двойника месторождения.",
  "Оцените потребность в финансировании запасов и эффект ускорения оборота.",
  "Изменяйте параметры и прослеживайте путь от дополнительной добычи до денежного потока.",
  "Сравните эффект производственных и финансовых допущений на одном горизонте.",
  "Разберите расчёт по шагам на данных текущего варианта.",
];
const investmentLabels = [
  "Базовая добыча, тыс. т/год",
  "Прирост добычи, %",
  "Себестоимость, руб./т",
  "Снижение затрат, %",
  "Цена нефти, руб./т",
  "Дисконтирование, %",
  "Налог, %",
  "Транш 1, млн руб.",
  "Транш 2, млн руб.",
  "Амортизация, %",
  "Срок амортизации, лет",
  "Горизонт, лет",
  "Сопровождение, млн руб./год",
  "Рост цены, %",
  "Базовое падение добычи, %",
  "Прирост оборотного капитала, млн руб./год",
  "Остаточная стоимость, млн руб.",
];
const stockLabels = [
  "Материалы за год, млн руб.",
  "Дней в периоде",
  "Текущий запас, дни",
  "Подготовительный запас, дни",
  "Страховой запас, дни",
  "Целевой текущий запас, дни",
  "Затраты, млн руб./день",
  "Цикл производства, дни",
  "Коэффициент нарастания",
  "Выручка, млн руб.",
  "Средние оборотные средства, млн руб.",
  "Оборот после оптимизации, дни",
  "Запасы (DIO), дни",
  "Дебиторы (DSO), дни",
  "Поставщики (DPO), дни",
  "Оборотные активы, млн руб.",
  "Обязательства, млн руб.",
  "Запасы, млн руб.",
  "Деньги, млн руб.",
  "Ликвидные вложения, млн руб.",
];
const preset = [
  ["Базовый", 8, 8, 15, 1],
  ["Медленный рост добычи", 4, 8, 15, 1],
  ["Слабая экономия затрат", 8, 4, 15, 1],
  ["Консервативный", 3, 3, 15, 1],
  ["Высокая ставка", 8, 8, 25, 1],
  ["Рост инвестиций", 8, 8, 15, 1.3],
  ["Стресс-сценарий", 2, 2, 25, 1.3],
  ["Пользовательский", 6, 5, 18, 1],
];
const fresh = () => ({
  model: { ...defaults },
  stock: { ...stockDefaults },
  cases: preset.map((v, i) => ({
    g: v[1],
    s: v[2],
    r: v[3],
    mult: v[4],
    on: [0, 3, 6].includes(i),
  })),
  dark: false,
});
let state = fresh(), page = 0, view = "Накопленный поток";
function limits(k) {
  if (k === "T") return [2, 30, 1];
  if (k === "L") return [1, 30, 1];
  if (k === "factor") return [0, 1, .01];
  if (["g", "s", "r", "a", "tax", "decline", "price"].includes(k)) {
    return [k === "price" ? -90 : 0, 100, .1];
  }
  if (k === "mult") return [0, 10, .01];
  return [["days", "sales", "assets", "after"].includes(k) ? .01 : 0, 1e8, .01];
}
function valid(k, v) {
  const [lo, hi] = limits(k);
  return Number.isFinite(v) && v >= lo && v <= hi &&
    (!["T", "L"].includes(k) || Number.isInteger(v));
}
try {
  const data = JSON.parse(
    new URLSearchParams(location.search).get("v") ||
      localStorage.getItem("oil-lab") || "{}",
  );
  for (
    const [obj, src] of [
      [state.model, data.model],
      [state.stock, data.stock],
      ...state.cases.map((o, i) => [o, data.cases?.[i]]),
    ]
  ) {
    for (const key of Object.keys(obj)) {
      const v = src?.[key];
      if (
        typeof obj[key] === "boolean" ? typeof v === "boolean" : valid(key, v)
      ) obj[key] = v;
    }
  }
  state.dark = data.dark === true;
} catch {}
function save() {
  try {
    localStorage.setItem("oil-lab", JSON.stringify(state));
  } catch {}
  if (location.search) {
    history.replaceState(null, "", location.pathname + location.hash);
  }
}
function fields(
  obj,
  labels,
  group,
  keys = Object.keys(obj).filter((k) => k !== "extended"),
) {
  return '<div class="fields">' + keys.map((k, i) => {
    const [min, max, step] = limits(k);
    const attrs = ' data-group="' + group + '" data-key="' + k + '" min="' +
      min + '" max="' + max + '" step="' + step + '" value="' + obj[k] + '"';
    return "<label>" + labels[i] + '<input type="number"' + attrs + ">" +
      (["g", "s", "tax", "r", "a"].includes(k)
        ? '<input aria-label="' + labels[i] + '" type="range"' + attrs + ">"
        : "") +
      "</label>";
  }).join("") + "</div>";
}
function metrics(items) {
  return '<div class="metrics">' +
    items.map(([label, v, u]) =>
      '<div class="metric"><small>' + label + "</small><strong>" + v +
      "</strong><small>" + u + "</small></div>"
    ).join("") + "</div>";
}
function table(title, headers, rows) {
  return "<details><summary>" + title +
    '</summary><div class="actions"><button class="csv">Скачать CSV</button></div><div class="scroll"><table><thead><tr>' +
    headers.map((s) => "<th>" + s + "</th>").join("") + "</tr></thead><tbody>" +
    rows.map((row) =>
      "<tr>" + row.map((v) => "<td>" + v + "</td>").join("") + "</tr>"
    ).join("") + "</tbody></table></div></details>";
}
function panel(title, html) {
  return "<details><summary>" + title + "</summary>" + html + "</details>";
}
const headings = ["Экономика нефтегазового предприятия", ...pages.slice(1)];
function render() {
  page = Math.max(0, ids.indexOf(location.hash.slice(1)));
  document.documentElement.classList.toggle("dark", state.dark);
  $("nav").innerHTML = pages.map((n, i) =>
    '<a href="#' + ids[i] + '" class="' + (i === page ? "active" : "") +
    '"><span>' + icons[i] + "</span>" + n + "</a>"
  ).join("");
  $("#heading").textContent = headings[page];
  $("#intro").textContent = descriptions[page];
  $("#crumb").textContent = pages[page];
  $("#mode").textContent =
    (state.model.extended ? "Расширенная модель" : "Учебная модель") +
    "   /   Вариант 08";
  let controls = "";
  if (page === 2) {
    const keys = Object.keys(defaults).filter((k) => k !== "extended").slice(
      0,
      state.model.extended ? 17 : 12,
    );
    controls = panel(
      "Параметры инвестиционного проекта",
      '<p><label>Методика <select id="method"><option>Учебная модель</option><option ' +
        (state.model.extended ? "selected" : "") +
        ">Расширенная модель</option></select></label></p>" +
        fields(state.model, investmentLabels, "model", keys),
    );
  }
  if (page === 1) {
    controls = panel(
      "Исходные данные оборотного капитала",
      fields(state.stock, stockLabels, "stock"),
    );
  }
  if (page === 3) {
    controls = panel(
      "Выбор и настройка сценариев",
      state.cases.map((v, i) =>
        '<div><label><input type="checkbox" data-case="' + i + '" ' +
        (v.on ? "checked" : "") + "> " + preset[i][0] + "</label>" +
        fields(
          v,
          [
            "Прирост добычи, %",
            "Экономия, %",
            "Ставка, %",
            "Множитель вложений",
          ],
          i,
          ["g", "s", "r", "mult"],
        ) + "</div>"
      ).join("<hr>"),
    );
  }
  $("#controls").innerHTML = controls +
    (controls
      ? '<div class="actions"><button id="reset">Восстановить вариант № 8</button><button id="share">Скопировать ссылку</button></div><p class="error" role="status"></p>'
      : "");
  output();
}
function output() {
  const m = state.model,
    result = project(m),
    rows = result.rows,
    years = rows.map((v) => v.t),
    series = (name, k) => [name, rows.map((v) => v[k])],
    z = capital(state.stock);
  const kpis = metrics([
    [
      "Чистый дисконтированный доход",
      fmt(result.npv / 1000),
      "млрд руб. · NPV",
    ],
    ["Индекс доходности", fmt(result.pi, 4), "руб./руб. · PI"],
    ["Внутренняя норма доходности", fmt(result.irr), "% · IRR"],
    [
      "Дисконтированная окупаемость",
      result.payback == null
        ? "Не окупается за выбранный период"
        : fmt(result.payback),
      "года",
    ],
  ]);
  const tabs = [
    "Накопленный поток",
    "Добыча",
    "Себестоимость",
    "Денежные потоки",
    "Чувствительность NPV",
  ];
  let html = "";
  if (page === 0 || page === 2) {
    let graph;
    if (view === tabs[1]) {
      graph = chart("Прогноз добычи", "тыс. т", years, [
        series("Цифровой двойник", "q"),
        series("Без проекта", "baseQ"),
      ]);
    } else if (view === tabs[2]) {
      graph = chart("Удельная себестоимость", "руб./т", years, [
        series("С проектом", "c"),
        [
          "Без проекта",
          years.map(() => m.c),
        ],
      ]);
    } else if (view === tabs[3]) {
      graph = chart(
        "Денежные потоки",
        "млн руб.",
        years,
        [series("Чистый поток", "cf"), series("Дисконтированный", "dcf"), [
          "Инвестиции",
          rows.map((v) => -v.k),
        ]],
        true,
        "Год",
        { line: 1 },
      );
    } else if (view === tabs[4]) {
      const end = Math.max(40, m.r, result.irr || 0),
        rates = Array.from(
          new Set([
            ...Array.from({ length: 21 }, (_, i) => i * end / 20),
            15,
            m.r,
            ...(result.irr != null ? [result.irr] : []),
          ]),
        ).sort((a, b) => a - b);
      graph = chart(
        "NPV при изменении ставки",
        "млн руб.",
        rates.map((v) => fmt(v, 1)),
        [["NPV", rates.map((v) => npv(rows.map((row) => row.cf), v / 100))]],
        false,
        "Ставка, %",
        {
          positions: rates,
          markers: [
            { value: 15, name: "Ставка 15%" },
            ...(result.irr == null ? [] : [{
              value: result.irr,
              name: "IRR " + fmt(result.irr) + "%",
              offset: 16,
            }]),
          ],
        },
      );
    } else {graph = chart(
        "Накопленный денежный поток",
        "млрд руб.",
        years,
        [["Дисконтированный поток", rows.map((v) => v.cumulative / 1000)]],
        false,
        "Год",
        {
          area: true,
          markers: result.payback == null ? [] : [{
            value: result.payback,
            name: "Окупаемость " + fmt(result.payback) + " г.",
          }],
        },
      );}
    html = kpis +
      '<div class="row actions"><b>Динамика проекта</b><select aria-label="Показатель графика" id="view">' +
      tabs.map((v) =>
        "<option " + (v === view ? "selected" : "") + ">" + v + "</option>"
      ).join("") + "</select></div>" + graph;
    if (page === 0) {
      html += '<div class="modules">' + pages.slice(1, 4).map((v, i) =>
        '<a class="module" href="#' + ids[i + 1] + '"><b>' + v + "</b><small>" +
        [
          "Нормативы и оборачиваемость",
          "Прибыль и денежные потоки",
          "Сопоставление вариантов",
        ][i] + "</small></a>"
      ).join("") + "</div>";
    } else {html += table("Расчёт по годам", [
        "Год",
        "Добыча, тыс. т",
        "База, тыс. т",
        "Затраты, руб./т",
        "Прибыль¹",
        "Базовая прибыль¹",
        "Доп. чистая прибыль¹",
        "Аморт. I¹",
        "Аморт. II¹",
        "Инвестиции¹",
        "Поток¹",
        "Коэф. дисконта",
        "DCF¹",
        "Накопленный DCF¹",
      ], rows.map((v) => Object.values(v).map((n) => fmt(n, 4)))) +
        '<p class="note">¹ Денежные суммы в млн руб. Первый год имеет коэффициент дисконтирования 1. ' +
        (result.npv > 0
          ? "Проект проходит критерий NPV."
          : result.npv < 0
          ? "Проект не обеспечивает требуемую доходность."
          : "Проект на границе эффективности.") +
        "</p>";}
  }
  if (page === 1) {
    const x = state.stock;
    html = metrics([
      ["Норматив материалов", fmt(z.stock), "млн руб."],
      ["Оптимизация запаса", fmt(z.saved), "млн руб. высвобождается"],
      ["Длительность оборота", fmt(z.duration), "дней"],
      ["Денежный цикл", fmt(z.ccc), "дней"],
    ]) +
      chart(
        "Состав материальных запасов",
        "млн руб.",
        ["Текущий", "Подготовительный", "Страховой"],
        [["До", [x.current, x.prep, x.safety].map((v) => v * z.use)], [
          "После",
          [x.target, x.prep, x.safety].map((v) => v * z.use),
        ]],
        true,
        "Вид запаса",
      ) +
      chart(
        "Финансирование оборота",
        "млн руб.",
        ["До", "После"],
        [["Средние средства", [x.assets, z.newAssets]]],
        true,
        "Состояние",
      ) +
      chart(
        "Денежный цикл",
        "дни",
        ["Поступление", "Продажа", "Оплата поставщику", "Оплата покупателем"],
        [["День операции", [0, x.dio, x.dpo, x.dio + x.dso]]],
        true,
        "Операция",
      ) +
      table(
        "Все показатели оборотных средств",
        ["Показатель", "Значение"],
        Object.keys(z).map((k, i) => [capitalNames[i], fmt(z[k], 4)]),
      ) + '<p class="note">' + (z.net >= 0
        ? "Оборотные активы покрывают краткосрочные обязательства."
        : "Краткосрочные обязательства превышают оборотные активы.") +
      " При ускорении оборота высвобождается " + fmt(z.released) +
      " млн руб.</p>";
  }
  if (page === 3) {
    const all = state.cases.map((
        v,
        i,
      ) => [
        preset[i][0],
        project({ ...m, ...v, k1: m.k1 * v.mult, k2: m.k2 * v.mult }),
      ]
      ),
      base = all[0][1].npv,
      active = all.filter((v, i) => state.cases[i].on);
    html = active.length
      ? chart(
        "Накопленный поток по сценариям",
        "млрд руб.",
        years,
        active.map(([n, p]) => [n, p.rows.map((v) => v.cumulative / 1000)]),
      ) +
        chart(
          "Чистый дисконтированный доход",
          "млрд руб.",
          ["NPV"],
          active.map(([n, p]) => [n, [p.npv / 1000]]),
          true,
          "Сценарии",
        ) +
        table(
          "Сравнение результатов",
          [
            "Сценарий",
            "NPV, млн руб.",
            "Изменение, %",
            "PI",
            "IRR, %",
            "Окупаемость, лет",
          ],
          active.map((
            [n, p],
          ) => [
            n,
            fmt(p.npv),
            fmt(base ? (p.npv - base) / Math.abs(base) * 100 : null),
            fmt(p.pi, 4),
            fmt(p.irr),
            fmt(p.payback),
          ]),
        )
      : "<p>Выберите хотя бы один сценарий.</p>";
  }
  if (page === 4) html = theory(result, z);
  $("#output").innerHTML = html;
  if (page === 4) window.MathJax?.typesetPromise?.([$("#output")]);
}
const capitalNames = [
  "Суточный расход, млн руб.",
  "Суммарная норма, дней",
  "Норматив, млн руб.",
  "После оптимизации, млн руб.",
  "Экономия запаса, млн руб.",
  "Незавершённое производство, млн руб.",
  "Оборотов за период",
  "Длительность, дней",
  "Закрепление, руб./руб.",
  "Высвобождение, млн руб.",
  "Средства после оптимизации, млн руб.",
  "Оборотов после оптимизации",
  "Денежный цикл, дней",
  "Чистый оборотный капитал, млн руб.",
  "Текущая ликвидность",
  "Быстрая ликвидность",
  "Абсолютная ликвидность",
];
function theory(res, z) {
  const x = state.stock, m = state.model, y = res.rows[0];
  const items = [
    [
      "Материальные запасы",
      "Н = (М / Д) × (Т + П + С)",
      "Годовой расход М делим на дни периода Д. Складываем текущий, подготовительный и страховой запасы. При расходе " +
      fmt(z.use) + " млн руб. в день на " + fmt(z.norm) + " дней требуется " +
      fmt(z.stock) + " млн руб.",
    ],
    [
      "Незавершённое производство",
      "Н = З × Т × К",
      "Среднедневные затраты " + fmt(x.daily) + " млн руб. умножаем на цикл " +
      fmt(x.cycle) + " дней и коэффициент " + fmt(x.factor) +
      ". Он учитывает постепенное нарастание затрат. Связано " + fmt(z.wip) +
      " млн руб.",
    ],
    [
      "Оборачиваемость и закрепление",
      "К = В / ОС · Дₒ = Д / К · Кз = 1 / К",
      "Выручка " + fmt(x.sales) + " и средний капитал " + fmt(x.assets) +
      " млн руб. дают " + fmt(z.turn) + " оборотов по " + fmt(z.duration) +
      " дней. На рубль выручки требуется " + fmt(z.fixed, 4) +
      " руб. капитала.",
    ],
    [
      "Высвобождение капитала",
      "Э = (В / Д) × (Д₀ − Д₁)",
      "Дневная выручка умножается на сокращение оборота с " + fmt(z.duration) +
      " до " + fmt(x.after) + " дней. Высвобождается " + fmt(z.released) +
      " млн руб.",
    ],
    [
      "Денежный цикл",
      "CCC = DIO + DSO − DPO",
      "К дням хранения прибавляем ожидание оплаты покупателем и вычитаем отсрочку поставщика. Собственное финансирование требуется на " +
      fmt(z.ccc) + " дней.",
    ],
    [
      "Чистый капитал и ликвидность",
      "ЧОК = ОА − КО",
      "Из оборотных активов вычитаем краткосрочные обязательства: " +
      fmt(z.net) + " млн руб. Деление ОА на КО даёт текущую ликвидность " +
      fmt(z.currentRatio) + ". Без запасов получаем быструю " + fmt(z.quick) +
      ". Деньги и ликвидные вложения к КО дают абсолютную " + fmt(z.absolute) +
      ". Оценка зависит от отрасли.",
    ],
    [
      "Добыча и себестоимость",
      "Qₜ = Q₀(1 + g)ᵗ · Cₜ = C₀(1 − s)ᵗ",
      "Ежегодный прирост g и экономия s применяются к предыдущему году. Первый год даёт " +
      fmt(y.q) + " тыс. т при " + fmt(y.c) + " руб./т.",
    ],
    [
      "Прибыль от внедрения",
      "Пₜ = (P − Cₜ)Qₜ / 1000",
      "Маржу на тонну умножаем на добычу в тыс. т. Деление на тысячу даёт " +
      fmt(y.profit) +
      " млн руб. Доход цифрового двойника измеряем относительно базовой прибыли " +
      fmt(y.base) + " млн руб.",
    ],
    [
      "Амортизация и денежный поток",
      "CFₜ = ΔПч + Aₜ − Kₜ",
      "Основные средства работают несколько лет. Оборотные потребляются в производственном цикле. Амортизация распределяет стоимость основных средств по годам. В учебном режиме прирост прибыли умножаем на (1 − налог), прибавляем амортизацию активных траншей и вычитаем инвестиции. Поток первого года " +
      fmt(y.cf) + " млн руб.",
    ],
    [
      "Приведённая стоимость и индекс доходности",
      "NPV = Σ CFₜ / (1 + r)ᵗ⁻¹ · PI = 1 + NPV / PV(K)",
      "Будущие поступления дисконтируем по требуемой ставке. NPV показывает прирост стоимости " +
      fmt(res.npv) +
      " млн руб., PI — приведённые поступления на рубль инвестиций: " +
      fmt(res.pi, 4) + ".",
    ],
    [
      "Доходность и окупаемость",
      "NPV(IRR) = 0",
      "IRR — предельная ставка дисконта, при которой потоки уравновешиваются. При нескольких сменах знака значение неоднозначно. Окупаемость определяем по первому переходу накопленного потока через ноль с линейной интерполяцией. Условные данные не гарантируют доходности месторождения.",
    ],
    [
      "Расширенная методика",
      "ΔПч = (ΔП − сопровождение − A) × (1 − налог)",
      "Цена ежегодно меняется в обоих сценариях. Базовая добыча снижается. После налога амортизация возвращается в поток, списание ограничено стоимостью транша. Ежегодный прирост оборотного капитала поглощает деньги. В конце добавляется заданная чистая остаточная стоимость. Убыток даёт немедленный налоговый эффект.",
    ],
  ];
  const math = [
    String.raw`N=(M/D)(T+P+S)`,
    String.raw`N=ZTK`,
    String.raw`K=V/OS,\quad D_o=D/K,\quad K_z=1/K`,
    String.raw`E=(V/D)(D_0-D_1)`,
    String.raw`CCC=DIO+DSO-DPO`,
    String.raw`NWC=CA-CL`,
    String.raw`Q_t=Q_0(1+g)^t,\quad C_t=C_0(1-s)^t`,
    String.raw`P_t=(P-C_t)Q_t/1000`,
    String.raw`CF_t=\Delta P_{net,t}+A_t-K_t`,
    String.raw`NPV=\sum_{t=1}^T CF_t/(1+r)^{t-1},\quad PI=1+NPV/PV(K)`,
    String.raw`NPV(IRR)=0`,
    String.raw`\Delta P_{net}=(\Delta P-S-A)(1-\tau)`,
  ];
  return items.map(([n, f, d], i) =>
    panel(
      n,
      '<div title="' + f + '">' +
        (window.MathJax?.typesetPromise ? "\\(" + math[i] + "\\)" : f) +
        "</div><p>" + d + "</p>",
    )
  ).join("");
}
function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
document.addEventListener("input", (e) => {
  const el = e.target, k = el.dataset.key;
  if (!k) return;
  const v = el.valueAsNumber;
  if (!valid(k, v)) {
    $(".error").textContent = "Введите допустимое число от " + el.min + " до " +
      el.max + ". Отображается последний корректный расчёт.";
    return;
  }
  $(".error").textContent = "";
  const group = el.dataset.group,
    obj = state[group] || state.cases[Number(group)];
  obj[k] = v;
  document.querySelectorAll(
    '[data-group="' + group + '"][data-key="' + k + '"]',
  ).forEach((other) => {
    if (other !== el) other.value = v;
  });
  save();
  output();
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.id === "view") {
    view = el.value;
    output();
  }
  if (el.id === "method") {
    state.model.extended = el.selectedIndex === 1;
    save();
    render();
    $("#controls details").open = true;
  }
  if (el.dataset.case != null) {
    state.cases[el.dataset.case].on = el.checked;
    save();
    output();
  }
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.id === "theme") {
    state.dark = !state.dark;
    save();
    document.documentElement.classList.toggle("dark", state.dark);
  }
  if (b.id === "reset") {
    const dark = state.dark;
    state = fresh();
    state.dark = dark;
    save();
    render();
  }
  if (b.id === "share") {
    const url = new URL(location.href);
    url.searchParams.set("v", JSON.stringify(state));
    try {
      await navigator.clipboard.writeText(url.href);
      $(".error").textContent = "Ссылка скопирована.";
    } catch {
      prompt("Ссылка на расчёт", url.href);
    }
  }
  if (b.className === "csv") {
    const rows = b.closest("details").querySelectorAll("tr");
    download(
      "расчёт.csv",
      "\ufeff" +
        Array.from(
          rows,
          (r) => Array.from(r.cells, (c) => c.textContent).join(";"),
        ).join("\r\n"),
      "text/csv;charset=utf-8",
    );
  }
  if (b.className === "svg") {
    const svg = b.closest("section").querySelector("svg").cloneNode(true);
    svg.querySelectorAll("line").forEach((l) =>
      l.setAttribute("stroke", "#cccccc")
    );
    download("график.svg", svg.outerHTML, "image/svg+xml");
  }
});
addEventListener("hashchange", () => {
  render();
  scrollTo(0, 0);
});
render();
