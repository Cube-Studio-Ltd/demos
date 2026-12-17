import test from "node:test";
import assert from "node:assert/strict";
import { spring, pull, trajectory, pilotPose } from "../motion.mjs";

test("a long frame preserves spring position and velocity", () => {
  const reference = spring(40, 10, 0, 0.12, 16);
  let state = [40, 10];
  for (let i = 0; i < 12; i++) state = spring(...state, 0, 0.01, 16);
  state.forEach((x, i) => assert.ok(Math.abs(x - reference[i]) < 1e-9));
});
test("a heavy roof lags a caught missile and both settle at the grip", () => {
  const owner = { x: 0, y: 0, z: 0 };
  const objects = ["roof", "missile"].map((kind) => ({
    kind,
    x: 20,
    y: 0,
    z: 0,
  }));
  for (const h of objects) pull(h, owner, 0.1);
  assert.ok(objects[0].x > objects[1].x);
  for (const h of objects) {
    for (let i = 0; i < 120; i++) pull(h, owner, 1 / 60);
    assert.ok(Math.hypot(h.x, h.y - 6, h.z) < 0.001);
  }
});
test("throw winds back and arcs to the aimed point with a flatter missile path", () => {
  const b = {
    from: { x: 0, y: 2, z: 0 },
    to: { x: 42, y: 2, z: 0 },
    duration: 0.5,
    kind: "roof",
  };
  assert.deepEqual(trajectory(b, -0.16), b.from);
  assert.ok(trajectory(b, 0.025).x < 0);
  assert.ok(
    trajectory(b, 0.25).y > trajectory({ ...b, kind: "missile" }, 0.25).y,
  );
  assert.deepEqual(trajectory(b, 0.6), b.to);
});
test("turns bank, wings trail on landing and reduced motion softens recoil", () => {
  const pose = (reduced) => {
    const b = { x: 0, y: 8, z: 0 };
    pilotPose(b, 0.1, 0, reduced);
    b.x = 6;
    b.y = 0;
    const turn = pilotPose(b, 0.1, 0.1, reduced);
    assert.ok(turn.bank > 0 && turn.wing > 0);
    return pilotPose(b, 0.05, 0.15, reduced).stretch;
  };
  assert.ok(pose(false) < pose(true) && pose(true) < 1);
});
