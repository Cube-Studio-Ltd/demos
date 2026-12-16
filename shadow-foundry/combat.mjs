import { arts, followUp, linkWindow } from "./arts.mjs";
const bound = (v, min, max) => Math.min(max, Math.max(min, v));
const damaging = new Set([
  "one",
  "two",
  "three",
  "horns",
  "l-shape",
  "punch-down",
  "punch-left",
  "punch-right",
  "swipe-up",
  "swipe-left",
  "swipe-right",
]);
export class HandCombat {
  constructor() {
    this.previous = null;
    this.queue = [];
    this.ready = new Map();
    this.combos = 0;
    this.barrier = 0;
    this.focus = 0;
    this.thread = null;
    this.slow = 0;
    this.stall = 0;
  }
  cast(id, g, mode, aim, aspect, hit, visual) {
    const art = arts.get(id),
      time = g.elapsed;
    const left = (this.ready.get(id) || 0) - time;
    if (left > 0)
      return {
        message: art.name + " · ready in " + left.toFixed(1) + "s",
        blocked: true,
      };
    const cool = {
      "thumb-up": 8,
      love: 6,
      "middle-pinch": 5,
      "ring-pinch": 1.6,
      "pinky-pinch": 3,
      peace: 2,
      four: 3,
      palm: 2,
      shaka: 2,
    };
    this.ready.set(id, time + (cool[id] ?? 0.45));
    const active = () =>
      g.nodes.filter((n) => mode !== "stars" || n.rank === g.rank);
    const dx = (n) => (n.x - aim.x) * aspect,
      dy = (n) => n.y - aim.y;
    const sorted = active().sort(
      (a, b) => Math.hypot(dx(a), dy(a)) - Math.hypot(dx(b), dy(b)),
    );
    const near = sorted[0],
      inside = (x, y, r) =>
        active().filter((n) => Math.hypot((n.x - x) * aspect, n.y - y) < r);
    const move = (n, x, y) => {
      if (!n) return;
      n.bx = bound(x, 0.09, 0.92);
      n.by = bound(y, 0.2, 0.72);
      n.x = n.bx;
      n.y = n.by;
    };
    const previous = this.previous,
      focused = this.focus > time;
    let combo = followUp(previous, id, time);
    if (
      combo?.effect === "slam" &&
      (!previous.target ||
        !active().includes(previous.target) ||
        !(previous.target.airUntil > time))
    )
      combo = null;
    if (
      combo?.effect === "storm" &&
      (!previous.target ||
        !active().includes(previous.target) ||
        !(previous.target.frozen > time))
    )
      combo = null;
    const target =
      combo?.effect === "slam" || combo?.effect === "storm"
        ? previous.target
        : near;
    const at = target || aim;
    let x = aim.x,
      y = aim.y;
    const struck = new Set();
    const attack = (n, power = 1) => {
      if (!n || struck.has(n) || !active().includes(n)) return;
      struck.add(n);
      hit(n, power + (focused ? 1 : 0));
    };
    const later = (delay, work) => this.queue.push({ at: time + delay, work });
    const position = () => {
      x = at.x;
      y = at.y;
    };
    switch (id) {
      case "one":
        sorted
          .filter((n) => Math.abs(dx(n)) < 0.085)
          .slice(0, 1)
          .forEach((n) => attack(n, 2));
        break;
      case "two":
        sorted
          .filter((n) => Math.abs(Math.abs(dx(n)) - Math.abs(dy(n))) < 0.055)
          .forEach((n) => attack(n));
        break;
      case "three":
        for (const [i, n] of sorted.slice(0, 3).entries())
          later(i * 0.15, () => {
            if (active().includes(n)) {
              visual(id, n.x, n.y);
              attack(n);
            }
          });
        break;
      case "peace":
        g.ward = 0.65;
        later(0.91, () => {
          g.ward = 0.65;
          visual(id, 0.5, 0.66);
        });
        break;
      case "four":
        inside(x, y, 0.34).forEach((n) => (n.frozen = time + 2));
        this.stall = time + 2;
        break;
      case "palm":
        for (const n of inside(x, y, 0.43))
          move(n, n.x + (n.x >= x ? 0.14 : -0.14), n.y - 0.04);
        g.ward = 0.78;
        break;
      case "thumb-up":
        g.hp = Math.min(4, g.hp + 1);
        break;
      case "thumb-down":
        position();
        if (near) {
          near.marked = time + 1;
          later(1, () => {
            if (active().includes(near)) {
              visual(id, near.x, near.y);
              attack(near, 3);
            }
          });
        }
        break;
      case "horns":
        position();
        inside(x, y, 0.27)
          .slice(0, 4)
          .forEach((n) => {
            visual(id, n.x, n.y);
            attack(n);
          });
        break;
      case "love":
        this.barrier = time + 6;
        break;
      case "shaka":
        for (const n of sorted)
          move(n, n.x * 0.36 + x * 0.64, n.y * 0.36 + y * 0.64);
        g.cycle = Math.max(0, g.cycle - 0.9);
        if (mode === "stars") g.limit += 1;
        break;
      case "pinky":
        position();
        this.thread = near ? { n: near, until: time + 5 } : null;
        break;
      case "l-shape":
        sorted
          .filter((n) => Math.abs(dx(n)) < 0.065 || Math.abs(dy(n)) < 0.065)
          .forEach((n) => attack(n));
        break;
      case "tripod":
        this.focus = time + 4;
        break;
      case "pinch":
        position();
        if (near) {
          near.frozen = time + linkWindow;
          this.stall = time + 0.6;
        }
        break;
      case "middle-pinch":
        this.slow = time + 2;
        break;
      case "ring-pinch": {
        const cx = x,
          cy = y;
        later(0.75, () => {
          visual(id, cx, cy);
          inside(cx, cy, 0.26).forEach((n) => attack(n, 2));
        });
        break;
      }
      case "pinky-pinch":
        g.energy = Math.min(3, g.energy + 1);
        if (sorted.length) {
          const oldest = sorted.reduce((a, b) => (a.age > b.age ? a : b));
          oldest.age = Math.max(0, oldest.age - 2);
        }
        break;
      case "punch-up":
        position();
        if (near) {
          near.airUntil = time + linkWindow;
          near.airBase = near.airBase ?? near.y;
        }
        break;
      case "punch-down":
        if (combo?.effect === "slam") {
          x = at.x;
          y = at.airBase;
          at.drop = { from: at.y, to: y, at: time };
          at.airUntil = time + 0.23;
          delete at.airBase;
        } else inside(x, y, 0.19).forEach((n) => attack(n, 2));
        break;
      case "punch-left":
        position();
        if (near) {
          move(near, near.x - 0.2, near.y);
          sorted
            .filter(
              (n) =>
                n !== near &&
                n.x < x &&
                n.x >= near.x - 0.06 &&
                Math.abs(n.y - y) < 0.1,
            )
            .forEach((n) => attack(n, 2));
        }
        break;
      case "punch-right":
        sorted
          .filter((n) => dx(n) > -0.055 && Math.abs(dy(n)) < 0.095)
          .forEach((n) => attack(n, 2));
        break;
      case "swipe-up":
        sorted
          .filter((n) => Math.abs(dx(n)) < 0.14 && dy(n) < 0.09)
          .forEach((n) => attack(n));
        for (const n of sorted)
          if (Math.abs(dx(n)) < 0.2) n.age = Math.max(0, n.age - 0.7);
        break;
      case "swipe-down": {
        const rain = () =>
          active()
            .filter((n) => Math.abs(dx(n)) < 0.13 && dy(n) > -0.08)
            .forEach((n) => hit(n, 1));
        rain();
        later(0.48, () => {
          visual(id, x, y);
          rain();
        });
        break;
      }
      case "swipe-left":
        sorted
          .filter((n) => dx(n) < 0.06 && Math.abs(dy(n)) < 0.16)
          .forEach((n) => attack(n));
        break;
      case "swipe-right":
        sorted
          .filter(
            (n) =>
              dx(n) > -0.055 &&
              Math.abs(dy(n)) < 0.06 + Math.max(0, dx(n)) * 0.62,
          )
          .forEach((n) => attack(n));
        break;
    }
    if (damaging.has(id)) {
      if (this.thread?.until > time) {
        attack(this.thread.n);
        this.thread = null;
      }
      if (this.focus > time) {
        if (mode === "ninja") attack(sorted.find((n) => !struck.has(n)));
        this.focus = 0;
      }
    }
    if (combo) {
      this.combos++;
      if (mode === "mirror") g.exposed = Math.max(g.exposed, 2);
      if (mode === "stars") g.limit += 2;
      const payoff = () => {
        const group =
          combo.effect === "horizon"
            ? active().filter((n) => Math.abs(n.y - y) < 0.28)
            : combo.effect === "lance"
              ? active().slice(0, 3)
              : inside(x, y, 0.46);
        for (const n of group) hit(n, 3);
      };
      if (combo.effect === "slam")
        later(0.23, () => {
          at.y = y;
          delete at.drop;
          payoff();
        });
      else payoff();
    }
    visual(id, x, y, combo?.effect);
    this.previous = { id, at: time, target: near };
    return { message: combo ? combo.name + "!" : art.name, combo };
  }
  tick(g) {
    const due = this.queue.filter((e) => e.at <= g.elapsed);
    this.queue = this.queue.filter((e) => e.at > g.elapsed);
    for (const e of due) e.work();
    for (const n of g.nodes)
      if (n.drop) {
        const k = bound((g.elapsed - n.drop.at) / 0.23, 0, 1);
        n.y = n.drop.from + (n.drop.to - n.drop.from) * k * k;
      } else if (n.airBase != null) {
        if (n.airUntil <= g.elapsed) {
          n.y = n.airBase;
          delete n.airBase;
        } else {
          const age = linkWindow - (n.airUntil - g.elapsed);
          const lift =
            (1 - Math.exp(-age * 12)) *
            Math.min(1, (n.airUntil - g.elapsed) * 4);
          n.y = bound(
            n.airBase - lift * (0.15 + 0.04 * Math.sin(age * 2)),
            0.09,
            0.8,
          );
        }
      }
  }
}
