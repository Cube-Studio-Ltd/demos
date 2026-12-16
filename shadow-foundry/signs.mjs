// Directions refer to the mirrored preview. Distances use camera pixel aspect
// and palm size so thresholds scale with the player and their camera.
const signs = [
  ["one", "One", "Raise only the index finger.", "slash"],
  ["peace", "Peace", "Spread index and middle fingers into a V.", "ward"],
  [
    "two",
    "Twin blade",
    "Keep index and middle extended close together.",
    "slash",
  ],
  ["three", "Three", "Extend index, middle and ring together.", "nova"],
  ["four", "Four", "Extend four fingers with your thumb tucked.", "ward"],
  ["palm", "Open palm", "Spread all five fingers and hold still.", "ward"],
  [
    "thumb-up",
    "Thumbs up",
    "Close four fingers and point the thumb up.",
    "ward",
  ],
  [
    "thumb-down",
    "Thumbs down",
    "Close four fingers and point the thumb down.",
    "nova",
  ],
  ["horns", "Horns", "Extend index and pinky, with thumb tucked.", "nova"],
  ["love", "Love", "Extend thumb, index and pinky.", "ward"],
  ["shaka", "Shaka", "Extend only thumb and pinky.", "ward"],
  ["pinky", "Pinky", "Raise only your pinky.", "slash"],
  ["l-shape", "L sign", "Extend index and thumb in an L.", "slash"],
  ["tripod", "Tripod", "Extend thumb, index and middle.", "nova"],
  [
    "pinch",
    "Pinch",
    "Touch thumb to index; keep the other fingertips apart.",
    "aim",
  ],
  [
    "middle-pinch",
    "Middle pinch",
    "Touch thumb to middle fingertip with index extended.",
    "ward",
  ],
  [
    "ring-pinch",
    "Ring pinch",
    "Touch thumb to ring fingertip with index extended.",
    "nova",
  ],
  [
    "pinky-pinch",
    "Pinky pinch",
    "Touch thumb to pinky fingertip with index extended.",
    "slash",
  ],
];
for (const [form, label] of [
  ["punch", "fist"],
  ["swipe", "open hand"],
]) {
  for (const dir of ["up", "down", "left", "right"])
    signs.push([
      form + "-" + dir,
      form[0].toUpperCase() + form.slice(1) + " " + dir,
      "Move a " + label + " quickly " + dir + " across the preview.",
      form === "swipe"
        ? "slash"
        : dir === "down"
          ? "nova"
          : dir === "up"
            ? "ward"
            : "slash",
    ]);
}
export const book = signs.map(([id, name, hint, spell]) => ({
  id,
  name,
  hint,
  spell,
}));
export const byId = new Map(book.map((g) => [g.id, g]));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function decode(hand, aspect) {
  const p = hand.map((v) => ({ x: (1 - v.x) * aspect, y: v.y }));
  const size = Math.max(dist(p[0], p[9]), dist(p[5], p[17]) * 0.75, 0.025);
  const bits = [5, 9, 13, 17].map((i) => {
    const a = p[i],
      b = p[i + 1],
      c = p[i + 3];
    const straight =
      ((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y)) /
      (dist(a, b) * dist(b, c) || 1);
    return straight > 0.26 && dist(a, c) > size * 0.45;
  });
  const mask = bits.map((v) => (v ? "1" : "0")).join("");
  const touch = [8, 12, 16, 20].map((i) => dist(p[4], p[i]) / size);
  const closest = touch.indexOf(Math.min(...touch));
  const thumb =
    dist(p[4], p[5]) > size * 0.62 &&
    dist(p[4], p[17]) > dist(p[5], p[17]) * 1.08;
  let pose = null,
    form = null;
  if (mask === "0000") {
    form = "punch";
    const dx = p[4].x - p[2].x,
      dy = p[4].y - p[2].y;
    if (
      Math.abs(dy) > size * 0.55 &&
      Math.abs(dy) > Math.abs(dx) * 1.12 &&
      dist(p[4], p[5]) > size * 0.4
    )
      pose = dy < 0 ? "thumb-up" : "thumb-down";
  } else if (
    touch[closest] < 0.27 &&
    dist(p[8 + closest * 4], p[5 + closest * 4]) > 0.28 * size &&
    (closest === 0 || bits[0])
  ) {
    pose = ["pinch", "middle-pinch", "ring-pinch", "pinky-pinch"][closest];
  } else if (mask === "1111") {
    pose = thumb ? "palm" : "four";
    form = "swipe";
  } else if (mask === "1100") {
    pose = thumb ? "tripod" : dist(p[8], p[12]) > size * 0.39 ? "peace" : "two";
  } else if (mask === "1000") pose = thumb ? "l-shape" : "one";
  else if (mask === "1001") pose = thumb ? "love" : "horns";
  else if (mask === "0001") pose = thumb ? "shaka" : "pinky";
  else if (mask === "1110") pose = "three";
  return {
    pose,
    form,
    x: (p[0].x + p[9].x) / 2,
    y: (p[0].y + p[9].y) / 2,
    size,
  };
}
export class HandSigns {
  constructor() {
    this.reset();
  }
  reset() {
    this.history = [];
    this.candidate = null;
    this.since = 0;
    this.fired = null;
    this.quietUntil = 0;
    this.last = 0;
    this.travel = null;
  }
  read(hand, now, aspect = 1) {
    if (!hand || hand.length !== 21) {
      this.reset();
      return null;
    }
    if (now - this.last > 300) this.reset();
    this.last = now;
    const g = decode(hand, aspect);
    if (!g.form || this.history.at(-1)?.form !== g.form) this.history = [];
    this.history.push({ ...g, t: now });
    this.history = this.history.filter((v) => now - v.t <= 350);
    const start = this.history[0],
      dx = g.x - start.x,
      dy = g.y - start.y,
      ax = Math.abs(dx),
      ay = Math.abs(dy);
    const travel = Math.max(ax, ay);
    if (
      g.form &&
      now >= this.quietUntil &&
      this.history.length >= 3 &&
      now - start.t >= 95 &&
      travel > Math.max(0.074, g.size * 0.72) &&
      travel > Math.min(ax, ay) * 1.4 &&
      travel / (now - start.t) > 0.00043
    ) {
      const dir =
        ax > ay ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
      this.travel = { dx: dx / aspect, dy };
      this.quietUntil = now + 400;
      this.history = [];
      this.fired = g.pose;
      this.candidate = g.pose;
      this.since = now;
      return g.form + "-" + dir;
    }
    if (g.pose !== this.candidate) {
      this.candidate = g.pose;
      this.since = now;
    }
    if (!g.pose && now - this.since >= 100) this.fired = null;
    if (
      g.pose &&
      g.pose !== this.fired &&
      now >= this.quietUntil &&
      now - this.since >= (g.pose.endsWith("pinch") ? 85 : 230) &&
      travel < g.size * 0.5
    ) {
      this.fired = g.pose;
      this.quietUntil = now + 180;
      return g.pose;
    }
    return null;
  }
}
