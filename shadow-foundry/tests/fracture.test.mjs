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
