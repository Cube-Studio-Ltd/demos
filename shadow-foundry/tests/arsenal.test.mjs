import { test } from "node:test";
import assert from "node:assert/strict";
import {
  spells,
  filterSpells,
  pattern,
  contains,
  enchant,
} from "../arsenal.mjs";
import { Weave, riteFor, emptyMotion } from "../weave.mjs";
import { drawWeave } from "../seals.mjs";
import { eruption } from "../spectacle.mjs";
const hand = (pose, x = 0.4) => ({ pose, x, y: 0.6, roll: 0 });
test("100 distinct recipes resolve through the gesture state machine", () => {
  assert.equal(spells.length, 100);
  for (const key of [
    (s) => s.id,
    (s) => s.name,
    (s) => s.element.pose + " " + s.form.gesture,
  ])
    assert.equal(new Set(spells.map(key)).size, 100);
  for (const s of spells) {
    const w = new Weave();
    w.track(hand("horns"), null, 0);
    assert.equal(w.track(hand("horns"), null, 380), "element");
    w.track(hand(s.element.pose), null, 440);
    assert.equal(w.track(hand(s.element.pose), null, 630), "start");
    const pose = s.f === 8 ? "fist" : "palm",
      twin = s.f >= 8 ? hand(pose, 0.8) : null;
    if (twin) assert.equal(w.track(hand(pose), twin, 890), "move");
    assert.equal(
      w.track(hand(pose), twin, 1050, twin ? null : s.form.gesture),
      "cast",
    );
    assert.equal(w.path, riteFor(s.id));
  }
  assert.equal(filterSpells("nova", 0)[0].name, "Supernova");
  assert.equal(filterSpells("", 6).length, 10);
});
test("every spell produces finite charge, launch, and impact geometry", () => {
  const body = { x: 0, y: 0, z: 0 },
    p = { x: 12, y: 1, z: 20 },
    m = emptyMotion();
  for (const s of spells) {
    const zones = pattern(s, body, p, 20);
    assert.ok(contains(zones, p));
    assert.ok(!contains(zones, { x: 120, z: 220 }));
    let n = 0;
    const put = (...args) => {
      assert.ok(args.every(Number.isFinite), s.name);
      n++;
    };
    const line = (_, ...args) => put(...args);
    for (const flight of [null, 0.6]) {
      n = 0;
      drawWeave(put, line, body, p, s, m, 0.4, false, flight);
      assert.ok(n > 10);
    }
    n = 0;
    eruption(
      put,
      line,
      { ...p, age: 0.3, life: 1.7, r: 20, col: s.color, zones, spell: s },
      0.8,
      false,
    );
    assert.ok(n > 50);
  }
});
test("Tide repels, Void pulls, Frost freezes and Volt chains outside the zone", () => {
  const unit = { x: 4, z: 0, hp: 20 },
    next = { x: 12, z: 0, hp: 20 },
    run = { units: [unit, next], time: 4 },
    p = { x: 0, z: 0 };
  const use = (i) => enchant(spells[i], run, p, [unit], () => {});
  use(30);
  assert.equal(unit.x, 16);
  use(80);
  assert.ok(unit.x < 4);
  use(10);
  assert.equal(unit.iceUntil, 6.6);
  use(20);
  assert.equal(next.hp, 12);
});

import { meadowId, Meadow } from "../meadow.mjs";
test("guest accepts every grass, tree and building slot in Meadow", () => {
  const city = new Meadow();
  for (let a = -4; a <= 4; a++)
    for (let b = -4; b <= 4; b++) {
      city
        .tile(a, b)
        .objects.forEach((o, i) => assert.deepEqual(meadowId(o.id), [a, b, i]));
    }
  assert.equal(meadowId("0,0,21"), null);
  assert.equal(meadowId("0,0,-1"), null);
});
