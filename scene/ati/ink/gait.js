// Each paw has its own touchdown point in world space. While the partner takes
// a step this point stays fixed, including during turns and on key release.
const footSpacing = 0.27;
const restHeight = 0.646;
const angleBetween = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const smooth = (x) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
function restingFoot(side) {
  return { side, x: side * footSpacing, z: 0.012, lift: 0, pitch: 0, yaw: 0 };
}
function newGait() {
  return {
    feet: [restingFoot(-1), restingFoot(1)],
    next: 0,
    step: null,
    hold: 0,
    weight: 0,
    rise: 0,
    impact: 0,
    lead: 0,
    sway: 0,
    swayRate: 0,
    idleAge: 0,
  };
}
function footPlacement(side, x, z, angle) {
  return {
    x: x + side * footSpacing * Math.cos(angle) + 0.012 * Math.sin(angle),
    z: z - side * footSpacing * Math.sin(angle) + 0.012 * Math.cos(angle),
    yaw: angle,
  };
}
function updateGait(g, dt, x, z, angle, vx, vz, turning, turnLeft) {
  const speed = Math.hypot(vx, vz),
    pivot = Math.min(1, Math.abs(turning) / 4.0);
  const moving = speed > 0.045 || pivot > 0.034;
  g.hold = Math.max(0, g.hold - dt);
  g.impact *= Math.exp(-dt * 20);
  let support = 0,
    height = 0;
  if (!g.step && g.hold === 0) {
    let index = g.next;
    if (!moving) {
      const errors = g.feet.map((f) => {
        const rest = footPlacement(f.side, x, z, angle);
        return Math.hypot(f.x - rest.x, f.z - rest.z) + 0.12 * Math.abs(angleBetween(f.yaw, angle));
      });
      index = errors[0] >= errors[1] ? 0 : 1;
      if (errors[index] < 0.022) index = -1;
    }
    if (index >= 0) {
      const f = g.feet[index];
      g.step = {
        index,
        start: { ...f },
        elapsed: 0,
        duration: moving ? 0.37 - 0.14 * pivot : 0.245,
        amplitude: moving ? Math.min(1, 0.38 + speed + 0.32 * pivot) : 0.38,
      };
      g.next = 1 - index;
    }
  }
  if (g.step) {
    const step = g.step,
      foot = g.feet[step.index];
    step.elapsed = Math.min(step.duration, step.elapsed + dt);
    const u = step.elapsed / step.duration;
    // Plan for the next stance midpoint. As the player slows or steers the
    // target follows, but once the foot lands its world transform is locked.
    const horizon = step.duration - step.elapsed + 0.19;
    const advance = Math.sign(turnLeft) * Math.min(Math.abs(turnLeft), Math.abs(turning) * horizon);
    const target = footPlacement(foot.side, x + vx * horizon, z + vz * horizon, angle + advance);
    const mix = smooth(u),
      arc = Math.sin(Math.PI * u);
    foot.x = step.start.x + (target.x - step.start.x) * mix;
    foot.z = step.start.z + (target.z - step.start.z) * mix;
    foot.yaw = step.start.yaw + angleBetween(step.start.yaw, target.yaw) * mix;
    foot.lift = 0.135 * arc ** 1.38 * step.amplitude;
    foot.pitch = 0.25 * Math.sin(2 * Math.PI * u) * arc * step.amplitude;
    support = -foot.side * arc * step.amplitude;
    height = arc * arc * step.amplitude;
    if (u === 1) {
      foot.lift = foot.pitch = 0;
      g.impact = step.amplitude;
      g.hold = 0.057;
      g.step = null;
    }
  }
  const front = (f) => (f.x - x) * Math.sin(angle) + (f.z - z) * Math.cos(angle);
  g.lead +=
    (Math.max(-1, Math.min(1, (front(g.feet[1]) - front(g.feet[0])) / 0.31)) - g.lead) * (1 - Math.exp(-dt * 19));
  g.weight += (support - g.weight) * (1 - Math.exp(-dt * 16));
  g.rise += (height - g.rise) * (1 - Math.exp(-dt * 22));
  const targetSway = 0.12 * g.lead - 0.055 * turning;
  g.swayRate += ((targetSway - g.sway) * 75 - 11 * g.swayRate) * dt;
  g.sway += g.swayRate * dt;
  g.idleAge = moving || g.step ? 0 : g.idleAge + dt;
}
