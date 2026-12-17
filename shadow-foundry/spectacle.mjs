import { pattern } from "./arsenal.mjs";
const tau = 2 * Math.PI,
  sin = Math.sin,
  cos = Math.cos;
function spark(put, s, x, y, z, w, a, t) {
  const c = s.color,
    g = s.accent;
  switch (s.e) {
    case 0:
      put(7, x, y, z, w, 3 * w, w, c, 1, sin(a) * 0.4, t);
      put(2, x, y - w * 0.33, z, w, w * 1.5, w, g, 1);
      break;
    case 1:
      put(2, x, y, z, w * 0.8, w * 4, w * 0.8, g, 1, a * 0.18, t, a * 0.22);
      break;
    case 2:
      put(0, x, y, z, w * 0.28, 4 * w, w * 0.28, g, 1, t, 0, a);
      break;
    case 3:
      put(6, x, y, z, w, 1.4 * w, w, c, 1, a, t);
      break;
    case 4:
      put(2, x, y, z, w * 2.5, 0.3 * w, w, a % 2 > 1 ? g : c, 1, t, a, a);
      break;
    case 5:
      put(0, x, y, z, w, w * 1.2, w, 0x754543, 0.25, a, t, a);
      put(1, x, y + w * 0.5, z, 0.8 * w, w, 0.8 * w, c, 1, t);
      break;
    case 6:
      put(0, x, y, z, w * 0.24, w * 2, w * 0.24, g, 1, 0, t);
      put(0, x, y, z, w * 1.6, w * 0.2, w * 0.2, c, 1, 0, t);
      break;
    case 7:
      put(1, x, y, z, w * 0.6, 2.6 * w, w * 0.6, c, 1, t, a, t);
      break;
    case 8:
      put(2, x, y, z, w, w, w, 0x140d2d, 0, a, t);
      put(4, x, y, z, w * 1.55, w * 1.55, 0.7, c, 1, t, a);
      break;
    case 9:
      put(4, x, y, z, w * 1.5, w * 1.5, 0.55, a % 2 > 1 ? g : c, 1, a, t);
      break;
  }
}
export function conjure(put, line, body, p, s, m, t, reduced, flight) {
  const spin = reduced ? 0 : t * (1.5 + s.e * 0.12);
  const c = s.color,
    g = s.accent;
  const q = flight ?? 0,
    charging = flight === null;
  const x = body.x,
    y = body.y + 3 + 4 * m.lift,
    z = body.z;
  const count = reduced ? 7 : 15;
  if (charging) {
    const r = 2 + 2.2 * m.power;
    for (let i = 0; i < count; i++) {
      const a = spin + (i * tau) / count;
      const b = a + (tau * 4) / count;
      line(
        put,
        x + r * cos(a),
        y + 0.5 * sin(3 * a),
        z + r * sin(a),
        x + r * cos(b),
        y + 0.5 * sin(3 * b),
        z + r * sin(b),
        0.075,
        c,
      );
      spark(
        put,
        s,
        x + r * cos(a),
        y + 1 + sin(a * 2),
        z + r * sin(a),
        0.4 + 0.34 * m.power,
        a,
        spin,
      );
    }
    for (let n = 0; n < 3; n++)
      put(4, x, y, z, r * 1.4, r * 1.4, 1, n ? c : g, 1, spin + n, spin * 0.35);
    for (const point of pattern(
      s,
      body,
      { ...p, motion: m },
      s.form.radius * (1 + s.tier * 0.18 + m.power * 0.52),
    )) {
      put(
        4,
        point.x,
        p.y,
        point.z,
        point.r * 1.65,
        point.r * 1.65,
        1,
        c,
        1,
        Math.PI / 2,
        t,
      );
    }
    return;
  }
  const zones = pattern(
    s,
    body,
    { ...p, motion: m },
    s.form.radius * (1 + s.tier * 0.18 + m.power * 0.52),
  );
  for (let j = 0; j < count; j++) {
    const a = (tau * j) / count + spin;
    const end = zones[j % zones.length];
    const at = (v) => {
      const k = 1 - v;
      let X = x * k + end.x * v,
        Y = y * k + p.y * v,
        Z = z * k + end.z * v;
      switch (s.f) {
        case 0:
          Y = p.y + v * 15 * k;
          X = p.x + cos(a) * 8 * k;
          Z = p.z + sin(a) * 8 * k;
          break;
        case 1:
          Y = p.y + 25 * (1 - v * v);
          X = p.x + cos(a) * k * 6;
          Z = p.z + sin(a) * k * 6;
          break;
        case 2:
          Y += sin(a) * k * 2;
          X += cos(a) * k * 2;
          break;
        case 3:
          X = end.x + cos(a) * 10 * k;
          Y = p.y + 11 * k;
          Z = end.z + sin(a) * 10 * k;
          break;
        case 4:
          Y += 20 * sin(v * Math.PI);
          break;
        case 5:
          X = end.x - 6 * k;
          Y = p.y + 31 * k;
          Z = end.z + 3 * k;
          break;
        case 6:
          Y += sin(v * Math.PI) * (2 + (j % 5));
          break;
        case 7:
          X = end.x + cos(a + v * 6) * 8 * k;
          Y = p.y + 9 * k;
          Z = end.z + sin(a + v * 6) * 8 * k;
          break;
        case 8:
          X = p.x + cos(a) * 17 * k;
          Y = p.y + 9 * sin(v * Math.PI);
          Z = p.z + sin(a) * 17 * k;
          break;
        case 9:
          X += cos(a) * k * 11;
          Y += sin(v * Math.PI) * 14;
          Z += sin(a) * k * 11;
          break;
      }
      return [X, Y, Z];
    };
    const now = at(q);
    spark(put, s, ...now, 1 + q * 0.8, a, spin);
    for (let k = 0; k < 4; k++)
      line(
        put,
        ...at(Math.max(0, q - k * 0.055)),
        ...at(Math.max(0, q - (k + 1) * 0.055)),
        0.12 * (4 - k),
        k ? c : g,
      );
  }
}
export function eruption(put, line, b, t, reduced) {
  const s = b.spell;
  const u = b.age / b.life,
    k = 1 - u,
    r = b.r;
  const c = b.col,
    g = s?.accent ?? 0xfff1cb;
  const { x, y, z } = b;
  const spin = reduced ? 0 : t * 1.7;
  const n = reduced ? 8 : 32;
  // Debris rises first, followed by a slower set of expanding shock fronts.
  for (let j = 0; j < n; j++) {
    const a = j * 2.39996,
      speed = 0.56 + 0.44 * sin(a * 9) ** 2,
      dist = r * speed * (1 - k ** 3);
    const h = y + Math.sin(Math.PI * u) * speed * (9 + (j % 13));
    const X = x + cos(a) * dist,
      Z = z + sin(a) * dist;
    const size = k * (1.5 + (j % 4) * 0.4);
    if (s) spark(put, s, X, h, Z, size, a, spin);
    else put(2, X, h, Z, size, size * 1.8, size, j % 3 ? c : g, 1, spin, a);
    line(
      put,
      X,
      h,
      Z,
      X - cos(a) * k * 3,
      h - 5 * k * k,
      Z - sin(a) * k * 3,
      0.19 * k,
      j % 2 ? c : g,
    );
  }
  for (let j = 0; j < 3; j++) {
    const f = u - j * 0.105;
    if (f <= 0) continue;
    const w = 2 * r * (1 - (1 - f) ** 4);
    put(
      4,
      x,
      y + j * 0.45,
      z,
      w,
      w,
      1.5 * k,
      j === 1 ? g : c,
      1,
      Math.PI / 2 + 0.055 * sin(spin + j),
      spin,
    );
  }
  if (s) {
    for (const q of b.zones) {
      const rise = Math.sin(Math.PI * Math.min(1, u * 1.5));
      const h = rise * (s.f === 0 ? 27 : s.f === 8 ? 16 : 7);
      if (h > 0.1) {
        put(
          s.e === 5 ? 0 : s.e === 1 ? 2 : 7,
          q.x,
          y + h * 0.5,
          q.z,
          k * 2.5,
          h,
          k * 2.5,
          c,
          1,
          0,
          t,
        );
        put(
          4,
          q.x,
          y + 0.4,
          q.z,
          q.r * rise * 2,
          q.r * rise * 2,
          k,
          g,
          1,
          Math.PI / 2,
          t,
        );
      }
    }
  }
}
