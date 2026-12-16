import test from "node:test";
import assert from "node:assert/strict";
import { arts, recipes, followUp } from "../arts.mjs";
import { HandCombat } from "../combat.mjs";
import { book } from "../signs.mjs";
function arena() {
  const engine = new HandCombat(),
    vfx = [],
    hits = [];
  const g = {
    nodes: [0.45, 0.58, 0.82].map((x, i) => ({
      id: i,
      x,
      bx: x,
      y: 0.5,
      by: 0.5,
      age: 2,
    })),
    elapsed: 0,
    hp: 2,
    cycle: 2,
    energy: 1,
    limit: 20,
    exposed: 0,
  };
  const act = (id, x = 0.45, y = 0.5, mode = "ninja") =>
    engine.cast(
      id,
      g,
      mode,
      { x, y },
      1,
      (n, power) => hits.push([n.id, power]),
      (...args) => vfx.push(args),
    );
  const step = (n) => {
    g.elapsed += n;
    engine.tick(g);
  };
  return { g, engine, vfx, hits, act, step };
}
test("all recognized signs have distinct techniques and vector silhouettes", () => {
  assert.deepEqual([...arts.keys()].sort(), book.map((s) => s.id).sort());
  assert.equal(new Set([...arts.values()].map((a) => a.path)).size, 26);
  assert.equal(new Set([...arts.values()].map((a) => a.name)).size, 26);
  for (const id of arts.keys()) {
    const a = arena();
    a.act(id);
    a.step(0.8);
    a.step(1);
    assert.ok(
      a.vfx.some((e) => e[0] === id),
      id,
    );
  }
});
test("Skybreaker lifts, Meteor Heel drops, then the ground impact hits nearby spirits", () => {
  const a = arena(),
    n = a.g.nodes[0];
  a.act("punch-up");
  a.step(0.4);
  assert.ok(n.y < 0.38);
  assert.equal(a.hits.length, 0);
  assert.equal(a.act("punch-down", 0.9, 0.75).combo.name, "Skyfall");
  a.step(0.12);
  assert.ok(n.y > 0.33 && n.y < 0.5);
  assert.equal(a.hits.length, 0);
  a.step(0.13);
  assert.equal(n.y, 0.5);
  assert.ok(a.hits.some(([id, p]) => id === 1 && p === 3));
});
test("expired, interrupted, empty or defeated launches do not combo", () => {
  for (const kind of ["expired", "interrupted", "empty", "removed"]) {
    const a = arena();
    if (kind === "empty") a.g.nodes = [];
    a.act("punch-up");
    a.step(kind === "expired" ? 3.1 : 0.3);
    if (kind === "interrupted") a.act("four");
    if (kind === "removed") a.g.nodes.shift();
    assert.ok(!a.act("punch-down").combo, kind);
  }
});
test("recipe order, cooldown and payoff", () => {
  for (const r of recipes) {
    const a = arena();
    a.act(r.first);
    a.step(0.4);
    assert.equal(a.act(r.last).combo.name, r.name);
    a.step(0.9);
    assert.ok(a.hits.length, r.name);
    assert.ok(!followUp({ id: r.last, at: 0 }, r.first, 0.4));
  }
  const a = arena();
  a.act("thumb-up");
  assert.equal(a.g.hp, 3);
  assert.ok(a.act("thumb-up").blocked);
  assert.equal(a.g.hp, 3);
});
test("mine delay, protection, focus, horizontal knockback, slow field", () => {
  const a = arena();
  a.act("ring-pinch");
  assert.equal(a.hits.length, 0);
  a.step(0.8);
  assert.ok(a.hits.length);
  a.act("love");
  assert.ok(a.engine.barrier > a.g.elapsed);
  a.act("tripod");
  a.act("two", 0.45, 0.5, "mirror");
  assert.ok(a.hits.some(([i, p]) => i === 0 && p === 2));
  const x = a.g.nodes[0].x;
  a.act("punch-left");
  assert.ok(a.g.nodes[0].x < x);
  a.act("middle-pinch");
  assert.ok(a.engine.slow > a.g.elapsed);
});
