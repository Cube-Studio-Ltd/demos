import assert from "node:assert/strict";
import { test } from "node:test";
import { fresh, choose, manipulate, step } from "../uprising.mjs";
const world = {
  fx() {},
  breakAt() {},
  lift: () => ({ kind: "stone", x: 0, y: 1, z: 0 }),
};
const p = { x: 0, y: 0, z: 0 },
  aim = { x: 0, y: 7, z: -18 };
function advance(s, seconds, duo = false) {
  for (let i = 0; i < seconds * 50; i++)
    step(s, 0.02, { host: p, guest: duo ? p : null }, world);
}
test("a seized hunter must land before the wave ends", () => {
  const s = fresh();
  advance(s, 0.1);
  s.next = 3;
  manipulate(s, "host", "grab", s.units[0], p, world);
  advance(s, 1);
  assert.equal(s.phase, "fight");
  manipulate(s, "host", "throw", aim, p, world);
  advance(s, 0.1);
  assert.equal(s.kills, 0);
  advance(s, 1);
  assert.equal(s.phase, "pick");
  assert.equal(s.kills, 1);
});
test("a teammate can catch a missile, freeze time, and break armor with the return", () => {
  const s = fresh();
  advance(s, 0.1, true);
  s.units[0].guard = true;
  s.builds.guest = ["frost", "mirror"];
  s.bolts.push({ x: 2, y: 3, z: 0, target: "host", power: 10, age: 0 });
  manipulate(s, "guest", "grab", p, p, world);
  assert.equal(s.catches, 1);
  assert.ok(s.freeze > s.time);
  manipulate(s, "guest", "throw", { ...s.units[0] }, p, world, 1);
  assert.equal(s.bolts.length, 2);
  advance(s, 1, true);
  assert.equal(s.kills, 1);
  assert.equal(s.hp, 100);
});
test("co-op waits for both distinct decisions and ignores duplicate picks", () => {
  const s = fresh();
  s.next = 5;
  advance(s, 0.1, true);
  const id = s.offers.host[0];
  choose(s, "host", id, true);
  choose(s, "host", id, true);
  assert.equal(s.phase, "pick");
  assert.deepEqual(s.builds.host, [id]);
  choose(s, "guest", s.offers.guest[0], true);
  assert.equal(s.phase, "fight");
  assert.equal(s.wave, 1);
});
test("the boss can be beaten by catching and returning its own shots", () => {
  const s = fresh();
  s.wave = 3;
  for (let i = 0; i < 5000 && s.phase === "fight"; i++) {
    advance(s, 0.02);
    const b = s.bolts.find((b) => !b.owner);
    if (!b) continue;
    manipulate(s, "host", "grab", b, p, world);
    manipulate(s, "host", "throw", { ...s.units[0] }, p, world, 1);
  }
  assert.equal(s.phase, "won");
  assert.ok(s.catches >= 3);
});
test("an idle pilot loses, then a fresh run starts clean", () => {
  const s = fresh();
  advance(s, 90);
  assert.equal(s.phase, "lost");
  assert.equal(fresh().hp, 100);
  assert.equal(fresh().phase, "fight");
});

test("escaping a marked column lets the blast hit hunters instead", () => {
  const s = fresh();
  s.wave = 2;
  s.strikes = [{ x: 0, y: 1, z: 0, age: 1.54, r: 9 }];
  s.units = [{ hp: 12, x: 1, z: 0, y: 8, who: "host", shot: 4, id: 1 }];
  step(s, 0.02, { host: { x: 30, y: 0, z: 0 } }, world);
  assert.equal(s.kills, 1);
  assert.equal(s.hp, 100);
  assert.equal(s.strikes.length, 0);
});

test("the Bell Keeper deflects stones until a returned missile opens the seal", () => {
  const s = fresh();
  s.wave = 3;
  advance(s, 0.1);
  const boss = s.units[0];
  s.builds.host = ["storm", "gravity"];
  manipulate(s, "host", "grab", aim, p, world);
  manipulate(s, "host", "throw", { ...boss }, p, world);
  advance(s, 1);
  assert.equal(boss.hp, boss.max);
  assert.ok(boss.guard);
  s.bolts.push({ x: 2, y: 3, z: 0, target: "host", power: 10, age: 0 });
  manipulate(s, "host", "grab", p, p, world);
  manipulate(s, "host", "throw", { ...boss }, p, world);
  advance(s, 1);
  assert.ok(boss.hp < boss.max);
  assert.equal(boss.guard, false);
  boss.hp = boss.max * 0.45;
  advance(s, 0.1);
  assert.equal(boss.guard, true);
});
