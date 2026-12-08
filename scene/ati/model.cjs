// Indexed character meshes built with Ink Studio. Z up, front toward -Y.
const fs = require("node:fs");
const path = require("node:path");
const { KIT } = require(path.resolve(process.argv[2])).load();
const { geometry } = KIT.procedural;
const { sin, cos, PI } = Math;
const meshes = [];
const pigments = {
  fur: "f2dfbf",
  ivory: "fff0cf",
  inside: "e5a394",
  cheek: "dfab91",
  ink: "3e3644",
  lining: "9e413e",
  coat: "d66140",
  cape: "ed8157",
  seam: "97493f",
  gold: "efbe72",
  trousers: "debf9e",
  spats: "424555",
  cuffs: "555668",
  suede: "74594f",
  sole: "493e45",
  bag: "ad7555",
  edge: "744e45",
  paper: "f9e1b6",
  harness: "64494a",
  teal: "628f8c",
  bright: "fff4d7",
};
function surface(name, mat, uCount, vCount, vertex) {
  const build = geometry.builder();
  function row(j) {
    return Array.from({ length: uCount }, (_, i) => vertex(j / vCount, (i / uCount) * 2 * PI));
  }
  let previous = row(0);
  for (let j = 1; j <= vCount; j++) {
    const next = row(j);
    for (let i = 0; i < uCount; i++) {
      const k = (i + 1) % uCount;
      build.quad(previous[i], previous[k], next[k], next[i], { owner: name, material: mat });
    }
    previous = next;
  }
  const part = geometry.toKitMesh(build.finish(), () => [1, 1, 1]);
  meshes.push({ name, material: mat, positions: [...part.pos], triangles: [...part.tri] });
}
// Cross-sections are specified by the artist. Interpolate between them with
// cubic Hermite curves to keep the outline smooth around joints and hems.
function sample(rows, t) {
  const span = rows.length - 1,
    f = Math.min(span - 1, Math.floor(t * span)),
    u = t * span - f;
  const a = rows[Math.max(0, f - 1)],
    b = rows[f],
    c = rows[f + 1],
    d = rows[Math.min(span, f + 2)];
  return b.map(
    (v, k) =>
      0.5 *
      (2 * v +
        (-a[k] + c[k]) * u +
        (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * u * u +
        (-a[k] + 3 * v - 3 * c[k] + d[k]) * u * u * u),
  );
}
function loft(name, mat, rows, waves = 0) {
  surface(name, mat, 40, (rows.length - 1) * 4, (t, a) => {
    const [x, y, z, w, h] = sample(rows, t),
      pleat = 1 + waves * sin(7 * a + 0.6 * t) * sin(t * PI);
    return [x + Math.max(0, w) * cos(a) * pleat, y + Math.max(0, h) * sin(a) * pleat, z];
  });
}
function oval(name, mat, x, y, z, w, d, h) {
  surface(name, mat, 30, 18, (t, a) => {
    const b = (t - 0.5) * PI,
      radial = t === 0 || t === 1 ? 0 : cos(b);
    return [x + w * radial * cos(a), y + d * radial * sin(a), z + h * sin(b)];
  });
}
// Long traveling stride. The nearer leg takes weight and the rear heel lifts.
for (const [side, s] of [
  ["L", -1],
  ["R", 1],
]) {
  const near = s === 1,
    hip = s * 0.165,
    knee = near ? 0.285 : -0.277,
    ky = near ? -0.185 : 0.157;
  const ankle = near ? 0.35 : -0.37,
    ay = near ? -0.332 : 0.44,
    lift = near ? 0 : 0.13;
  loft(
    "Breeches." + side,
    "trousers",
    [
      [knee, ky, 0.89 + lift, 0, 0],
      [knee, ky, 0.925 + lift, 0.105, 0.099],
      [knee, ky, 1.0 + lift, 0.126, 0.118],
      [knee - 0.012 * s, ky + 0.017, 1.065 + lift, 0.144, 0.122],
      [knee - 0.018 * s, ky, 1.125 + lift, 0.131, 0.118],
      [hip + 0.038 * s, ky * 0.62, 1.284, 0.167, 0.153],
      [hip * 0.88, 0, 1.45, 0.130, 0.132],
      [hip * 0.76, 0, 1.55, 0.104, 0.104],
      [hip * 0.76, 0, 1.60, 0, 0],
    ],
    0.035,
  );
  loft("Gaiter." + side, "spats", [
    [ankle, ay, 0.255 + lift, 0, 0],
    [ankle, ay, 0.29 + lift, 0.098, 0.103],
    [ankle, ay + 0.012, 0.38 + lift, 0.091, 0.092],
    [(ankle + knee) / 2, (ay + ky) / 2, 0.65 + lift, 0.106, 0.12],
    [knee, ky, 0.855 + lift, 0.116, 0.126],
    [knee, ky, 0.96 + lift, 0.114, 0.108],
    [knee, ky, 0.985 + lift, 0, 0],
  ]);
  loft("Gaiter binding." + side, "cuffs", [
    [knee, ky, 0.886 + lift, 0, 0],
    [knee, ky, 0.9 + lift, 0.118, 0.128],
    [knee, ky, 0.94 + lift, 0.118, 0.124],
    [knee, ky, 0.951 + lift, 0, 0],
  ]);
  loft("Boot." + side, "suede", [
    [ankle, ay - 0.082, 0.057 + lift, 0, 0],
    [ankle, ay - 0.09, 0.082 + lift, 0.121, 0.215],
    [ankle, ay - 0.09, 0.137 + lift, 0.132, 0.224],
    [ankle, ay - 0.073, 0.185 + lift, 0.123, 0.209],
    [ankle, ay - 0.027, 0.223 + lift, 0.113, 0.156],
    [ankle, ay, 0.312 + lift, 0.098, 0.11],
    [ankle, ay, 0.32 + lift, 0, 0],
  ]);
  loft("Sole." + side, "sole", [
    [ankle, ay - 0.09, 0.043 + lift, 0, 0],
    [ankle, ay - 0.09, 0.052 + lift, 0.123, 0.217],
    [ankle, ay - 0.09, 0.09 + lift, 0.126, 0.216],
    [ankle, ay - 0.09, 0.095 + lift, 0, 0],
  ]);
}
loft(
  "Tunic",
  "coat",
  [
    [0, 0.01, 1.42, 0, 0],
    [0, 0.012, 1.43, 0.325, 0.237],
    [0, 0.025, 1.51, 0.332, 0.241],
    [0, 0.027, 1.683, 0.273, 0.204],
    [0, 0.012, 1.857, 0.238, 0.172],
    [0, 0.002, 2.053, 0.275, 0.205],
    [0, 0.004, 2.177, 0.317, 0.207],
    [0, 0.015, 2.253, 0.242, 0.18],
    [0, 0.012, 2.289, 0.126, 0.126],
    [0, 0, 2.292, 0, 0],
  ],
  0.022,
);
loft("Belt", "harness", [
  [0, 0.01, 1.756, 0, 0],
  [0, 0.015, 1.768, 0.266, 0.198],
  [0, 0.014, 1.816, 0.26, 0.19],
  [0, 0.014, 1.821, 0, 0],
]);
loft("Neck", "fur", [
  [0, 0, 2.22, 0, 0],
  [0, 0.006, 2.244, 0.128, 0.124],
  [0, -0.002, 2.405, 0.127, 0.122],
  [0, 0, 2.503, 0.154, 0.134],
  [0, 0, 2.52, 0, 0],
]);
loft(
  "Capelet",
  "cape",
  [
    [0, 0.01, 1.995, 0, 0],
    [0, 0.026, 2.008, 0.353, 0.253],
    [0, 0.037, 2.062, 0.351, 0.248],
    [0, 0.038, 2.2, 0.289, 0.225],
    [0, 0.018, 2.278, 0.157, 0.156],
    [0, 0.02, 2.285, 0, 0],
  ],
  0.05,
);
loft("Cowl", "lining", [
  [0, 0, 2.224, 0, 0],
  [0, -0.004, 2.24, 0.181, 0.157],
  [0, 0.004, 2.32, 0.174, 0.16],
  [0, 0, 2.362, 0.15, 0.13],
  [0, 0, 2.37, 0, 0],
]);
// Closer arm rests on the shoulder strap. The other swings with the stride.
loft("Sleeve.R", "coat", [
  [0.333, -0.063, 1.8, 0, 0],
  [0.341, -0.06, 1.84, 0.104, 0.104],
  [0.36, -0.02, 1.91, 0.116, 0.105],
  [0.347, 0.012, 2.03, 0.113, 0.125],
  [0.276, 0.009, 2.17, 0.109, 0.121],
  [0.244, 0.005, 2.186, 0, 0],
]);
loft("Forearm.R", "coat", [
  [0.335, -0.075, 1.816, 0, 0],
  [0.338, -0.086, 1.857, 0.102, 0.099],
  [0.321, -0.153, 1.92, 0.094, 0.102],
  [0.257, -0.238, 2.01, 0.082, 0.086],
  [0.24, -0.26, 2.045, 0, 0],
]);
oval("Hand.R", "fur", 0.222, -0.248, 2.076, 0.066, 0.072, 0.09);
loft("Sleeve.L", "coat", [
  [-0.429, 0.182, 1.56, 0, 0],
  [-0.429, 0.18, 1.586, 0.073, 0.078],
  [-0.42, 0.155, 1.66, 0.085, 0.09],
  [-0.419, 0.105, 1.795, 0.1, 0.111],
  [-0.389, 0.085, 1.91, 0.104, 0.13],
  [-0.344, 0.043, 2.052, 0.108, 0.123],
  [-0.27, 0.01, 2.173, 0.113, 0.112],
  [-0.26, 0, 2.18, 0, 0],
]);
oval("Hand.L", "fur", -0.443, 0.2, 1.525, 0.062, 0.075, 0.097);
oval("Tail", "ivory", -0.006, 0.248, 1.52, 0.117, 0.129, 0.135);
loft("Head", "fur", [
  [0, -0.041, 2.364, 0, 0],
  [0, -0.067, 2.39, 0.108, 0.129],
  [0, -0.081, 2.445, 0.207, 0.195],
  [0, -0.087, 2.507, 0.274, 0.243],
  [0, -0.038, 2.58, 0.309, 0.25],
  [0, 0, 2.684, 0.304, 0.237],
  [0, 0.025, 2.798, 0.266, 0.205],
  [0, 0.035, 2.866, 0.176, 0.152],
  [0, 0.042, 2.901, 0.055, 0.046],
  [0, 0.042, 2.907, 0, 0],
]);
function makeEar(side) {
  const s = side === "R" ? 1 : -1;
  const line =
    side === "R"
      ? [
          [0.13, 0.041, 2.805],
          [0.155, 0.054, 3.03],
          [0.194, 0.12, 3.29],
          [0.272, 0.225, 3.55],
          [0.342, 0.296, 3.65],
        ]
      : [
          [-0.127, 0.042, 2.81],
          [-0.182, 0.087, 2.99],
          [-0.264, 0.21, 3.15],
          [-0.409, 0.38, 3.28],
          [-0.531, 0.505, 3.34],
        ];
  function shell(t, a) {
    const p = sample(line, t),
      w = t === 0 || t === 1 ? 0 : sin(t * PI) ** 0.65,
      turn = s * 0.21;
    const u = 0.1 * w * cos(a),
      v = 0.054 * w * sin(a);
    return [p[0] + u * cos(turn) - v * sin(turn), p[1] + u * sin(turn) + v * cos(turn), p[2] - 0.28 * u * s];
  }
  surface("Ear." + side, "fur", 36, 42, shell);
  surface("Ear lining." + side, "inside", 32, 30, (t, a) => {
    const w = t === 0 || t === 1 ? 0 : sin(t * PI) ** 0.62;
    const p = shell(0.115 + 0.78 * t, -PI / 2 + 0.81 * w * cos(a));
    return [p[0], p[1] - 0.0014 - w * 0.002 * (1 + sin(a)), p[2]];
  });
}
makeEar("L");
makeEar("R");
const dest = path.resolve(__dirname, "../../output/ati");
fs.mkdirSync(dest, { recursive: true });
fs.writeFileSync(path.join(dest, "ink-meshes.json"), JSON.stringify({ pigments, meshes }));
