export const paths = [
  {
    id: "punch-down",
    name: "Meteor",
    pose: "fist",
    release: "palm",
    hint: "Open palm",
    color: 0xff8b38,
    flight: 0.68,
  },
  {
    id: "horns",
    name: "Fork Lightning",
    pose: "peace",
    release: "fist",
    hint: "Close fist",
    color: 0x80eeff,
    flight: 0.36,
  },
  {
    id: "pinch",
    name: "Gravity Knot",
    pose: "horns",
    release: "palm",
    hint: "Open palm",
    color: 0xca83ff,
    flight: 0.82,
  },
];
export const riteFor = (id) => paths.find((r) => r.id === id);

// Time-based holds avoid firing a second art while the fingers change shape.
export class Seal {
  constructor() {
    this.reset();
  }
  reset() {
    this.mode = null;
    this.path = null;
    this.anchor = null;
    this.pose = null;
    this.until = 0;
    this.lost = 0;
  }
  start(mode, now, y = 0.5) {
    this.reset();
    this.mode = mode;
    this.base = y;
    this.until = now + 5500;
  }
  select(path, now, hand) {
    this.path = path;
    this.anchor = hand;
    this.until = now + 8000;
    this.pose = null;
  }
  expired(now) {
    return (
      this.mode && (now >= this.until || (this.lost && now - this.lost > 650))
    );
  }
  track(hand, now) {
    if (this.mode !== "hand") return;
    if (!hand) {
      this.lost ||= now;
      this.pose = null;
      return;
    }
    this.lost = 0;
    const { pose, y } = hand;
    if (this.pose !== pose) {
      this.pose = pose;
      this.since = now;
    }
    const held = now - this.since;
    if (!this.path) {
      const path = paths.find((r) => r.pose === pose);
      if (
        path &&
        held >= 120 &&
        (pose !== "fist" || y <= Math.max(0.38, this.base - 0.055))
      ) {
        this.select(path, now, hand);
        return "aim";
      }
    } else if (pose === this.path.release && held >= 90) return "release";
    else if (pose === this.path.pose) return "move";
  }
}
export function drawSeal(put, line, p, path, q, t, reduced) {
  const { color, id } = path;
  const aiming = q === null;
  const u = aiming ? 0 : Math.min(1, q);
  const r = aiming ? 5 : 6 - 3 * u;
  const { x, y, z } = p;
  const spin = reduced ? 0 : t * 1.6;
  for (let i = 0; i < 12; i++) {
    const a = spin + (i * Math.PI) / 6,
      b = a + 0.35;
    line(
      put,
      x + r * Math.cos(a),
      y,
      z + r * Math.sin(a),
      x + r * Math.cos(b),
      y,
      z + r * Math.sin(b),
      0.15,
      color,
    );
    if (i % 3 === 0)
      put(
        2,
        x + r * Math.cos(a),
        y + 0.45,
        z + r * Math.sin(a),
        0.42,
        1.35,
        0.42,
        color,
        1,
      );
  }
  if (aiming) {
    put(4, x, y + 0.4, z, 2.6, 2.6, 1, color, 1, spin, t);
    return;
  }
  if (id === "punch-down") {
    const h = 25 * (1 - u * u),
      size = 2 + u * 3;
    put(
      2,
      x + h * 0.25,
      y + h,
      z,
      size,
      size * 1.22,
      size,
      0x73203f,
      0.45,
      spin,
      t,
    );
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4 + spin,
        d = size * 0.52;
      put(
        2,
        x + h * 0.25 + d * Math.cos(a),
        y + h + (j % 3) * 0.6,
        z + d * Math.sin(a),
        size * 0.43,
        size * 0.78,
        size * 0.43,
        j % 2 ? color : 0xffdf80,
        1,
        a,
        t,
      );
    }
    for (let j = 0; j < 5; j++)
      line(
        put,
        x + h * 0.25,
        y + h,
        z,
        x + h * 0.25 + 3 + Math.sin(j * 4),
        y + h + 9 + j,
        z + Math.cos(j * 3) * 2,
        1 - j * 0.14,
        j % 2 ? color : 0xffcf69,
      );
  } else {
    const storm = id === "horns";
    for (let j = 0; j < 3; j++) {
      let last = [x, y, z];
      for (let k = 1; k <= 8; k++) {
        const a = spin * 3 + j * 2.094 + k * 0.36,
          d = storm ? 1.5 : k * 1.6 * (1 - u);
        const next = [
          x + Math.cos(a) * d,
          y + (storm ? k * 3 * (1 - u) : k * 0.38),
          z + Math.sin(a) * d,
        ];
        line(put, ...last, ...next, 0.23, color);
        last = next;
      }
    }
    if (!storm) put(2, x, y, z, 4 * u, 4 * u, 4 * u, 0x170925, 0.15);
  }
}
