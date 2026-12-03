const keys = new Set(),
  pause = document.querySelector("#pause"),
  walk = document.querySelector("#walk");
let time = 0,
  clock = 0,
  travel = 0,
  x,
  z,
  face,
  heading,
  tilt,
  zoom,
  playing = true,
  free = false,
  orbit = false,
  stride = 1,
  last = 0,
  timer;
function camera() {
  const distance = 8.05 / zoom;
  const lensScale = 2.12;
  const A = cos(heading),
    B = sin(heading);
  let easeGround = 0;
  for (let j = -2; j <= 2; j++)
    for (let i = -2; i <= 2; i++)
      easeGround += (height(x + 0.43 * i, z + 0.43 * j) * (3 - abs(i)) * (3 - abs(j))) / 81;
  const aim = easeGround + 0.96;
  const angle = tilt + 0.153;
  let radius = distance * cos(angle);
  let cx = x + B * radius,
    cz = z + A * radius;
  let cy = aim + distance * sin(angle);
  if (free || orbit) {
    for (const b of hazards) {
      const u = (b.x - x) * B + (b.z - z) * A;
      if (u < 0.3 || u > radius + b.r || abs((b.x - x) * A - (b.z - z) * B) > b.r + 0.25) continue;
      if (aim + ((cy - aim) * u) / radius < b.y + b.h + 0.19)
        radius = min(radius, max(1.68, u - b.r - 0.28));
    }
    cx = x + B * radius;
    cz = z + A * radius;
    cy = aim + Math.tan(angle) * radius;
  }
  cy = max(cy, height(cx, cz) + 0.36);
  return [[cx, cy, cz], heading, atan2(cy - aim, radius) - 0.153, lensScale];
}
function automatic(t) {
  [x, z] = course(t);
  travel = metersAt(t);
  face = atan2(trail(z + 1) - trail(z - 1), 2);
  stride = 1 - smooth(36.15, 39, t);
  if (!orbit) {
    heading = -0.19 - 0.98 * (1 - smooth(0, 7.7, t)) + 0.55 * smooth(12, 21, t) - 0.22 * smooth(22, 33, t);
    tilt =
      0.085 +
      0.039 * smooth(2, 6, t) +
      0.312 * smooth(12.1, 18, t) -
      0.388 * smooth(19, 29, t) -
      0.067 * smooth(31, 40, t);
    zoom =
      0.94 +
      0.86 * (1 - smooth(0, 7, t)) +
      0.26 * smooth(12, 17, t) -
      0.22 * smooth(20, 26, t) +
      0.25 * smooth(29, 39, t);
  }
}
function draw(dt) {
  const prev = travel;
  if (playing) {
    clock += dt;
    if (!free) time = min(duration, time + dt);
  }
  if (!free) {
    automatic(time);
    if (playing && time >= duration) {
      playing = false;
      controls();
    }
  } else if (playing) {
    const has = (a, b) => Number(keys.has(a) || keys.has(b));
    const f = has("w", "arrowup") - has("s", "arrowdown"),
      l = has("a", "arrowleft") - has("d", "arrowright");
    stride = mix(stride, f || l ? 1 : 0, 1 - exp(-13 * dt));
    if (f || l) {
      const delta = heading + atan2(l, f) - face;
      face += atan2(sin(delta), cos(delta)) * (1 - exp(-13 * dt));
    }
    const pace = dt * stride * (edge(x, z) < 0 ? 1.24 : 1.9);
    const [nx, nz] = block(clamp(x - pace * sin(face), -15, 15), clamp(z - pace * cos(face), -46, 35));
    if (abs(height(nx, nz) - height(x, z)) < 0.25) {
      travel += hypot(nx - x, nz - z);
      x = nx;
      z = nz;
    }
  }
  pose();
  render(...camera());
  liveAudio(prev);
}
function controls() {
  pause.textContent = playing ? "暂停" : "播放";
  walk.textContent = free ? "回到跟拍" : "自由行走";
  ui.classList.remove("hide");
  clearTimeout(timer);
  if (playing) timer = setTimeout(() => ui.classList.add("hide"), 3600);
}
function restart() {
  time = clock = 0;
  free = orbit = false;
  playing = true;
  keys.clear();
  controls();
}
function explore() {
  playing = orbit = free = true;
  controls();
}
walk.onclick = () => (free ? restart() : explore());
document.getElementById("again").onclick = restart;
pause.onclick = () => {
  if (!free && time >= duration) return restart();
  playing = !playing;
  controls();
};
onkeydown = (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === " " && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    if (!e.repeat) pause.click();
  }
  if (k === "r" && !e.repeat) restart();
  if (["w", "s", "a", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
    e.preventDefault();
    if (!free || !playing) explore();
    keys.add(k);
  }
};
onkeyup = (e) => keys.delete(e.key.toLowerCase());
onblur = () => keys.clear();
screenCanvas.onpointerdown = (e) => screenCanvas.setPointerCapture(e.pointerId);
screenCanvas.onpointermove = (e) => {
  controls();
  if (screenCanvas.hasPointerCapture(e.pointerId)) {
    orbit = true;
    heading -= e.movementX * 0.005;
    tilt = clamp(tilt + e.movementY * 0.003, -0.1, 1.08);
  }
};
screenCanvas.onwheel = (e) => {
  e.preventDefault();
  orbit = true;
  zoom = clamp(zoom * exp(-e.deltaY * 0.001), 0.69, 2.9);
  controls();
};
function size() {
  const r = min(devicePixelRatio, 2160 / innerWidth, 1400 / innerHeight);
  screenCanvas.width = Math.round(innerWidth * r);
  screenCanvas.height = Math.round(innerHeight * r);
}
size();
draw(0);
document.querySelector("output").textContent = "";
if (location.hash === "#capture") {
  ui.style.display = "none";
  window.seek = (t) => {
    clock = time = t;
    draw(0);
  };
} else {
  onresize = size;
  ui.hidden = false;
  controls();
  requestAnimationFrame(function frame(t) {
    draw(last ? min(0.08, (t - last) / 1000) : 0);
    last = t;
    requestAnimationFrame(frame);
  });
}
