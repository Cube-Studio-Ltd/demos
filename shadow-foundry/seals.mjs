// opener, aim pose, finisher. Twin rites also require a second synchronized pose.
const recipes = [
  ["punch-down", "Meteor", "ok", "fist", "palm", 0xff8b38, 0.68],
  ["horns", "Fork Lightning", "ok", "peace", "fist", 0x80eeff, 0.36],
  ["pinch", "Gravity Knot", "ok", "horns", "palm", 0xca83ff, 0.82],
  ["three", "Starfall", "three", "one", "swipe-up", 0xff97ce, 0.64],
  ["four", "Iron Cathedral", "four", "two", "swipe-down", 0xffd380, 0.62],
  ["love", "Seraph Wing", "love", "thumb-up", "swipe-left", 0xff71ac, 0.53],
  ["shaka", "Undertow", "shaka", "thumb-down", "swipe-right", 0x46ffe5, 0.6],
  ["punch-up", "Fault Line", "pinky", "pinch", "punch-up", 0xff844e, 0.51],
  [
    "middle-pinch",
    "Dead Hour",
    "tripod",
    "middle-pinch",
    "punch-down",
    0x80dcff,
    0.74,
  ],
  [
    "punch-left",
    "Gale Scythe",
    "l-shape",
    "ring-pinch",
    "punch-left",
    0xbaff67,
    0.52,
  ],
  [
    "punch-right",
    "Solar Ram",
    "pinky-pinch",
    "peace",
    "punch-right",
    0xffc136,
    0.48,
  ],
  [
    "swipe-down",
    "Crown of Ash",
    "horns",
    "fist",
    "palm",
    0xff5527,
    1.05,
    "peace",
  ],
  ["two", "World Splitter", "peace", "two", "fist", 0x98faff, 0.88, "palm"],
  ["tripod", "Black Sun", "love", "palm", "fist", 0xe786ff, 1.18, "horns"],
];
export const paths = recipes.map(
  ([id, name, open, pose, release, color, flight, bridge], index) => ({
    id,
    name,
    open,
    pose,
    release,
    color,
    flight,
    bridge,
    index,
    tier: bridge ? 3 : index < 3 ? 1 : 2,
  }),
);
export const riteFor = (id) => paths.find((p) => p.id === id);
export const choices = (open, twin) =>
  paths.filter((p) => p.open === open && !!p.bridge === twin);
export const motionSign = (pose) => /^(swipe|punch)-/.test(pose);
export function center(a, b) {
  return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a;
}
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
    this.twin = false;
    this.bridge = null;
    this.options = [];
  }
  start(mode, now, y = 0.5, open = "ok", twin = false) {
    this.reset();
    this.mode = mode;
    this.base = y;
    this.until = now + 6800;
    this.options = choices(open, twin);
    this.twin = twin;
    this.bridge = this.options[0]?.bridge;
  }
  select(path, now, hand) {
    this.path = path;
    this.anchor = hand;
    this.until = now + 8000;
    this.pose = null;
  }
  expired(now) {
    return (
      this.mode && (now >= this.until || (this.lost && now - this.lost > 850))
    );
  }
  track(hand, now, other, event) {
    if (this.mode !== "hand" || this.expired(now)) return;
    if (!hand || (this.twin && !other)) {
      this.lost ||= now;
      this.pose = null;
      return;
    }
    this.lost = 0;
    const pose = !this.twin || other.pose === hand.pose ? hand.pose : null;
    if (this.pose !== pose) {
      this.pose = pose;
      this.since = now;
    }
    const held = now - this.since;
    if (this.bridge) {
      if (pose === this.bridge && held >= 140) {
        this.bridge = null;
        this.pose = null;
        this.until = now + 6800;
        return "linked";
      }
      return;
    }
    if (!this.path) {
      const path = this.options.find((r) => r.pose === pose);
      if (
        path &&
        held >= 120 &&
        (path.id !== "punch-down" ||
          hand.y <= Math.max(0.38, this.base - 0.055))
      ) {
        this.select(path, now, center(hand, this.twin ? other : null));
        return "aim";
      }
    } else if (
      motionSign(this.path.release)
        ? event === this.path.release
        : pose === this.path.release && held >= 90
    )
      return "release";
    else if (pose === this.path.pose) return "move";
  }
}
export function drawCharge(put, line, body, path, age, t, reduced) {
  const { color, tier } = path,
    progress = Math.min(1, age / 1.35),
    spin = reduced ? 0 : t * (1.4 + tier * 0.35);
  const { x, y, z } = body;
  const h = y + 3 + progress * 1.4;
  for (let layer = 0; layer < tier; layer++) {
    const r = 2.5 + layer * 1.25 + progress * 0.65;
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6 + spin * (layer % 2 ? -1 : 1),
        b = a + 0.41;
      const point = (k) => [
        x + r * Math.cos(k),
        y + 0.35 + layer * 0.45 + Math.sin(k * 3) * 0.18,
        z + r * Math.sin(k),
      ];
      line(put, ...point(a), ...point(b), 0.085, color);
      const f = reduced ? 0.5 : (age * 1.25 + j * 0.618 + layer * 0.22) % 1;
      const px = x + Math.cos(a) * (r + 3) * (1 - f),
        pz = z + Math.sin(a) * (r + 3) * (1 - f);
      put(
        2,
        px,
        y + f * 5,
        pz,
        0.15,
        0.35 + 0.55 * f,
        0.15,
        j % 3 ? color : 0xfff9e8,
        1,
        a,
        t,
      );
    }
  }
  for (const side of [-1, 1]) {
    const a = spin * side;
    const ox = x + side * (2 + progress),
      oy = h + Math.sin(a) * 0.48;
    put(
      2,
      ox,
      oy,
      z,
      0.55 + progress,
      0.55 + progress,
      0.55 + progress,
      0xffffea,
      1,
    );
    put(4, ox, oy, z, 2 + progress, 2 + progress, 1, color, 1, a, t);
    if (tier === 3) line(put, ox, oy, z, x, y + 11.8, z, 0.14, color);
  }
  if (path.id === "swipe-down") {
    for (let j = 0; j < 9; j++) {
      const angle = (j * 2 * Math.PI) / 9 + spin * 0.55;
      const px = x + 4 * Math.cos(angle),
        pz = z + 4 * Math.sin(angle);
      put(1, px, y + 11.8, pz, 0.94, 2 + progress * 2, 0.94, color, 1, 0, t);
      put(2, px, y + 10.4, pz, 0.7, 0.7, 0.7, 0xffed84, 1);
    }
  } else if (path.id === "two") {
    for (const side of [-1, 1]) {
      const r = 2 + progress * 2;
      line(
        put,
        x - side * r,
        y + 11.8 - r,
        z,
        x + side * r,
        y + 11.8 + r,
        z,
        0.44,
        color,
      );
      put(4, x, y + 11.8, z, 7, 7, 1, color, 1, spin * side, t);
    }
  } else if (tier === 3) {
    put(2, x, y + 11.8, z, 2.6, 2.6, 2.6, 0x150e21, 0.1, spin, t);
    for (let j = 0; j < 3; j++)
      put(
        4,
        x,
        y + 11.8,
        z,
        4 + j * 0.7,
        4 + j * 0.7,
        1,
        color,
        1,
        spin + j,
        t,
      );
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
  if (!["punch-down", "horns", "pinch"].includes(id)) {
    const count = path.tier === 3 ? 20 : 10;
    const d = 1 - u;
    for (let j = 0; j < count; j++) {
      const a = (j * 6.283) / count,
        c = Math.cos(a),
        s = Math.sin(a);
      let px = x + c * 10 * d,
        py = y + d * 10,
        pz = z + s * 10 * d;
      switch (id) {
        case "three":
        case "swipe-down":
          py = y + 26 * (1 - u ** (2 + (j % 4)));
          px = x + c * (3 + (j % 7)) + py * 0.17;
          pz = z + s * (3 + (j % 7));
          break;
        case "four":
          px = x + c * 8;
          pz = z + s * 8;
          py = y + 14 * d;
          break;
        case "love":
        case "shaka":
          px = x + (id === "love" ? 1 : -1) * d * 20;
          py = y + 2 + Math.abs(c) * 4;
          pz = z + s * 11;
          break;
        case "punch-up":
          py = y - 1 + 9 * u;
          px = x + c * 5;
          pz = z + s * 5;
          break;
        case "middle-pinch":
          px = x + c * 10 * d;
          py = y + s * 10 * d + 4;
          pz = z;
          break;
        case "punch-left":
        case "punch-right":
          px = x + (id === "punch-left" ? 1 : -1) * d * 23;
          py = y + 2 + c * 3;
          pz = z + s * 3;
          break;
        case "two":
          px = x + (j - count / 2) * 1.8;
          py = y + 12 * d;
          pz = z + (j % 2 ? -1 : 1) * (j - count / 2) * 1.8;
          break;
        case "tripod":
          px = x + c * 19 * d;
          py = y + 9 * d;
          pz = z + s * 19 * d;
          break;
      }
      const falling = ["three", "swipe-down", "four", "two"].includes(id);
      line(
        put,
        px,
        py,
        pz,
        px + (falling ? 0 : c * 3),
        py + (falling ? 9 : s * 2),
        pz + (falling ? 0 : s * 3),
        path.tier * 0.15,
        color,
      );
      put(2, px, py, pz, 1, falling ? 3 : 1, 1, 0xfffbe8, 1, a, t);
    }
    if (id === "tripod") {
      put(2, x, y + 9 * d, z, 12 * d, 12 * d, 12 * d, 0x11071b, 0, spin, t);
      for (let i = 0; i < 4; i++)
        put(
          4,
          x,
          y + 9 * d,
          z,
          18 * d + 0.1,
          18 * d + 0.1,
          1,
          color,
          1,
          spin + i,
          t,
        );
    }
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
