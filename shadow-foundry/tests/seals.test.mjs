import { test } from "node:test";
import assert from "node:assert/strict";
import { book } from "../signs.mjs";
import { Seal, paths, riteFor, motionSign } from "../seals.mjs";
test("each sign appears in a recipe and each spell has its own effect", () => {
  const used = new Set(
    paths.flatMap((p) => [p.open, p.bridge, p.pose, p.release]),
  );
  assert.deepEqual(
    book.filter((s) => !used.has(s.id)),
    [],
  );
  for (const p of paths) {
    assert.equal(riteFor(p.id), p);
    assert.ok(book.some((s) => s.id === p.id));
  }
});
for (const p of paths)
  test(p.name + " needs the right steps in order", () => {
    const seal = new Seal(),
      twin = !!p.bridge;
    seal.start("hand", 100, 0.6, p.open, twin);
    const pose = (id, t) =>
      seal.track(
        { pose: id, x: 0.7, y: 0.4 },
        t,
        twin ? { pose: id, x: 0.3, y: 0.4 } : null,
      );
    assert.equal(pose(p.release, 110), undefined);
    if (twin) {
      assert.equal(seal.track({ pose: p.bridge }, 150), undefined);
      assert.equal(seal.track({ pose: p.bridge }, 310), undefined);
      assert.equal(pose(p.bridge, 360), undefined);
      assert.equal(pose(p.bridge, 530), "linked");
    }
    assert.equal(pose(p.pose, 600), undefined);
    assert.equal(pose(p.pose, 760), "aim");
    assert.equal(seal.path, p);
    assert.equal(seal.anchor.x, twin ? 0.5 : 0.7);
    assert.equal(pose(p.pose, 810), "move");
    if (motionSign(p.release)) {
      assert.equal(seal.track({ pose: null }, 820, null, "wrong"), undefined);
      assert.equal(seal.track({ pose: null }, 890, null, p.release), "release");
    } else {
      if (twin) {
        assert.equal(
          seal.track({ pose: p.release }, 860, { pose: p.pose }),
          undefined,
        );
        assert.equal(
          seal.track({ pose: p.release }, 980, { pose: p.pose }),
          undefined,
        );
      }
      assert.equal(pose(p.release, 1010), undefined);
      assert.equal(pose(p.release, 1130), "release");
    }
  });
test("dropped tracking and low fists do not cast", () => {
  const seal = new Seal();
  seal.start("hand", 100, 0.6);
  for (const t of [200, 400])
    assert.equal(seal.track({ pose: "fist", y: 0.61 }, t), undefined);
  seal.track(null, 500);
  assert.ok(!seal.expired(800));
  assert.ok(seal.expired(1500));
  seal.start("keys", 1600);
  assert.ok(seal.expired(9000));
});

import { drawSeal, drawCharge } from "../seals.mjs";
test("all charge and flight effects draw finite geometry", () => {
  const pos = { x: 5, y: 4, z: -7 };
  for (const p of paths) {
    let n = 0;
    const put = (...args) => {
      assert.ok(args.every(Number.isFinite), p.name);
      n++;
    };
    const line = (_, ...args) => put(...args);
    for (const reduced of [true, false]) {
      drawCharge(put, line, pos, p, 0.5, 2, reduced);
      for (const u of [null, 0, 0.5, 1])
        drawSeal(put, line, pos, p, u, 2, reduced);
    }
    assert.ok(n > 0);
  }
});
