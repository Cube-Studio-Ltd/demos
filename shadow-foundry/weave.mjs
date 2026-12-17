import { registry, spells, schoolOf, formOf } from "./arsenal.mjs";
const starters = [
  [
    "punch-down",
    "Meteor",
    0xff953b,
    0.62,
    2,
    "Aim through OK. Make a fist to lock, draw it back, then open.",
  ],
  [
    "horns",
    "Stormcall",
    0x72eaff,
    0.22,
    2,
    "Two fingers together. Raise them high, then strike down.",
  ],
  [
    "punch-up",
    "Earthbind",
    0xe9b869,
    0.42,
    2,
    "Two fingers together. Sweep sideways, turn the wrist and flick or close.",
  ],
  [
    "two",
    "Rift Blade",
    0x92ffcb,
    0.28,
    1,
    "Hold a V. Tilt to turn the blade, then slash sideways.",
  ],
  [
    "tripod",
    "Black Sun",
    0xeb8bff,
    0.82,
    3,
    "Show both palms. Join, spread, lift and press them together overhead.",
  ],
];
export const paths = starters.map(
  ([id, name, color, flight, tier, guide], index) => ({
    id,
    name,
    color,
    flight,
    tier,
    guide,
    index,
  }),
);
export const riteFor = (id) =>
  registry.get(id) || paths.find((p) => p.id === id);
const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
export function measure(h, pose, aspect = 1) {
  if (!h) return null;
  const d = (i, j) => Math.hypot((h[i].x - h[j].x) * aspect, h[i].y - h[j].y);
  const size = Math.max(0.025, d(0, 9), d(5, 17) * 0.8);
  const long = (i) => d(i, i - 3) > 0.52 * size && d(i, 0) > 1.18 * size;
  const circle =
    d(4, 8) < 0.33 * size && d(8, 0) < 1.34 * size && long(16) && long(20);
  const pair =
    long(8) && long(12) && !long(16) && !long(20) && d(8, 12) < 0.52 * size;
  return {
    pose: circle ? "ok" : pair && pose !== "peace" ? "two" : pose,
    x: 1 - h[9].x,
    y: h[9].y,
    tipX: 1 - (h[8].x + h[circle ? 4 : 12].x) / 2,
    tipY: (h[8].y + h[circle ? 4 : 12].y) / 2,
    size,
    roll: Math.atan2(h[5].y - h[17].y, (h[17].x - h[5].x) * aspect),
  };
}
export const emptyMotion = () => ({
  power: 0.25,
  speed: 0,
  roll: 0,
  span: 0,
  lift: 0,
  u: 0.5,
  v: 0.5,
  dir: 1,
});
export function safeMotion(data) {
  const m = emptyMotion();
  for (const key in m)
    if (Number.isFinite(data?.[key]))
      m[key] = clamp(
        data[key],
        key === "roll" ? -Math.PI : key === "dir" ? -1 : 0,
        key === "roll" ? Math.PI : 1,
      );
  return m;
}
const palm = (h) => h && ["palm", "four"].includes(h.pose);
const hints = {
  aim: "Move the OK circle to aim · Close fist to lock",
  lock: "Pull your fist back",
  pull: "Open your hand to drop the meteor",
  fork: "Lift high for lightning · Sweep sideways for earth",
  storm: "Chop down to strike",
  rock: "Twist to orbit · Flick or close to throw",
  blade: "Tilt to rotate · Slash sideways",
  join: "Bring your palms together",
  spread: "Pull both hands apart",
  rise: "Lift the orb · Join palms overhead",
  keys: "Move to aim · Hold Space to charge · Release to cast",
};
export class Weave {
  constructor() {
    this.reset();
  }
  reset() {
    this.rune = null;
    this.together = null;
    this.mode = null;
    this.path = null;
    this.phase = "";
    this.candidate = null;
    this.prev = null;
    this.lock = null;
    this.m = emptyMotion();
    this.last = 0;
    this.since = 0;
    this.gap = Infinity;
    this.down = false;
    this.oldGap = null;
    this.bothAt = null;
    this.keyAt = null;
  }
  get hint() {
    if (this.phase === "channel")
      return "Aim · Swipe or punch ↑ ↓ ← → · Two fists / palms";
    return hints[this.phase] || "";
  }
  set(phase, now) {
    this.phase = phase;
    this.since = now;
  }
  expired(now) {
    return this.mode === "hand" && now - this.last > 1300;
  }
  start(index, h, now) {
    this.mode = "hand";
    this.path = paths[index];
    this.base = h;
    this.last = now;
    this.prev = h;
    this.peak = h.y;
    this.set(["aim", "fork", "rock", "blade", "join"][index], now);
  }
  track(a, b, now, event) {
    if (this.expired(now)) return "cancel";
    if (this.phase === "element") {
      if (!a) return "wait";
      this.last = now;
      const e = schoolOf(a.pose);
      if (e !== this.rune) {
        this.rune = e;
        this.since = now;
      }
      if (e < 0 || now - this.since < 160) return "wait";
      this.path = spells[e * 10];
      this.base = this.prev = a;
      this.set("channel", now);
      return "start";
    }
    if (this.phase === "channel") {
      if (!a) return "wait";
      const m = this.m,
        dt = Math.max(30, now - this.last);
      m.speed = clamp(
        (Math.hypot(a.x - this.prev.x, a.y - this.prev.y) * 700) / dt,
      );
      this.last = now;
      this.prev = a;
      const age = now - this.since;
      const twin =
        b &&
        Math.abs(a.x - b.x) > 0.14 &&
        (palm(a) && palm(b)
          ? "twin-palm"
          : a.pose === "fist" && b.pose === "fist"
            ? "twin-fist"
            : null);
      if (twin !== this.together) {
        this.together = twin;
        this.joinedAt = now;
      }
      const f = formOf(
        twin
          ? now - this.joinedAt >= 130
            ? twin
            : null
          : schoolOf(a.pose) === this.rune
            ? null
            : event,
      );
      m.power = clamp(0.28 + age / 1800 + 0.35 * m.speed);
      if (f >= 0 && age > 180) {
        this.path = spells[this.rune * 10 + f];
        return "cast";
      }
      if (!twin && schoolOf(a.pose) === this.rune) {
        m.u = clamp(0.5 + (a.x - 0.5) * 1.85, 0.03, 0.97);
        m.v = clamp(0.5 + (a.y - 0.5) * 1.62, 0.03, 0.97);
        m.roll = angle(a.roll - this.base.roll);
        m.lift = clamp(1 - a.y);
      }
      return "move";
    }
    if (!this.mode && a?.pose === "horns") {
      if (this.candidate !== "horns") {
        this.candidate = "horns";
        this.since = now;
      }
      if (now - this.since < 340) return "wait";
      this.mode = "hand";
      this.last = now;
      this.set("element", now);
      return "element";
    }
    if (!this.mode) {
      const index =
        palm(a) && palm(b) && Math.abs(a.x - b.x) > 0.2
          ? 4
          : a?.pose === "ok"
            ? 0
            : a?.pose === "two"
              ? 1
              : a?.pose === "peace"
                ? 3
                : -1;
      if (index < 0) {
        this.candidate = null;
        return;
      }
      if (this.candidate !== index) {
        this.candidate = index;
        this.since = now;
      }
      if (now - this.since < (index === 3 ? 250 : 140)) return "wait";
      this.start(index, a, now);
      return "start";
    }
    if (this.mode !== "hand") return;
    const m = this.m,
      base = this.base,
      prev = this.prev,
      dt = Math.max(0.025, (now - this.last) / 1000);
    if (!a) {
      m.speed *= 0.4;
      return "wait";
    }
    // A second hand or duplicate detection must not steal the active wrist.
    if (
      b &&
      this.path.index !== 4 &&
      Math.hypot(b.x - prev.x, b.y - prev.y) <
        Math.hypot(a.x - prev.x, a.y - prev.y)
    )
      a = b;
    const dx = a.x - prev.x,
      dy = a.y - prev.y;
    m.speed = clamp(
      ((Math.hypot(dx, dy) + Math.abs(angle(a.roll - prev.roll)) * 0.055) /
        dt) *
        0.75,
    );
    m.roll = angle(a.roll - base.roll);
    m.dir = dx < 0 ? -1 : 1;
    this.last = now;
    this.prev = a;
    const age = now - this.since;
    const aim = (u, v) => {
      m.u = clamp(0.5 + (u - 0.5) * 1.65, 0.04, 0.96);
      m.v = clamp(0.5 + (v - 0.5) * 1.42, 0.04, 0.96);
    };
    switch (this.phase) {
      case "aim":
        if (a.pose === "fist") {
          this.fist = a;
          this.set("lock", now);
          return "lock";
        }
        if (a.pose === "ok" || a.pose === "pinch") aim(a.tipX, a.tipY);
        break;
      case "lock":
      case "pull": {
        if (a.pose === "fist") {
          const pull = clamp(
            (1 - a.size / this.fist.size) * 1.7 +
              Math.max(0, this.fist.y - a.y) * 1.6,
          );
          m.power = 0.18 + 0.82 * pull;
          m.lift = pull;
          if (pull > 0.32 && this.phase === "lock") {
            this.set("pull", now);
            return "beat";
          }
        }
        if (this.phase === "pull" && palm(a)) return "cast";
        break;
      }
      case "fork": {
        aim(a.tipX, a.tipY);
        if (base.y - a.y > 0.16 && a.y < 0.46) {
          this.peak = a.y;
          this.set("storm", now);
          m.lift = clamp((base.y - a.y) * 3.5);
          return "lock";
        }
        if (
          Math.abs(a.x - base.x) > 0.105 ||
          Math.abs(m.roll) > 0.75 ||
          (base.y < 0.56 && age > 1350)
        ) {
          this.path = paths[2];
          this.set("rock", now);
          return "shift";
        }
        break;
      }
      case "storm":
        this.peak = Math.min(this.peak, a.y);
        m.lift = clamp((base.y - this.peak) * 3.5);
        m.power = clamp(0.45 + m.lift * 0.4 + m.speed * 0.25);
        // A fast chop can blur the hand out of view. Use two downward samples
        // after the apex, or a full stroke for slower motion.
        const chop =
          this.down && dy / dt > 0.24 && a.y - this.peak > 0.036 && age > 220;
        this.down = dy / dt > 0.08;
        if (
          chop ||
          (a.y - this.peak > 0.135 &&
            (dy / dt > 0.55 || a.y - this.peak > 0.33))
        )
          return "cast";
        break;
      case "rock":
        m.lift = clamp(0.5 + (base.y - a.y) * 2 + Math.abs(m.roll) * 0.13);
        m.power = clamp(0.26 + m.lift * 0.45 + Math.abs(m.roll) * 0.19);
        if (
          age > 220 &&
          (a.pose === "fist" ||
            (dy > 0.1 && dy / dt > 0.83) ||
            a.tipY - a.y > 0.15)
        ) {
          m.power = clamp(m.power + m.speed * 0.4);
          return "cast";
        }
        aim(a.x, a.y - 0.06);
        break;
      case "blade":
        if (a.pose === "fist" || a.pose === "two") return "cancel";
        m.power = clamp(0.3 + Math.abs(m.roll) * 0.25 + m.speed * 0.58);
        if (
          Math.abs(dx) / dt > 0.8 &&
          Math.abs(a.x - base.x) > 0.12 &&
          age > 100
        )
          return "cast";
        aim(a.x, a.y);
        break;
      case "join":
      case "spread":
      case "rise": {
        // At palm contact the landmark model often merges both palms into one.
        const gap = b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
        const y = b ? (a.y + b.y) / 2 : a.y;
        const merged =
          !b &&
          this.gap < 0.31 &&
          Math.abs(a.x - this.mid) < 0.14 &&
          now - this.bothAt < 420;
        if (!b && !merged) {
          this.last = this.bothAt ?? this.since;
          return "wait";
        }
        if (b) {
          this.mid = (a.x + b.x) / 2;
          this.bothAt = now;
          this.gap = gap;
        }
        m.span = clamp(gap * 1.55);
        m.lift = clamp((0.74 - y) * 2);
        m.speed = clamp(
          Math.max(m.speed, (Math.abs(gap - (this.oldGap ?? gap)) / dt) * 0.55),
        );
        this.oldGap = gap;
        if (this.phase === "join" && gap < 0.135) {
          this.set("spread", now);
          return "beat";
        }
        if (this.phase === "spread" && gap > 0.32) {
          this.set("rise", now);
          this.widest = gap;
          return "beat";
        }
        if (this.phase === "rise") {
          this.widest = Math.max(this.widest, gap);
          m.power = clamp(this.widest + 0.36 * m.lift + 0.12);
          if (gap < 0.15 && y < 0.45 && age > 190) return "cast";
        }
        if (b && gap > 0.18) aim(this.mid, 0.5);
        break;
      }
    }
    return "move";
  }
}
