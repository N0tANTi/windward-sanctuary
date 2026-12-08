// Bake a joint-local Ink Studio point cloud, as in Greenway and Fogford.
// Run with Node 24: node scene/ati/ink/build.cjs <Ink Studio checkout>
const fs = require("node:fs");
const path = require("node:path");
const ink = require(path.resolve(process.argv[2])).load();
const dest = path.resolve(__dirname, "../../../output/ati/ink");
const TAU = Math.PI * 2;
const colors = [
  "ede2d4 f8f0e3 fff8ea fffaf1",
  "d88435 ef9b34 ffaa36 ffb746",
  "e9a72c f6bd37 ffcc44 ffda62",
  "67924d 82a84e 9bbb58 b1cc72",
  "d79736 e6a437 f5ad3f ffb650",
].flatMap((row) => row.split(" ").map((c) => parseInt(c, 16)));
const parts = [];

// Inflate a hand-shaped outline into a closed volume. Radial lookup keeps the
// same profile for distance queries and sampling. The front and back meet with
// an elliptical section; ears and paws keep their thickness on a side view.
function volume(points, depth, exponent = 2.5) {
  const curve = [];
  for (let i = 0; i < points.length; i++) {
    const at = (k) => points[(i + k + points.length) % points.length];
    const [a, b, c, d] = [-1, 0, 1, 2].map(at);
    for (let j = 0; j < 12; j++) {
      const t = j / 12;
      curve.push(
        b.map(
          (v, k) =>
            0.5 *
            (2 * v +
              (-a[k] + c[k]) * t +
              (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t * t +
              (-a[k] + 3 * v - 3 * c[k] + d[k]) * t * t * t),
        ),
      );
    }
  }
  const count = 2048;
  const radial = Array.from({ length: count }, (_, i) => {
    const angle = (TAU * i) / count,
      x = Math.cos(angle),
      y = Math.sin(angle);
    let radius = 0;
    for (let j = 0; j < curve.length; j++) {
      const a = curve[j],
        b = curve[(j + 1) % curve.length],
        dx = b[0] - a[0],
        dy = b[1] - a[1];
      const det = x * dy - y * dx;
      if (Math.abs(det) < 1e-10) continue;
      const t = (a[0] * y - a[1] * x) / det,
        r = (a[0] * dy - a[1] * dx) / det;
      if (t >= 0 && t <= 1) radius = Math.max(radius, r);
    }
    if (radius < 0.001) throw Error("Outline must contain its origin");
    return radius;
  });
  const radius = (angle) => {
    const u = (angle / TAU + 1) * count,
      k = Math.floor(u),
      t = u - k;
    return radial[k % count] * (1 - t) + radial[(k + 1) % count] * t;
  };
  const bound = Math.max(...radial, depth);
  function sd(x, y, z) {
    const r = radius(Math.atan2(y, x));
    const q = (Math.hypot(x, y) / r) ** exponent + (Math.abs(z) / depth) ** exponent;
    return (q ** (1 / exponent) - 1) * Math.min(r, depth);
  }
  function samples(res, emit) {
    const n = Math.ceil((12 * bound * bound) / (res * res));
    for (let i = 0; i < n; i++) {
      const z = ((i + 0.5) / n) * 2 - 1,
        a = i * 2.399963229728653,
        r = radius(a % TAU);
      const ring = (1 - Math.abs(z) ** exponent) ** (1 / exponent);
      emit(r * ring * Math.cos(a), r * ring * Math.sin(a), depth * z);
    }
    // Sample the meridians as well: the Fibonacci rows thin out on a broad,
    // gently rounded front near the pole of a superellipsoid.
    for (const side of [-1, 1]) {
      for (let x = -bound; x <= bound; x += res * 0.85) {
        for (let y = -bound; y <= bound; y += res * 0.85) {
          const d = Math.hypot(x, y) / radius(Math.atan2(y, x));
          if (d < 0.89) emit(x, y, side * depth * (1 - d ** exponent) ** (1 / exponent));
        }
      }
    }
  }
  return { bound, sd, samples };
}

function bake(name, color, res, sculpt) {
  const builder = ink.makeBuilder(41, colors),
    s = ink.KIT.sculpt(ink.makeSculpt(builder));
  const material = { r: [0, 1, 2, 3].map((i) => 4 * color + i) };
  const solid = sculpt(s, material, { res });
  s.bake();
  const { count, data } = builder.finish({});
  if (!count) throw Error("Empty part " + name);
  const packed = Buffer.alloc(count * 10);
  const eps = 0.0004;
  for (let i = 0; i < count; i++) {
    const [x, y, z] = data.subarray(i * 16, i * 16 + 3),
      q = i * 10;
    for (const [j, v] of [x, y, z].entries()) packed.writeInt16LE(Math.round(v * 10000), q + j * 2);
    const n = [
        solid.sd(x + eps, y, z) - solid.sd(x - eps, y, z),
        solid.sd(x, y + eps, z) - solid.sd(x, y - eps, z),
        solid.sd(x, y, z + eps) - solid.sd(x, y, z - eps),
      ],
      l = Math.hypot(...n) || 1;
    for (let j = 0; j < 3; j++) packed.writeInt8(Math.round((n[j] / l) * 127), q + 6 + j);
    packed[q + 9] = data[i * 16 + 7] & 255;
  }
  parts.push({ name, res, count, data: packed.toString("base64") });
}
function puff(name, path, depth, color, res, exponent) {
  const v = volume(path, depth, exponent);
  bake(name, color, res, (s, m, o) => s.solid([0, 0, 0], v.bound * 1.5, v.sd, v.samples, m, o));
  return v;
}
const headOutline = [
  [-0.013, 0.51],
  [-0.135, 0.568],
  [-0.27, 0.555],
  [-0.37, 0.477],
  [-0.448, 0.34],
  [-0.505, 0.145],
  [-0.553, -0.06],
  [-0.552, -0.202],
  [-0.47, -0.328],
  [-0.31, -0.423],
  [-0.09, -0.461],
  [0.115, -0.454],
  [0.31, -0.412],
  [0.464, -0.326],
  [0.558, -0.199],
  [0.548, -0.028],
  [0.504, 0.149],
  [0.444, 0.336],
  [0.359, 0.488],
  [0.235, 0.565],
  [0.105, 0.579],
];
puff("head", headOutline, 0.407, 0, 0.014, 2.34);
const body = puff(
  "body",
  [
    [0, 0.465],
    [-0.248, 0.453],
    [-0.365, 0.417],
    [-0.405, 0.344],
    [-0.406, 0.14],
    [-0.396, -0.005],
    [-0.43, -0.205],
    [-0.519, -0.422],
    [-0.571, -0.569],
    [-0.552, -0.623],
    [-0.409, -0.645],
    [-0.214, -0.643],
    [-0.092, -0.632],
    [-0.05, -0.558],
    [0, -0.515],
    [0.045, -0.54],
    [0.097, -0.62],
    [0.238, -0.641],
    [0.429, -0.639],
    [0.572, -0.615],
    [0.574, -0.548],
    [0.52, -0.434],
    [0.486, -0.339],
    [0.446, -0.22],
    [0.412, -0.083],
    [0.397, 0.086],
    [0.402, 0.343],
    [0.363, 0.42],
    [0.232, 0.454],
  ],
  0.321,
  0,
  0.014,
  2.55,
);
// The two halves touch inside the standing silhouette. Close their medial
// surfaces so that each foot still has a sole and an inside face as it swings
// past the other in profile.
bake("insideFoot", 0, 0.011, (s, mat, opts) => {
  const width = (y, z) => 0.003 + 0.027 * Math.max(0, Math.min(1, -body.sd(0, y, z) / 0.135));
  return s.solid(
    [0, 0, 0],
    0.8,
    (x, y, z) => Math.max(body.sd(x, y, z), y + 0.125, Math.abs(x) - width(y, z)),
    (res, emit) => {
      for (let y = -0.66; y < -0.123; y += res * 0.78) {
        for (let z = -0.33; z < 0.33; z += res * 0.78) {
          if (body.sd(0, y, z) < 0) {
            const x = width(y, z);
            emit(-x, y, z);
            emit(x, y, z);
          }
        }
      }
    },
    mat,
    opts,
  );
});
puff(
  "paw",
  [
    [0.005, -0.201],
    [-0.085, -0.165],
    [-0.117, -0.065],
    [-0.118, 0.073],
    [-0.092, 0.164],
    [-0.038, 0.211],
    [0.046, 0.209],
    [0.107, 0.155],
    [0.116, 0.058],
    [0.099, -0.07],
    [0.058, -0.173],
  ],
  0.12,
  0,
  0.01,
  2.4,
);
const starRing = Array.from({ length: 10 }, (_, i) => {
  const a = Math.PI / 2 + (i * Math.PI) / 5,
    r = i % 2 === 0 ? 0.131 : 0.092;
  return [r * Math.cos(a), r * Math.sin(a)];
});
puff("star", starRing, 0.06, 2, 0.006, 2.5);
puff(
  "bag",
  [
    [-0.16, 0.088],
    [-0.068, 0.128],
    [0.097, 0.104],
    [0.183, 0.047],
    [0.175, -0.008],
    [0.104, -0.07],
    [-0.025, -0.137],
    [-0.13, -0.123],
    [-0.179, -0.052],
  ],
  0.086,
  1,
  0.008,
  3.1,
);
puff(
  "leaf",
  [
    [-0.101, -0.026],
    [-0.062, 0.039],
    [-0.008, 0.071],
    [0.083, 0.056],
    [0.108, 0.024],
    [0.065, -0.016],
    [0.009, -0.052],
    [-0.068, -0.06],
  ],
  0.032,
  3,
  0.007,
  2.2,
);
puff(
  "tail",
  [
    [-0.155, -0.048],
    [-0.158, 0.018],
    [-0.12, 0.08],
    [-0.086, 0.098],
    [-0.066, 0.141],
    [-0.026, 0.127],
    [0.025, 0.165],
    [0.058, 0.127],
    [0.104, 0.121],
    [0.126, 0.079],
    [0.16, 0.038],
    [0.157, -0.031],
    [0.123, -0.093],
    [0.05, -0.127],
    [-0.045, -0.131],
    [-0.115, -0.106],
  ],
  0.145,
  0,
  0.01,
  2.15,
);
// Fit a continuous crossbody strap around the same torso distance field.
const strap = Array.from({ length: 73 }, (_, i) => {
  const a = (TAU * i) / 72,
    y = 0.303 * Math.cos(a) + 0.064 + 0.071 * Math.sin(a),
    dx = Math.cos(a),
    dz = Math.sin(a);
  let lo = 0,
    hi = 0.65;
  for (let k = 0; k < 18; k++) {
    const mid = (lo + hi) / 2;
    if (body.sd(dx * mid, y, dz * mid) > 0) hi = mid;
    else lo = mid;
  }
  return [dx * (lo + 0.005), y, dz * (lo + 0.005)];
});
bake("strap", 4, 0.009, (s, m, o) => s.tube(strap, 0.03, 0.03, m, o));
fs.mkdirSync(dest, { recursive: true });
const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");
fs.writeFileSync(
  path.join(dest, "ati.html"),
  read("viewer.html")
    .replace("/* MODEL */", () => JSON.stringify(parts))
    .replace("/* STAGE */", () => read("stage.js"))
    .replace("/* GAIT */", () => read("gait.js"))
    .replace("/* PLAYER */", () => read("player.js")),
);
console.log(parts.map((p) => p.name + " " + p.count).join(", "));
