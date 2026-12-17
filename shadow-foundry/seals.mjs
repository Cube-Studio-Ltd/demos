import { conjure } from "./spectacle.mjs";
// All previews and releases share the same measured hand controls.
const tau = Math.PI * 2;
function ring(put, x, y, z, r, c, t, angle = Math.PI / 2) {
  put(4, x, y, z, r * 2, r * 2, 1, c, 1, angle, t);
}
function bolt(put, line, a, b, c, t, weight) {
  let last = a;
  for (let i = 1; i <= 9; i++) {
    const k = i / 9,
      j = Math.sin(Math.PI * k);
    const next = a.map(
      (v, n) =>
        v + (b[n] - v) * k + Math.sin(t * 34 + i * 18 + n * 7) * j * 1.4,
    );
    line(put, ...last, ...next, weight, c);
    last = next;
  }
}
function rock(put, x, y, z, r, c, t) {
  put(2, x, y, z, r, r, r, 0x301329, 0.17, t, t);
  for (let i = 0; i < 8; i++) {
    const a = t + i * 2.4;
    put(
      2,
      x + Math.cos(a) * r * 0.5,
      y + Math.sin(a * 2) * r * 0.43,
      z + Math.sin(a) * r * 0.5,
      r * 0.24,
      r * 0.34,
      r * 0.24,
      i % 2 ? c : 0xffed94,
      1,
      a,
      t,
    );
  }
}
export function drawWeave(
  put,
  line,
  body,
  p,
  path,
  m,
  t,
  reduced,
  flight = null,
) {
  if (path.element)
    return conjure(put, line, body, p, path, m, t, reduced, flight);
  const { x, y, z } = p,
    c = path.color;
  const casting = flight !== null,
    u = flight || 0,
    k = 1 - u,
    spin = (reduced ? 0 : t) * 1.7 + m.roll;
  const size = 0.55 + m.power;
  const h = body.y + 2.8 + m.lift * 3;
  const origin = [body.x + (m.u - 0.5) * 5, h, body.z];
  if (!casting) {
    ring(put, x, y + 0.13, z, 3.5 + size, c, t);
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12 + spin * 0.36,
        d = 4 + size;
      put(
        2,
        x + d * Math.cos(a),
        y + 0.15,
        z + d * Math.sin(a),
        0.19,
        j % 3 ? 0.32 : 1,
        0.19,
        c,
        1,
        a,
        t,
      );
    }
    ring(put, body.x, body.y + 0.2, body.z, 2 + size, c, t);
    for (let j = 0; j < 18; j++) {
      const a = j * 2.4 + spin,
        f = reduced ? 0.45 : (t * 0.57 + j * 0.618) % 1,
        r = (1 - f) * (3 + m.speed * 3);
      put(
        2,
        origin[0] + Math.cos(a) * r,
        h * f + body.y * (1 - f),
        body.z + Math.sin(a) * r,
        0.11,
        0.23 + m.speed * 0.7,
        0.11,
        c,
        1,
        spin,
        t,
      );
    }
  }
  switch (path.index) {
    case 0: {
      if (!casting && !m.lift) {
        ring(put, ...origin, 1, c, t, 0);
        line(put, ...origin, x, y, z, 0.065, c);
        break;
      }
      const alt = (3.5 + 5.5 * m.lift) * (1 - u * u),
        r = 1.3 + m.power * 3.2;
      const bx = x + alt * 0.22,
        by = y + alt;
      rock(put, bx, by, z, r, c, spin);
      if (!casting) ring(put, bx, by, z, r * 0.94, c, t, spin * 0.55);
      for (let j = 0; j < 9; j++) {
        const a = (j * tau) / 9 + spin;
        line(
          put,
          bx + Math.cos(a) * r * 0.45,
          by,
          z + Math.sin(a) * r * 0.45,
          bx + Math.cos(a) * r * 0.59 + (casting ? 3 : 0),
          by + (casting ? 11 : 2 + 2 * m.speed),
          z + Math.sin(a) * r * 0.59,
          0.19 + j * 0.035,
          j % 2 ? c : 0xffec97,
        );
      }
      break;
    }
    case 1: {
      const top = [x, y + 4 + 7 * m.lift, z];
      if (!casting)
        bolt(put, line, origin, top, c, spin, 0.105 + m.speed * 0.16);
      else bolt(put, line, top, [x, y, z], 0xfffffd, spin, 0.74);
      for (let j = 0; j < 5; j++) {
        const a = spin + (j * tau) / 5;
        bolt(
          put,
          line,
          top,
          [x + Math.cos(a) * 7, casting ? y : top[1] - 2, z + Math.sin(a) * 7],
          c,
          spin + j,
          0.12 + u * 0.2,
        );
      }
      break;
    }
    case 2: {
      for (let j = 0; j < 9; j++) {
        const a = m.roll * 1.8 + (j * tau) / 9 + (reduced ? 0 : t * 0.48);
        const r = (4 + (j % 3)) * k;
        const X = x + Math.cos(a) * r,
          Y = y + (1 + 9 * m.lift + (j % 3)) * k + Math.sin(Math.PI * u) * 5,
          Z = z + Math.sin(a) * r;
        put(0, X, Y, Z, 1.1, 1 + (j % 3), 0.95, 0x62424e, 0.16, a, t, a * 0.6);
        line(put, X, Y, Z, X, Y - (casting ? 3 : 0.8), Z, 0.13, c);
      }
      break;
    }
    case 3: {
      const a = m.roll + u * m.dir * 2.6;
      const cx = origin[0] * k + x * u,
        cy = h * k + y * u,
        cz = body.z * k + z * u;
      const r = casting ? 15 : 4 + size;
      for (let j = 0; j < 16; j++) {
        const v = (j - 8) / 8;
        const point = (w) => [
          cx + r * w * Math.cos(a),
          cy + r * w * Math.sin(a),
          cz + (1 - w * w) * r * 0.42,
        ];
        line(
          put,
          ...point(v),
          ...point(v + 0.125),
          0.09 + 0.35 * (1 - v * v),
          j % 2 ? c : 0xedffff,
        );
      }
      break;
    }
    case 4: {
      const ox = origin[0] * k + x * u,
        oy = (body.y + 4 + 8 * m.lift) * k + y * u + Math.sin(u * Math.PI) * 6,
        oz = body.z * k + z * u;
      const r = 0.64 + 3 * m.span + u * 4;
      put(2, ox, oy, oz, r * 1.35, r * 1.35, r * 1.35, 0x0d041a, 0.02, spin, t);
      for (let j = 0; j < 3; j++)
        ring(put, ox, oy, oz, r * (0.94 + j * 0.15), c, t, spin + j);
      for (const side of [-1, 1]) {
        const edge = [ox + side * (1 + m.span * 5), oy - 2 * k, oz];
        put(2, ...edge, 0.72, 0.72, 0.72, 0xfffaf5, 1);
        bolt(put, line, edge, [ox, oy, oz], c, spin, 0.13);
      }
    }
  }
}
