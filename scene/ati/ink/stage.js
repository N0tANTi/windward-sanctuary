// Landscape on paper. The near grass, stepping stones and contact shadow are
// projected through the same orthographic camera as the 3D character.
const land = document.querySelector("#land"),
  brush = land.getContext("2d");
function seeded(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const stageRand = seeded(231),
  meadow = [];
const paper = document.createElement("canvas");
paper.width = paper.height = 128;
const paperBrush = paper.getContext("2d"),
  grain = paperBrush.createImageData(128, 128);
const grainRand = seeded(7104);
for (let j = 0; j < grain.data.length; j += 4) {
  const value = grainRand() > 0.5 ? 255 : 100;
  grain.data.set([value, value - 9, value - 18, Math.floor(3 + grainRand() * 6)], j);
}
paperBrush.putImageData(grain, 0, 0);
const grainPattern = brush.createPattern(paper, "repeat");
for (let i = 0; i < 560; i++)
  meadow.push({
    x: (stageRand() - 0.5) * 23,
    z: (stageRand() - 0.5) * 23,
    size: 0.024 + stageRand() * 0.07,
    kind: stageRand(),
    turn: stageRand() * 0.7 - 0.35,
  });
function drawStage(cam, t, steps) {
  const w = land.width,
    h = land.height,
    c = brush,
    s = cam.scale;
  const horizon = h * 0.59;
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#ffedb6");
  sky.addColorStop(0.48, "#fff4d4");
  sky.addColorStop(1, "#f6e8bf");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const sunX = w * 0.8,
    sunY = h * 0.225,
    sunR = Math.min(w, h) * 0.064;
  const wash = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 2.6);
  wash.addColorStop(0, "#ffe6a5");
  wash.addColorStop(1, "rgba(255,232,169,0)");
  c.fillStyle = wash;
  c.fillRect(sunX - sunR * 3, sunY - sunR * 3, sunR * 6, sunR * 6);
  c.fillStyle = "#ffdd8b";
  c.beginPath();
  c.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  c.fill();
  for (const [ux, uy, width] of [
    [0.13, 0.24, 0.12],
    [0.86, 0.35, 0.09],
    [0.27, 0.41, 0.066],
  ]) {
    const x = w * ux,
      y = h * uy,
      span = w * width;
    c.fillStyle = "rgba(255,251,221,.73)";
    c.beginPath();
    c.moveTo(x - span / 2, y);
    c.bezierCurveTo(x - span * 0.29, y - 1, x - span * 0.34, y - span * 0.04, x - span * 0.19, y - span * 0.04);
    c.bezierCurveTo(
      x - span * 0.11,
      y - span * 0.13,
      x + span * 0.02,
      y - span * 0.1,
      x + span * 0.08,
      y - span * 0.049,
    );
    c.quadraticCurveTo(x + span * 0.23, y - span * 0.064, x + span * 0.29, y - 1.6);
    c.lineTo(x + span * 0.53, y);
    c.quadraticCurveTo(x, y + 2, x - span / 2, y);
    c.fill();
  }
  // Soft hills and a pale tidal channel keep the warm open landscape.
  for (let j = 0; j < 3; j++) {
    c.fillStyle = ["#f1dfc4", "#e5dfc4", "#d2dcc4"][j];
    c.beginPath();
    c.moveTo(-2, h);
    for (let u = -0.01; u <= 1.015; u += 0.008) {
      const x = u * 6 + cam.yaw * 0.18 + cam.x * 0.024;
      const y =
        horizon + h * (j * 0.029 - 0.017 - 0.022 * Math.sin(x * 1.65 + j) - 0.012 * Math.sin(x * 3.8 + j * 0.85));
      c.lineTo(u * w, y);
    }
    c.lineTo(w + 2, h);
    c.closePath();
    c.fill();
  }
  c.fillStyle = "#c9dcd1";
  c.fillRect(0, h * 0.659, w, h * 0.08);
  const field = c.createLinearGradient(0, h * 0.7, 0, h);
  field.addColorStop(0, "#f9e9bd");
  field.addColorStop(1, "#f0ddb3");
  c.fillStyle = field;
  c.beginPath();
  c.moveTo(0, h * 0.707);
  c.bezierCurveTo(w * 0.27, h * 0.675, w * 0.62, h * 0.752, w, h * 0.686);
  c.lineTo(w, h);
  c.lineTo(0, h);
  c.fill();
  const r = seeded(91);
  for (let i = 0; i < 84; i++) {
    const x = r() * w,
      y = (0.662 + r() * 0.033) * h;
    c.fillStyle = i % 3 ? "#e7ead4" : "#bed7c9";
    c.fillRect(x, y, (0.003 + r() * 0.035) * w, 0.0012 * h);
  }
  // Each stem has a world position so the player can see the ground pass.
  function project(x, z, y = 0) {
    x -= cam.x;
    z -= cam.z;
    const toward = cam.sy * x + cam.cy * z;
    return [w * 0.5 + s * (cam.cy * x - cam.sy * z), cam.base + s * (cam.sp * toward - cam.cp * y)];
  }
  for (const a of meadow) {
    const p = project(a.x, a.z),
      x = p[0],
      y = p[1];
    if (y < h * 0.751 || y > h + 20 || x < -15 || x > w + 15) continue;
    const fade = Math.min(1, (y - h * 0.752) / (h * 0.13));
    c.globalAlpha = Math.max(0, fade) * 0.55;
    c.lineCap = "round";
    c.lineWidth = Math.max(1, s * 0.004);
    const bh = a.size * s * (0.45 + 0.4 * fade);
    if (a.kind < 0.21) {
      c.strokeStyle = "#c3a57f";
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + bh * 0.4, y - bh * 0.13, x + bh * 0.94, y);
      c.stroke();
    } else if (a.kind > 0.85) {
      c.strokeStyle = "#9eaa7f";
      c.beginPath();
      c.moveTo(x - bh * 0.23, y);
      c.quadraticCurveTo(x - bh * 0.29, y - bh * 0.45, x - bh * 0.55, y - bh * 0.72);
      c.moveTo(x, y);
      c.quadraticCurveTo(x + bh * 0.04, y - bh * 0.7, x + bh * (0.2 + a.turn), y - bh);
      c.stroke();
      if (a.kind > 0.94) {
        c.fillStyle = "#dec184";
        c.beginPath();
        c.ellipse(x + bh * (0.2 + a.turn), y - bh, bh * 0.1, bh * 0.18, 0.25, 0, 7);
        c.fill();
      }
    }
  }
  c.globalAlpha = 1;
  function shadow(x, y, rx, ry, opacity) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(114,88,57," + opacity + ")");
    g.addColorStop(0.72, "rgba(150,114,66," + opacity * 0.42 + ")");
    g.addColorStop(1, "rgba(160,120,70,0)");
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  for (const [worldX, worldZ, lift] of steps) {
    const [x, y] = project(worldX, worldZ);
    shadow(x, y, s * (0.22 + lift * 0.25), s * (0.038 + lift * 0.08), 0.25 * Math.exp(-6 * lift));
  }
  shadow(w * 0.5 + s * 0.07, cam.base + s * 0.01, s * 0.57, s * 0.087, 0.28);
  // Pollen drifts in an arc away from the body; the face stays unobstructed.
  for (let i = 0; i < 14; i++) {
    const dir = i % 2 ? 1 : -1,
      a = (i * 0.6180339 + t * 0.045) % 1;
    const x = w * 0.5 + dir * s * (0.84 + (i % 4) * 0.32 + 0.08 * Math.sin(i + t * 0.5)),
      y = h * (0.19 + 0.61 * a);
    c.globalAlpha = Math.sin(Math.PI * a) * 0.61;
    c.fillStyle = ["#f0ab49", "#dfb748", "#a6bd88", "#e58f66"][i % 4];
    c.beginPath();
    c.ellipse(
      x,
      y,
      s * (0.005 + 0.002 * (i % 3)),
      s * (0.012 + 0.005 * (i % 4)),
      dir * 0.53 + Math.sin(t * 0.4 + i) * 0.24,
      0,
      7,
    );
    c.fill();
  }
  c.globalAlpha = 1;
  c.fillStyle = grainPattern;
  c.fillRect(0, 0, w, h);
}
