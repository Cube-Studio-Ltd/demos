import { test } from "node:test";
import assert from "node:assert/strict";
import { Weave, measure, paths, riteFor, safeMotion } from "../weave.mjs";
import { drawWeave } from "../seals.mjs";
import { book } from "../signs.mjs";
const hand = (pose, x = 0.5, y = 0.62, size = 0.2, roll = 0) => ({
  pose,
  x,
  y,
  size,
  roll,
  tipX: x,
  tipY: y - 0.13,
});
function open(pose, other) {
  const w = new Weave();
  const a = hand(pose);
  assert.equal(w.track(a, other, 0), "wait");
  assert.equal(w.track(a, other, 300), "start");
  return w;
}
test("meteor keeps its aim when closing, needs a pull, and releases on open", () => {
  const w = open("ok");
  assert.equal(w.track(hand("ok", 0.65), null, 12000), "cancel");
  // Repeat with regular sampling to exercise an indefinite hold.
  const live = open("ok");
  for (let i = 400; i < 14000; i += 100) live.track(hand("ok", 0.65), null, i);
  const u = live.m.u;
  assert.ok(u > 0.5);
  assert.equal(live.track(hand("fist"), null, 14000), "lock");
  assert.notEqual(live.track(hand("palm"), null, 14100), "cast");
  assert.equal(live.track(hand("fist", 0.35, 0.48, 0.13), null, 14200), "beat");
  assert.equal(live.m.u, u);
  assert.ok(live.m.power > 0.7);
  assert.equal(live.track(hand("palm"), null, 14300), "cast");
});
test("a curved circle wins over a pinch label", () => {
  const h = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.6 }));
  h[0].y = 0.8;
  h[16].y = h[20].y = 0.4;
  assert.equal(measure(h, "pinch").pose, "ok");
  h[8].y = h[4].y = 0.4;
  assert.equal(measure(h, "pinch").pose, "pinch");
});
test("lightning commits after rising and chopping, not from losing tracking", () => {
  const w = open("two");
  assert.equal(w.track(hand("two", 0.55, 0.34), null, 400), "lock");
  assert.equal(w.track(null, null, 500), "wait");
  w.track(hand("two", 0.55, 0.35), null, 650);
  assert.equal(w.track(hand("two", 0.55, 0.6), null, 750), "cast");
});
test("a horizontal sweep routes to earth and rotation wraps smoothly", () => {
  const w = open("two");
  assert.equal(w.track(hand("two", 0.68), null, 400), "shift");
  w.track(hand("two", 0.69, 0.5, 0.18, 1), null, 650);
  assert.equal(w.m.roll, 1);
  assert.ok(w.m.lift > 0.65);
  assert.equal(w.track(hand("fist"), null, 810), "cast");
});
test("a V rotates before a horizontal slash", () => {
  const w = open("peace");
  w.track(hand("peace", 0.53, 0.62, 0.2, 0.8), null, 430);
  assert.ok(w.m.roll > 0.7);
  assert.equal(w.track(hand("peace", 0.76), null, 530), "cast");
});
test("black sun requires contact, expansion and a raised second contact", () => {
  const w = open("palm", hand("palm", 0.85));
  const frame = (gap, y, now) =>
    w.track(
      hand("palm", 0.5 - gap / 2, y),
      hand("palm", 0.5 + gap / 2, y),
      now,
    );
  assert.equal(frame(0.08, 0.6, 500), "beat");
  assert.equal(frame(0.56, 0.72, 650), "beat");
  assert.notEqual(frame(0.1, 0.62, 900), "cast");
  frame(0.23, 0.32, 1000);
  assert.equal(w.track(hand("palm", 0.5, 0.32), null, 1080), "cast");
});
test("one lost hand can't detonate widely separated palms", () => {
  const w = open("palm", hand("palm", 0.9));
  w.track(hand("palm", 0.45), hand("palm", 0.55), 450);
  w.track(hand("palm", 0.2), hand("palm", 0.8), 550);
  assert.equal(w.track(hand("palm", 0.5, 0.25), null, 900), "wait");
  assert.equal(w.track(null, null, 2200), "cancel");
});
test("peer inputs are bounded", () => {
  const m = safeMotion({ power: Infinity, span: -1, roll: 50, u: 7 });
  assert.equal(m.power, 0.25);
  assert.equal(m.span, 0);
  assert.equal(m.roll, Math.PI);
  assert.equal(m.u, 1);
});
for (const path of paths)
  test(path.name + " preview and flight use finite geometry", () => {
    assert.ok(book.some((s) => s.id === path.id));
    assert.equal(riteFor(path.id), path);
    let count = 0;
    const put = (...args) => {
      count++;
      assert.ok(args.every(Number.isFinite));
    };
    for (const reduced of [true, false])
      for (const u of [null, 0, 0.5, 1]) {
        drawWeave(
          put,
          (_, ...args) => put(...args),
          { x: 1, y: 2, z: 3 },
          { x: 11, y: 9, z: 23 },
          path,
          safeMotion({ power: 1, roll: 0.7, lift: 0.8 }),
          2,
          reduced,
          u,
        );
      }
    assert.ok(count > 0);
  });
