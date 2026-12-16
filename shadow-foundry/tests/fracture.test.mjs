import assert from "node:assert/strict";
import { test } from "node:test";
import { coreEntry, coreHeight, crossImpact } from "../fracture.mjs";
const core = { x: 120, z: -90, body: 80 },
  dash = { x: 95, z: -90, y: coreHeight(core), dx: 1, dz: 0 };
test("a fast air dash must enter the core volume from outside", () => {
  assert.equal(coreEntry(core, dash, 37).distance, 16);
  for (const w of [
    { ...dash, y: dash.y + 11 },
    { ...dash, z: -78 },
    { ...dash, dx: -1 },
    { ...dash, x: 120 },
  ]) {
    assert.equal(coreEntry(core, w, 37), null);
  }
  assert.equal(coreEntry(core, dash, 15), null);
});
test("only distinct pilots hitting one core from different sides in time cause rupture", () => {
  const a = { id: "a", who: "host", dx: 1, dz: 0, sideX: -1, sideZ: 0, at: 2 };
  const opposite = { ...a, who: "guest", dx: -1, sideX: 1 };
  assert.ok(crossImpact(a, opposite, 5));
  assert.ok(
    crossImpact(a, { ...opposite, dx: 0, dz: 1, sideX: 0, sideZ: -1 }, 2),
  );
  for (const change of [{ id: "b" }, { who: "host" }, { dx: 1 }, { sideX: -1 }])
    assert.equal(crossImpact(a, { ...opposite, ...change }, 3), false);
  assert.equal(crossImpact(a, opposite, 5.01), false);
});

import { City } from "../hollow-world.mjs";
import { reactionPlan } from "../reactions.mjs";
test("landmark reactions select distinct targets and preserve their group order", () => {
  const city = new City();
  city.around(0, 0);
  const plan = (name) => {
    const core = city.beacons.find((o) => o.monument === name);
    return [core, reactionPlan(core, city, { dx: 1, dz: 0 })];
  };
  const [orrery, gravity] = plan("Eclipse Orrery");
  assert.equal(gravity[0].objects.length, 0);
  assert.ok(gravity[0].preview.length > 0);
  assert.deepEqual(gravity[2].objects, [orrery, ...gravity[0].preview]);
  assert.ok(gravity[3].objects.every((b) => !gravity[2].objects.includes(b)));
  const [gate, relay] = plan("Choir Gate");
  assert.equal(relay[1].focus.id, gate.id);
  for (let i = 1; i < relay.length; i++) {
    const b = relay[i].objects[0],
      from = relay[i].focus;
    assert.equal(from.id, relay[i - 1].objects[0].id);
    assert.ok(Math.hypot(b.x - from.x, b.z - from.z) <= 32);
  }
  const last = relay.at(-1).objects[0];
  assert.ok(Math.hypot(last.x - gate.x, last.z - gate.z) > 100);
  const [, rain] = plan("Crown of Embers");
  assert.equal(rain[0].preview.length, 3);
  for (let i = 1; i <= 3; i++) {
    const site = rain[0].preview[i - 1];
    assert.equal(rain[i].focus, site);
    assert.ok(rain[i].objects.includes(site));
    assert.ok(
      rain[i].objects.every(
        (b) => Math.hypot(b.x - site.x, b.z - site.z) <= 20,
      ),
    );
  }
});
