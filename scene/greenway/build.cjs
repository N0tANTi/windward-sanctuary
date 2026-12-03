// Bake separate joint-local SDF volumes. The offline player only needs the
// resulting samples, so the authoring toolkit is not bundled into the HTML.
const fs = require("node:fs"),
  path = require("node:path");
const ink = require(path.resolve(process.argv[2])).load();
const destination = path.resolve(__dirname, "../../output/greenway");
const colors = [
  "161b24 252834 383b47 5a5960", // wool
  "601430 a71c38 de3043 ff6550", // scarf
  "9c513e cf8960 f0b080 ffdba1", // skin
  "19181f 2b2225 43312b 704539", // leather
  "292b32 413e41 5c5550 827367", // trousers
  "603222 905333 bd7946 e7b363", // brass
].flatMap((r) => r.split(" ").map((x) => parseInt(x, 16)));
function sculpt(shapes) {
  const b = ink.makeBuilder(14, colors);
  const s = ink.KIT.sculpt(ink.makeSculpt(b));
  for (const [x, y, z, w, h, d, c] of shapes)
    s.ball([x, y, z], [w, h, d], { r: [0, 1, 2, 3].map((i) => c * 4 + i) }, { res: 0.023 });
  s.bake();
  const { count, data } = b.finish({});
  const rows = [];
  for (let i = 0; i < count * 16; i += 16) {
    rows.push(...Array.from(data.subarray(i, i + 3), (x) => Math.round(x * 1000)), data[i + 7]);
  }
  if (!count) throw Error("Empty joint");
  return rows;
}
// Forward is -Z. The long coat conceals the hip joints.
const parts = {
  coat: sculpt([
    [0, 0.21, 0, 0.216, 0.402, 0.155, 0],
    [0, 0.428, -0.017, 0.258, 0.18, 0.159, 0],
    [0, 0.01, 0.011, 0.23, 0.27, 0.171, 0],
    [0, -0.14, 0.01, 0.246, 0.092, 0.175, 0],
    [0, 0.686, -0.04, 0.11, 0.147, 0.111, 2],
    [0, 0.681, -0.144, 0.025, 0.035, 0.027, 2],
    [0, 0.75, 0.024, 0.117, 0.099, 0.083, 3],
    [0, 0.792, -0.045, 0.128, 0.081, 0.129, 0],
    [-0.018, 0.841, -0.044, 0.155, 0.071, 0.141, 0],
    [0, 0.778, -0.118, 0.119, 0.022, 0.107, 0],
    [0, 0.548, -0.013, 0.174, 0.076, 0.163, 1],
    [0, 0.602, -0.025, 0.152, 0.051, 0.144, 1],
    [-0.19, 0.021, 0.059, 0.093, 0.133, 0.106, 3],
    [-0.245, 0.027, 0.124, 0.017, 0.021, 0.014, 5],
    ...Array.from({ length: 15 }, (_, i) => [
      0.138 - 0.022 * i,
      0.46 - 0.026 * i,
      -0.143,
      0.024,
      0.038,
      0.016,
      3,
    ]),
  ]),
  thigh: sculpt([[0, -0.191, 0, 0.089, 0.282, 0.094, 4]]),
  calf: sculpt([
    [0, -0.18, 0, 0.067, 0.252, 0.073, 4],
    [0, -0.35, 0, 0.07, 0.12, 0.072, 3],
  ]),
  boot: sculpt([[0, -0.021, -0.05, 0.071, 0.066, 0.139, 3]]),
  sleeve: sculpt([[0, -0.104, 0, 0.085, 0.245, 0.091, 0]]),
  cuff: sculpt([
    [0, -0.12, 0, 0.071, 0.178, 0.072, 0],
    [0, -0.291, 0, 0.049, 0.07, 0.053, 2],
  ]),
};
fs.mkdirSync(destination, { recursive: true });
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
fs.writeFileSync(
  path.join(destination, "greenway.html"),
  read("page.html").replace(
    "/* PLAYER */",
    () => "const parts=" + JSON.stringify(parts) + ";\n" + read("land.js") + "\n" + read("player.js"),
  ),
);
console.log(
  "Ink samples",
  Object.values(parts).reduce((a, x) => a + x.length / 4, 0),
);
