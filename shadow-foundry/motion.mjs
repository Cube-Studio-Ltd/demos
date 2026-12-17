const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));

// Exact underdamped spring. A dropped frame must not add energy to the pull.
export function spring(x, v, target, dt, frequency) {
  const decay = frequency * 0.72,
    rate = frequency * Math.sqrt(1 - 0.72 ** 2);
  const damp = Math.exp(-decay * dt),
    c = Math.cos(rate * dt),
    s = Math.sin(rate * dt) / rate;
  const d = x - target;
  return [
    target + damp * (d * c + (v + decay * d) * s),
    damp * (v * c - (decay * v + frequency ** 2 * d) * s),
  ];
}
export function pull(h, owner, dt) {
  const to = h.to || owner,
    dx = to.x - owner.x,
    dz = to.z - owner.z;
  const scale = Math.min(1, 10 / Math.max(1, Math.hypot(dx, dz)));
  const rate = { roof: 13, stone: 16, hunter: 18, missile: 25 }[h.kind];
  h.heldFor = (h.heldFor || 0) + dt;
  const arc = Math.sin(Math.PI * clamp(h.heldFor * 2.8));
  const height =
    owner.y + 6 + Math.min(7, Math.max(0, to.y - owner.y) * 0.4) + arc * 2;
  [h.x, h.vx] = spring(h.x, h.vx || 0, owner.x + dx * scale, dt, rate);
  [h.y, h.vy] = spring(h.y, h.vy || 0, height, dt, rate);
  [h.z, h.vz] = spring(h.z, h.vz || 0, owner.z + dz * scale, dt, rate);
}
export function trajectory(b, age) {
  const u = clamp(age / b.duration),
    a = b.from,
    z = b.to;
  const distance = Math.hypot(z.x - a.x, z.z - a.z);
  const windup = Math.min(0.18, 0.055 / b.duration);
  const flight = clamp((u - windup) / (1 - windup));
  const recoil = u < windup ? -0.055 * Math.sin((Math.PI * u) / windup) : 0;
  const f = flight * (0.78 + 0.22 * flight) + recoil;
  const height = Math.min(b.kind === "missile" ? 2 : 8, 1 + distance * 0.19);
  return {
    x: a.x + (z.x - a.x) * f,
    y: a.y + (z.y - a.y) * f + 4 * height * flight * (1 - flight),
    z: a.z + (z.z - a.z) * f,
  };
}

export function payload(put, p, time, stretch = 1, scale = 1) {
  const w = scale / Math.sqrt(stretch),
    h = scale * stretch,
    roll = Math.sin(time * 4) * 0.3;
  const part = (mesh, x, y, z, sx, sy, sz, color, glow = 0, tilt = 0) =>
    put(
      mesh,
      p.x + w * x,
      p.y + h * y,
      p.z + w * z,
      w * sx,
      h * sy,
      w * sz,
      color,
      glow,
      0,
      time,
      tilt,
    );
  if (p.kind === "hunter") {
    part(2, 0, 0, 0, 2.7, 3.3, 2.7, 0x421a39);
    for (const side of [-1, 1])
      part(1, side, 1, 0, 0.9, 2, 0.9, 0xff5078, 1, -0.48 * side);
    part(4, 0, 0, 0, 3.4, 3.4, 1, 0xff6478, 1, roll);
  } else if (p.kind === "roof") {
    part(0, 0, -0.38, 0, 2.9, 1.05, 2.9, p.col || 0xc49372, 0.18, roll);
    part(1, 0, 0.75, 0, 3.25, 2.1, 3.25, 0x652957, 0.4, roll);
    part(2, 0, 1.7, 0, 0.6, 0.9, 0.6, 0xffbd79, 1);
  } else if (p.kind === "missile") {
    part(2, 0, 0, 0, 1.8, 2.9, 1.8, 0xffb950, 1);
    part(4, 0, 0, 0, 2.4, 2.4, 1, 0xff6a2b, 1, roll);
  } else part(2, 0, 0, 0, 2.8, 2.7, 2.5, 0xbcb2cd, 0.35, roll);
}

// Blend independent poses so a spell can be cast in mid-flight or during a turn.
export function pilotPose(body, dt, time, reduced) {
  const prev = body.motion || {
    x: body.x,
    z: body.z,
    y: body.y,
    bank: 0,
    lean: 0,
    wing: 0,
  };
  const speed = Math.max(0.001, dt),
    vx = (body.x - prev.x) / speed,
    vz = (body.z - prev.z) / speed;
  const airborne = smooth(body.y / 4),
    k = 1 - Math.exp(-dt * 11);
  const m = reduced ? 0.22 : 1;
  const turn = (v) => Math.tanh(v / 45) * m;
  const bank = prev.bank + (turn(vx) - prev.bank) * k;
  const lean = prev.lean + (turn(vz) - prev.lean) * k;
  const wing = prev.wing + (airborne - prev.wing) * (1 - Math.exp(-dt * 6));
  const landing = body.y < 0.8 && prev.y >= 0.8 ? time : prev.landing;
  body.motion = { x: body.x, y: body.y, z: body.z, bank, lean, wing, landing };
  const squash = (age) =>
    age < 0 ? 0 : Math.sin(age * 20) * Math.exp(-age * 8);
  const kick = squash(time - (body.releaseAt ?? -10)),
    land = squash(time - (landing ?? -10));
  const gather = squash(time - (body.grabAt ?? -10));
  const stretch =
    1 +
    m * (kick * 0.47 - land * 0.49 - gather * 0.33 + 0.04 * Math.sin(time * 3));
  return { wing, bank, lean, stretch, kick: kick * m };
}
