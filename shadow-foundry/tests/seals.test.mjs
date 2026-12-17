import { test } from "node:test";
import assert from "node:assert/strict";
import { Seal, paths } from "../seals.mjs";
for (const path of paths)
  test(path.name + " requires a held sign and a distinct finish", () => {
    const seal = new Seal();
    seal.start("hand", 100, 0.6);
    const hold = { pose: path.pose, x: 0.5, y: 0.4 },
      release = { pose: path.release };
    assert.equal(seal.track(release, 120), undefined);
    assert.equal(seal.track(hold, 150), undefined);
    assert.equal(seal.track(hold, 300), "aim");
    assert.equal(seal.path, path);
    assert.equal(seal.track(hold, 400), "move");
    assert.equal(seal.track(release, 450), undefined);
    assert.equal(seal.track(release, 550), "release");
  });
test("low fist, brief tracking loss and timeouts don't cast", () => {
  const seal = new Seal();
  seal.start("hand", 100, 0.6);
  for (const now of [200, 400])
    assert.equal(seal.track({ pose: "fist", y: 0.61 }, now), undefined);
  seal.track(null, 500);
  assert.ok(!seal.expired(800));
  assert.ok(seal.expired(1200));
  seal.start("keys", 1400);
  assert.ok(seal.expired(7000));
});
