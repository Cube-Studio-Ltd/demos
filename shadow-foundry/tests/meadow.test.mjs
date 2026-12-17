import { test } from "node:test";
import assert from "node:assert/strict";
import { Meadow } from "../meadow.mjs";
import { progress, comboCard } from "../coach.mjs";
import { paths, emptyMotion } from "../weave.mjs";
test("two pilots see the same meadow and can break every kind of scenery", () => {
  const a = new Meadow(),
    b = new Meadow();
  a.around(0, 0);
  b.around(84, -110);
  const sample = a.targets(0, 0, 120);
  assert.deepEqual(
    new Set(sample.map((o) => o.kind)),
    new Set(["tree", "hill", "peak", "grass", "mill", "house"]),
  );
  for (const o of sample) {
    const [x, z, i] = o.id.split(",").map(Number);
    const remote = b.tile(x, z).objects[i];
    assert.deepEqual(remote, o);
    a.damage.set(o.id, 0);
    b.damage.set(o.id, 0);
    assert.equal(b.hp(remote), 0);
  }
  a.around(-950, 1120);
  a.around(0, 0);
  assert.equal(a.targets(0, 0, 120).length, 0);
  a.damage.clear();
  assert.deepEqual(a.targets(0, 0, 120), sample);
});
test("the meadow renders grass and stays inside the instance budget", () => {
  const a = new Meadow();
  for (const point of [
    [0, 0],
    [-181, -555],
    [300, 45],
  ]) {
    a.around(...point);
    let count = 0,
      grass = 0;
    a.draw(
      (...args) => {
        count++;
        if (args[0] === 5) grass++;
        assert.ok(args.every(Number.isFinite));
      },
      () => false,
      () => false,
      2,
    );
    assert.equal(grass, 400);
    assert.ok(count < 17000);
  }
});
test("combo cards show a result and at least three illustrated steps for every spell", () => {
  for (const p of paths) {
    const card = comboCard(p);
    assert.ok(card.includes(p.name));
    assert.ok(card.includes("<small>"));
    assert.ok(card.match(/<svg/g).length >= 3);
  }
});
test("hand and keyboard guidance follows the live spell phase", () => {
  const m = emptyMotion();
  assert.equal(progress(0, "aim", m), 1);
  assert.equal(progress(0, "lock", m), 2);
  assert.equal(progress(0, "pull", m), 3);
  assert.equal(progress(2, "fork", m), 1);
  assert.equal(progress(2, "rock", { ...m, roll: 0.4 }), 3);
  assert.equal(progress(4, "rise", { ...m, lift: 0.8 }), 4);
  assert.equal(progress(1, "keys", m, true, null), 2);
  assert.equal(progress(1, "keys", m, true, 500), 3);
});
