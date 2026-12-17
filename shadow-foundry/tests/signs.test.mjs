import assert from "node:assert/strict";
import { test } from "node:test";
import { book, HandSigns } from "../signs.mjs";

// Synthetic landmark sequences, in palm-length units before camera projection.
function landmarks(mask, options = {}) {
  const {
    thumb = "tucked",
    touch = -1,
    spread = false,
    dx = 0,
    dy = 0,
    mirror = false,
    scale = 0.12,
    aspect = 4 / 3,
  } = options;
  const p = Array.from({ length: 21 }, () => [0, 0]);
  p[0] = [0, 0];
  p[2] = [-0.38, 0.35];
  const xs = [-0.43, -0.12, 0.16, 0.42];
  for (let j = 0; j < 4; j++) {
    const i = 5 + 4 * j,
      x = xs[j];
    p[i] = [x, 0.88];
    p[i + 1] = [x, 1.2];
    const tipX = x + (spread ? (j === 0 ? -0.26 : j === 1 ? 0.17 : 0) : 0);
    p[i + 2] = [tipX, mask[j] === "1" ? 1.49 : 1.11];
    p[i + 3] = [tipX, mask[j] === "1" ? 1.78 : 0.87];
  }
  p[4] = {
    tucked: [-0.34, 0.95],
    out: [-1.31, 0.76],
    up: [-0.73, 1.55],
    down: [-0.52, -0.34],
  }[thumb];
  if (touch >= 0) {
    p[4] = [p[8 + 4 * touch][0] + 0.04, p[8 + 4 * touch][1] + 0.02];
  }
  return p.map(([x, y]) => ({
    x: 0.5 + dx + ((mirror ? -1 : 1) * scale * x) / aspect,
    y: 0.56 + dy - scale * y,
    z: 0,
  }));
}
const poses = [
  ["one", "1000"],
  ["peace", "1100", { spread: true }],
  ["two", "1100"],
  ["three", "1110"],
  ["four", "1111"],
  ["palm", "1111", { thumb: "out" }],
  ["thumb-up", "0000", { thumb: "up" }],
  ["thumb-down", "0000", { thumb: "down" }],
  ["horns", "1001"],
  ["love", "1001", { thumb: "out" }],
  ["shaka", "0001", { thumb: "out" }],
  ["pinky", "0001"],
  ["l-shape", "1000", { thumb: "out" }],
  ["tripod", "1100", { thumb: "out" }],
  ...["pinch", "middle-pinch", "ring-pinch", "pinky-pinch"].map((id, touch) => [
    id,
    "1111",
    { touch },
  ]),
];
test("every advertised sign has a landmark sequence on both hands", () => {
  const covered = new Set();
  for (const mirror of [false, true])
    for (const aspect of [4 / 3, 16 / 9]) {
      for (const [id, mask, opts] of poses) {
        const tracker = new HandSigns(),
          events = [];
        for (let t = 0; t <= 975; t += 75) {
          const val = tracker.read(
            landmarks(mask, { ...opts, aspect, mirror }),
            t,
            aspect,
          );
          if (val) events.push(val);
        }
        assert.deepEqual(events, [id], id);
        covered.add(id);
      }
      for (const [form, mask] of [
        ["swipe", "1111"],
        ["punch", "0000"],
      ])
        for (const [dir, dx, dy] of [
          ["left", 0.12, 0],
          ["right", -0.12, 0],
          ["up", 0, -0.12],
          ["down", 0, 0.12],
        ]) {
          const tracker = new HandSigns(),
            events = [];
          for (let k = 0; k <= 3; k++) {
            const val = tracker.read(
              landmarks(mask, {
                aspect,
                mirror,
                dx: (dx * k) / 3,
                dy: (dy * k) / 3,
                thumb: form === "swipe" ? "out" : "tucked",
              }),
              k * 75,
              aspect,
            );
            if (val) events.push(val);
          }
          const id = form + "-" + dir;
          assert.deepEqual(events, [id], id);
          covered.add(id);
        }
    }
  assert.deepEqual([...covered].sort(), book.map((s) => s.id).sort());
});
test("loss resets motion history; stationary jitter does not punch", () => {
  const t = new HandSigns();
  for (let k = 0; k < 15; k++)
    assert.equal(
      t.read(landmarks("0000", { dx: 0.004 * Math.sin(k) }), 75 * k, 4 / 3),
      null,
    );
  t.read(null, 1200);
  assert.equal(t.read(landmarks("0000", { dx: 0.25 }), 1275, 4 / 3), null);
});

test("open palm supplies continuous mirrored flight input and clears on fist or tracking loss", () => {
  const signs = new HandSigns();
  const read = (bits, dx, dy, now) =>
    signs.read(landmarks(bits, { thumb: "out", dx, dy }), now, 4 / 3);
  read("1111", 0, 0, 100);
  const center = signs.openPalm;
  read("1111", -0.2, -0.2, 175);
  assert.ok(
    signs.openPalm.x > center.x + 0.19 && signs.openPalm.y < center.y - 0.19,
  );
  read("0000", 0, 0, 250);
  assert.equal(signs.openPalm, null);
  read("1111", 0.2, 0.2, 325);
  assert.ok(
    signs.openPalm.x < center.x - 0.19 && signs.openPalm.y > center.y + 0.19,
  );
  signs.read(null, 400);
  assert.equal(signs.openPalm, null);
});

test("a curved OK circle opens seals, a straight pinch still grabs", () => {
  for (const [mask, expected] of [
    ["0111", "ok"],
    ["1111", "pinch"],
  ]) {
    const signs = new HandSigns();
    const points = landmarks(mask, { touch: 0 });
    signs.read(points, 100, 4 / 3);
    assert.equal(signs.read(points, 350, 4 / 3), expected);
  }
});
