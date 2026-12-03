const { sin, cos, abs, exp, hypot, max, min, PI, sqrt } = Math;
const mix = (a, b, t) => a + (b - a) * t,
  clamp = (t, a = 0, b = 1) => max(a, min(b, t));
function smooth(a, b, v) {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}
let seed = 86543;
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const bell = (x) => exp(-x * x);
function height(x, z) {
  const crest = z - 0.32 * x - 5 * sin(x * 0.045);
  return (
    9 * bell(crest / 39) +
    4.4 * cos(x * 0.041 + z * 0.022) +
    3 * sin(z * 0.07 + x * 0.014) +
    1.6 * sin(x * 0.08 - z * 0.038) +
    2.3 * cos(x * 0.121 + z * 0.039) * smooth(11, 39, z)
  );
}
// A long lens compresses the valley. Convert control points sketched in the
// middle camera to world coordinates once. All later views use real geometry.
const pitch0 = 0.48,
  distance0 = 320,
  span = 70,
  home = height(0, 0);
function locate(u, v) {
  let a = -390,
    b = 241,
    x,
    z;
  for (let i = 0; i < 27; i++) {
    const d = (a + b) * 0.5,
      scale = (span / 813) * (1 - d / distance0);
    x = (u - 704) * scale;
    z = (v - 423) * scale * sin(pitch0) + d * cos(pitch0);
    if (home + (423 - v) * scale * cos(pitch0) + d * sin(pitch0) > height(x, z)) b = d;
    else a = d;
  }
  return [x, z];
}
const points = (s) =>
  s
    .trim()
    .split(/\s+/)
    .map((pair) => locate(...pair.split(",").map(Number)));
const lane = points(
  "1610,980 1240,764 1100,674 968,583 854,490 770,446 704,423 630,396 576,362 469,332 390,322 316,326 227,298 99,249 -80,116 -410,-100",
);
const cumulative = [0];
for (let i = 1; i < lane.length; i++)
  cumulative.push(cumulative[i - 1] + hypot(...lane[i].map((n, j) => n - lane[i - 1][j])));
function route(s) {
  const d = clamp(s + cumulative[6], 0.001, cumulative.at(-1) - 0.001);
  const k = cumulative.findIndex((n) => n > d);
  return lane[k - 1].map((n, j) =>
    mix(n, lane[k][j], (d - cumulative[k - 1]) / (cumulative[k] - cumulative[k - 1])),
  );
}
function buildLand() {
  const N = 4096,
    extent = 448,
    a = document.createElement("canvas");
  a.width = a.height = N;
  const c = a.getContext("2d", { alpha: false });
  c.translate(N * 0.5, N * 0.5);
  c.scale(N / extent, N / extent);
  const zone = (i) => "rgb(" + i * 16 + ",0,0)";
  function trace(pts) {
    c.beginPath();
    pts.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
  }
  function plot(id, pts) {
    trace(pts);
    c.fillStyle = zone(id);
    c.fill();
  }
  // Extra fields around the sides of the reference view.
  const lattice = Array.from({ length: 15 }, (_, i) =>
    Array.from({ length: 10 }, (_, j) => [j * 60 - 270 + 22 * rnd(), i * 39 - 270 + 14 * rnd()]),
  );
  const outside = [];
  for (let i = 1; i < 15; i++)
    for (let j = 1; j < 10; j++) {
      const p = [lattice[i - 1][j - 1], lattice[i - 1][j], lattice[i][j], lattice[i][j - 1]];
      plot([1, 2, 3, 4, 6, 7, 8, 10][Math.floor(rnd() * 8)], p);
      if (rnd() < 0.52) outside.push(p.slice(0, 2));
    }
  const fields = [
    [3, "-190,-65 1520,-58 1760,730 -255,889"],
    [10, "-150,91 119,0 603,-40 558,5 81,49"],
    [6, "21,75 532,3 812,16 1047,147 342,111"],
    [7, "504,-23 865,-24 1180,60 992,103"],
    [4, "-48,68 451,110 641,222 27,207"],
    [2, "453,110 809,130 939,221 523,213"],
    [11, "1111,206 1331,83 1472,-8 1550,180"],
    [10, "1488,50 1563,202 1385,193"],
    [1, "65,197 337,201 667,227 1050,231 1183,244 512,317 287,328 132,263"],
    [6, "436,322 780,280 1127,248 1372,184 1800,163 1618,485 1285,526 896,440"],
    [8, "790,506 1320,492 1625,418 1823,921 1444,991"],
    [7, "337,329 485,313 777,342 1112,433 1374,483 1371,529 962,524 837,533"],
    [4, "-307,-10 55,207 270,315 447,342 567,352 696,405 823,446 972,578 1318,797 1650,989 -401,986"],
    [5, "-195,458 95,555 220,537 655,548 807,619 739,800 529,985 -391,1020"],
    [2, "776,597 992,755 1197,905 659,987 702,784"],
    [9, "-194,443 59,311 233,341 276,424 106,530 42,777 -130,878"],
    [9, "125,520 248,464 333,482 415,455 569,488 603,542 410,534 288,562"],
    [
      12,
      "497,675 530,654 558,672 627,643 651,648 685,633 724,680 716,702 666,714 676,728 613,752 510,834 487,811 574,728 519,692",
    ],
    [12, "613,864 773,710 804,687 831,682 785,754 807,738 788,768 699,839"],
    [13, "417,135 478,139 493,150 416,145"],
  ];
  for (const [id, p] of fields) plot(id, points(p));
  const pixels = c.getImageData(0, 0, N, N).data;
  function idAt(x, z) {
    return pixels[4 * (Math.floor((z / extent + 0.5) * N) * N + Math.floor((x / extent + 0.5) * N))] / 16;
  }
  c.globalCompositeOperation = "lighten";
  c.lineJoin = "round";
  c.lineCap = "round";
  function path(pts, w, k, shift = 0) {
    c.save();
    c.translate(shift, 0);
    trace(pts);
    c.strokeStyle = "rgb(0,0," + k + ")";
    c.lineWidth = w;
    c.stroke();
    c.restore();
  }
  path(lane, 0.53, 70);
  path(lane, 0.21, 157);
  for (const [w, l, s] of [
    [0.16, 234, "1561,911 1219,738 955,552 806,446 681,399 615,360 479,320 336,326 331,310"],
    [0.14, 210, "624,395 581,360 403,321 426,330 413,350"],
    [0.19, 130, "-62,133 56,211 225,298 336,326 782,276 1117,249 1331,197 1442,64 1399,-34"],
    [0.24, 139, "1627,254 1089,407 878,485 753,525 734,568 800,697 662,872"],
    [0.18, 171, "959,548 1488,729 1635,761"],
    [0.15, 125, "1331,197 1242,224 1562,275"],
  ]) {
    path(points(s), w, l);
    if (l >= 210) path(points(s), w, l, 0.32);
  }
  const dots = [];
  function shade(x, z, w, h, k) {
    c.fillStyle = "rgb(0," + k + ",0)";
    c.beginPath();
    c.ellipse(x, z, w, h, 0.16, 0, 2 * PI);
    c.fill();
  }
  function bush(x, z, h, rock = false) {
    if (abs(x) > 210 || abs(z) > 210) return;
    const y = height(x, z),
      hue = rnd(),
      tone = rnd();
    shade(x - 0.5 * h, z - 0.12 * h, 0.94 * h, 0.41 * h, 158);
    shade(x - 0.18 * h, z - 0.05 * h, 0.61 * h, 0.34 * h, 222);
    const wide = 0.88 + 0.55 * rnd(),
      tall = rock ? 0.54 : 0.97;
    const number = rock ? 7 : h > 1.5 ? 42 : 15;
    for (let j = 0; j < number; j++) {
      const lon = rnd() * 6.28,
        u = 2 * rnd() - 1,
        r = sqrt(1 - u * u) * (0.63 + 0.36 * rnd());
      const dx = cos(lon) * r,
        dz = sin(lon) * r;
      const size = j === 0 ? 0.38 : mix(0.125, 0.245, rnd());
      const t = clamp(0.205 + 0.34 * dx + 0.24 * u - 0.09 * dz + 0.32 * tone + 0.26 * (rnd() - 0.5));
      const rgb = rock
        ? [54 + t * 54, 62 + t * 56, 47 + t * 45]
        : [24 + (47 + hue * 25) * t, 43 + (67 + hue * 14) * t, 44 + 23 * t - hue * 15];
      dots.push(
        x + (j ? dx * h * 0.38 * wide : 0),
        y + h * (0.43 + (j ? u * 0.35 : 0)) * tall,
        z + (j ? dz * h * 0.38 : 0),
        size * h,
        ...rgb,
        1,
      );
    }
  }
  function row(pts, h, spread, out = false) {
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1],
        dx = pts[i][0] - x,
        dz = pts[i][1] - z,
        len = hypot(dx, dz);
      for (let s = 0; s < len; s += h * (0.28 + rnd() * 0.32)) {
        const X = x + (s * dx) / len + (rnd() - 0.5) * spread,
          Z = z + (s * dz) / len + (rnd() - 0.5) * spread;
        if (!out || X < -80 || X > 95 || Z < -148 || Z > 68) bush(X, Z, h * (0.56 + rnd() * 0.67));
      }
    }
  }
  outside.forEach((p) => row(p, 3, 1.5, true));
  for (const [h, w, s] of [
    [4.6, 2, "32,80 376,101 707,118 991,137"],
    [4.4, 1.8, "404,212 642,225 953,223"],
    [1, 0.6, "942,225 1047,226 1111,234"],
    [2, 1, "1065,244 1243,209 1271,190"],
    [3.6, 3, "1252,202 1140,205 1086,197 1134,162 1347,95 1384,48 1312,29 1276,7 1424,-45"],
    [1.9, 1, "932,544 1100,665"],
    [2, 1, "1214,754 1495,934"],
    [1, 0.9, "449,114 671,122 808,134"],
    [1.6, 0.7, "964,20 1104,55"],
    [1.7, 2, "225,384 369,340 446,365"],
    [3, 2, "224,358 111,444 -126,691"],
    [4.4, 4, "-600,229 -246,306 18,361"],
    [3.6, 3, "-794,19 -338,93 -128,310"],
  ])
    row(points(s), h, w);
  for (let i = 0; i < 7000; i++) {
    const x = -92 + rnd() * 125,
      z = -31 + rnd() * 91,
      id = idAt(x, z);
    if (id === 9 && rnd() < 0.45) bush(x, z, (x < -39 ? 5.3 : 1.26) * (0.31 + 0.91 * rnd()));
    else if (id === 12 && rnd() < 0.37) bush(x, z, 1.2 * rnd() + 0.3, true);
    else if (
      (id === 4 || id === 5) &&
      rnd() < 0.021 &&
      lane.slice(1).every(([b, d], i) => {
        const [a, c] = lane[i],
          t = clamp(((x - a) * (b - a) + (z - c) * (d - c)) / ((b - a) ** 2 + (d - c) ** 2));
        return hypot(x - mix(a, b, t), z - mix(c, d, t)) > 1.3;
      })
    )
      bush(x, z, 0.26 + 1.03 * rnd(), rnd() < 0.44);
  }
  for (const [u, v, h] of [
    [509, 305, 2.9],
    [527, 309, 1.8],
    [1013, 601, 3.7],
    [839, 533, 1.6],
    [617, 427, 0.73],
    [732, 466, 1],
    [358, 326, 1.2],
  ])
    bush(...locate(u, v), h);
  return { map: a, dots: new Float32Array(dots) };
}
