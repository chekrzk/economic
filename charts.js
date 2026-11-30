const fmt = (v, n = 2) =>
  v == null
    ? "Не определено"
    : v.toLocaleString("ru-RU", { maximumFractionDigits: n });
const colors = [
  "#108e80",
  "#5185ac",
  "#c28a37",
  "#9b6aa7",
  "#d06c60",
  "#659454",
  "#676db1",
  "#88834d",
];
function chart(
  title,
  unit,
  labels,
  series,
  bars = false,
  xlabel = "Год",
  options = {},
) {
  const values = series.flatMap((s) => s[1]),
    min = Math.min(0, ...values),
    max = Math.max(0, ...values),
    span = max - min || 1;
  const W = 900,
    H = 255,
    left = 84,
    right = 22,
    top = 18,
    bottom = 210,
    w = W - left - right;
  const positions = options.positions;
  const x = (i) =>
      positions
        ? left +
          w * (positions[i] - positions[0]) /
            (positions.at(-1) - positions[0] || 1)
        : left + w * (i + .5) / labels.length,
    y = (v) => bottom - (bottom - top) * (v - min) / span;
  let shapes = "";
  for (let j = 0; j <= 4; j++) {
    const v = min + span * j / 4;
    shapes += '<line x1="' + left + '" x2="' + (W - right) + '" y1="' + y(v) +
      '" y2="' + y(v) + '"/><text x="' + (left - 8) + '" y="' + (y(v) + 4) +
      '" text-anchor="end">' + fmt(v, 0) + "</text>";
  }
  if (options.area) {
    const points = series[0][1].map((v, i) => x(i) + "," + y(v)).join(" ");
    shapes += '<polygon fill="#168c78" opacity=".13" points="' + x(0) + "," +
      y(0) + " " + points + " " + x(labels.length - 1) + "," + y(0) + '"/>';
    shapes += '<rect x="' + left + '" y="' + y(0) + '" width="' + w +
      '" height="' + (bottom - y(0)) + '" fill="#c66855" opacity=".1"/>';
  }
  shapes += '<path d="M ' + left + " " + y(0) + " h " + w +
    '" stroke="#789095" stroke-dasharray="4 4"/>';
  series.forEach(([name, arr], j) => {
    const color = colors[j % colors.length],
      bw = w / labels.length * .7 / series.length;
    const line = !bars || options.line === j;
    if (line) {
      shapes += '<polyline fill="none" stroke="' + color +
        '" stroke-width="3" points="' + arr.map((v, i) =>
          x(i) + "," + y(v)
        ).join(" ") + '"/>';
    }
    arr.forEach((v, i) => {
      const tip = "<title>" + name + " · " + labels[i] + " · " + fmt(v) + " " +
        unit + "</title>";
      shapes += !line
        ? '<rect fill="' + color + '" x="' +
          (x(i) + (j - series.length / 2) * bw) + '" y="' +
          Math.min(y(0), y(v)) + '" width="' + bw + '" height="' +
          Math.max(.4, Math.abs(y(v) - y(0))) + '">' + tip + "</rect>"
        : '<circle fill="' + color + '" cx="' + x(i) + '" cy="' + y(v) +
          '" r="3">' + tip + "</circle>";
    });
  });
  for (const marker of options.markers || []) {
    const px = positions
      ? left +
        w * (marker.value - positions[0]) /
          (positions.at(-1) - positions[0] || 1)
      : x(marker.value - 1);
    shapes += '<path d="M ' + px + " " + top + " V " + bottom +
      '" stroke="#947539" stroke-dasharray="3 4"/><text x="' +
      Math.min(W - 130, px + 6) + '" y="' + (top + 14 + (marker.offset || 0)) +
      '">' + marker.name + "</text>";
  }
  labels.forEach((v, i) => {
    if (i % Math.ceil(labels.length / 12) === 0 || i === labels.length - 1) {
      shapes += '<text x="' + x(i) + '" y="233" text-anchor="middle">' + v +
        "</text>";
    }
  });
  return '<section class="box"><div class="row"><h2>' + title +
    '</h2><button class="svg">SVG</button></div><small class="unit">' + unit +
    '</small><div class="plot"><svg class="chart" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 255" role="img" aria-label="' +
    title + '">' + shapes +
    '</svg></div><div class="row"><div class="legend">' +
    series.map(([n], i) =>
      '<span><i style="background:' + colors[i % 8] + '"></i>' + n + "</span>"
    ).join("") + "</div><small>" + xlabel + "</small></div></section>";
}
