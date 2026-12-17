// The host owns the encounter. Both pilots can redirect attacks aimed at either one.
export const mutations = {
  storm: ["Chain lightning", "Thrown objects arc to a second hunter."],
  gravity: ["Gravity well", "Impacts drag nearby hunters into a wider blast."],
  blood: ["Blood pact", "Crush a hunter, missile or roof to restore 9 HP."],
  mirror: ["Afterimage", "A second projectile echoes every throw."],
  frost: ["Cold snap", "Catching a missile freezes all hunters for 3 seconds."],
  fury: ["Overload", "Fast throws deal double damage."],
};
export const chapters = [
  "First contact",
  "Hunting party",
  "Crossfire",
  "The Bell Keeper",
];
export function fresh() {
  return {
    wave: 0,
    phase: "fight",
    time: 0,
    clock: 0,
    hp: 100,
    kills: 0,
    catches: 0,
    throws: 0,
    combo: 0,
    best: 0,
    last: -10,
    units: [],
    bolts: [],
    strikes: [],
    dangerAt: 2,
    hands: {},
    builds: { host: [], guest: [] },
    offers: {},
    next: 0,
    spawn: 0,
    serial: 0,
    freeze: 0,
    ward: 0,
  };
}
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const scoreOf = (s, ruins) =>
  s.kills * 120 +
  s.catches * 70 +
  ruins * 5 +
  s.best * 40 +
  (s.phase === "won" || s.phase === "free" ? 1000 : 0);
export function choose(s, who, key, duo) {
  if (s.phase !== "pick" || !s.offers[who]?.includes(key)) return;
  s.builds[who].push(key);
  delete s.offers[who];
  if (duo && Object.keys(s.offers).length) return;
  s.wave++;
  s.clock = 0;
  s.next = 0;
  s.spawn = 0;
  s.hp = Math.min(100, s.hp + 15);
  s.phase = "fight";
}
function intermission(s, duo) {
  s.bolts = [];
  s.strikes = [];
  s.dangerAt = 1.6;
  s.hands = {};
  if (s.wave === 3) {
    s.phase = "won";
    return;
  }
  s.phase = "pick";
  for (const who of duo ? ["host", "guest"] : ["host"]) {
    const pool = Object.keys(mutations).filter(
      (k) => !s.builds[who].includes(k),
    );
    s.offers[who] = [];
    while (s.offers[who].length < 3)
      s.offers[who].push(
        pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
      );
  }
}
export function resolveKills(s, fx) {
  for (const u of s.units)
    if (u.hp <= 0) {
      s.kills++;
      s.combo = s.time - s.last < 3 ? s.combo + 1 : 1;
      s.last = s.time;
      s.best = Math.max(s.best, s.combo);
      fx("kill", u, u.boss ? 24 : 8);
    }
  s.units = s.units.filter((u) => u.hp > 0);
}
export function impact(s, who, p, power, world, r = 10) {
  const traits = s.builds[who],
    pull = traits.includes("gravity");
  if (pull) r *= 1.55;
  const nearby = s.units.slice().sort((a, b) => dist(a, p) - dist(b, p));
  for (const u of nearby) {
    const d = dist(p, u);
    if (u.boss && u.guard && p.kind !== "missile") continue;
    if (d < r + u.size) {
      if (u.guard) {
        u.guard = false;
        world.fx("block", u, 5);
      }
      u.hp -= power;
    }
    if (pull && d < r * 1.9) {
      u.x += (p.x - u.x) * 0.65;
      u.z += (p.z - u.z) * 0.65;
    }
  }
  if (traits.includes("storm")) {
    const chain =
      nearby.find(
        (u) =>
          !(u.boss && u.guard) && u.hp > 0 && dist(u, p) > r && dist(u, p) < 55,
      ) ||
      nearby.find((u) => !(u.boss && u.guard) && u.hp > 0 && dist(u, p) < 55);
    if (chain) {
      chain.hp -= Math.ceil(power * 0.75);
      world.fx("arc", chain, 4, p);
    }
  }
  world.breakAt(p, r, power);
  world.fx(pull ? "gravity" : "blast", p, r);
  resolveKills(s, world.fx);
}
export function manipulate(s, who, action, aim, origin, world, speed = 0) {
  if (
    !["fight", "free"].includes(s.phase) ||
    !aim ||
    ![aim.x, aim.y, aim.z].every(Number.isFinite) ||
    dist(aim, origin) > 100 ||
    Math.abs(aim.y) > 155
  )
    return;
  const hand = s.hands[who],
    traits = s.builds[who];
  if (action === "grab" && !hand) {
    const missile = s.bolts
      .filter((b) => !b.owner && (dist(b, aim) < 10 || dist(b, origin) < 15))
      .sort((a, b) => dist(a, origin) - dist(b, origin))[0];
    const victim = s.units.find(
      (u) => !u.boss && !u.guard && dist(u, aim) < 5 && dist(u, origin) < 52,
    );
    let source;
    if (missile) {
      s.bolts.splice(s.bolts.indexOf(missile), 1);
      source = { ...missile, kind: "missile" };
      s.catches++;
      if (traits.includes("frost")) s.freeze = s.time + 3;
    } else if (victim) {
      s.units.splice(s.units.indexOf(victim), 1);
      source = { ...victim, kind: "hunter" };
    } else source = world.lift(aim, origin);
    if (!source) return;
    s.hands[who] = source;
    world.fx("grab", source, 3);
    return;
  }
  if (!hand) return;
  if (action === "move") {
    hand.to = aim;
    return;
  }
  if (!["throw", "crush"].includes(action)) return;
  delete s.hands[who];
  if (hand.kind === "hunter" && action === "crush") {
    hand.hp = 0;
    s.units.push(hand);
  }
  const damage =
    hand.kind === "missile" ? 23 : hand.kind === "hunter" ? 15 : 10;
  if (action === "crush") {
    if (traits.includes("blood") && hand.kind !== "stone")
      s.hp = Math.min(100, s.hp + 9);
    impact(s, who, hand, damage, world, 14);
    return;
  }
  s.throws++;
  const boost = Math.max(0, Math.min(1, Number.isFinite(speed) ? speed : 0));
  const power = Math.round(
    damage * (boost > 0.55 && traits.includes("fury") ? 2 : 1 + boost * 0.45),
  );
  for (let i = 0; i < (traits.includes("mirror") ? 2 : 1); i++) {
    s.bolts.push({
      owner: who,
      x: hand.x + i * 2,
      y: hand.y,
      z: hand.z,
      from: { x: hand.x + i * 2, y: hand.y, z: hand.z },
      to: aim,
      duration: Math.min(0.8, 0.18 + dist(hand, aim) / (72 + boost * 85)),
      age: -i * 0.16,
      echo: i > 0,
      power,
      kind: hand.kind,
    });
  }
  world.fx("throw", hand, 3);
}
export function step(s, dt, pilots, world) {
  if (!["fight", "free"].includes(s.phase)) return;
  s.time += dt;
  s.clock += dt;
  const duo = !!pilots.guest;
  for (const [who, h] of Object.entries(s.hands)) {
    const p = pilots[who],
      to = h.to || p,
      dx = to.x - p.x,
      dz = to.z - p.z,
      scale = Math.min(1, 10 / Math.max(1, Math.hypot(dx, dz))),
      k = 1 - Math.exp(-dt * 12);
    h.x += (p.x + dx * scale - h.x) * k;
    h.z += (p.z + dz * scale - h.z) * k;
    h.y += (p.y + 6 + Math.min(7, Math.max(0, to.y - p.y) * 0.4) - h.y) * k;
  }
  const total = [3, 5, 7, 1][s.wave] + (duo && s.wave !== 3 ? 2 : 0);
  if (s.phase === "fight" && s.next < total && s.clock >= s.spawn) {
    const n = s.next++,
      boss = s.wave === 3,
      who = duo && n % 2 ? "guest" : "host",
      p = pilots[who];
    const a =
      (p.yaw || 0) +
      (n === 0 ? 0 : (n % 2 ? 1 : -1) * (0.42 + Math.random() * 0.93));
    const r = boss ? 31 : 20 + Math.random() * 9,
      heavy = s.wave > 0 && n % 3 === 1;
    const hp = boss ? (duo ? 210 : 130) : heavy ? 22 : 8 + s.wave * 2;
    s.units.push({
      id: ++s.serial,
      who,
      x: p.x - Math.sin(a) * r,
      z: p.z - Math.cos(a) * r,
      y: p.y + (boss ? 13 : 8),
      hp,
      max: hp,
      boss,
      heavy,
      guard: heavy || boss,
      size: boss ? 6 : heavy ? 3 : 2,
      shot: n === 0 ? 2.8 : 1.6 + Math.random() * 2,
    });
    s.spawn = s.clock + (s.wave === 0 ? 3.5 : 1.9 - s.wave * 0.32);
  }
  for (const u of s.units) {
    if (u.boss && !u.second && u.hp <= u.max * 0.5) {
      u.second = true;
      u.guard = true;
      u.shot = 0.45;
      world.fx("renew", u, 8);
    }
    if (s.freeze > s.time) continue;
    const p = pilots[u.who],
      d = dist(u, p) || 0.1,
      dx = (p.x - u.x) / d,
      dz = (p.z - u.z) / d;
    const closing = Math.min(55, Math.max(-5, (d - (u.boss ? 24 : 15)) * 0.8)),
      orbit = Math.sin(s.time * 0.85 + u.id) * 3;
    u.x += (dx * closing + dz * orbit) * dt;
    u.z += (dz * closing - dx * orbit) * dt;
    u.y +=
      (p.y + (u.boss ? 12 : 7) + Math.sin(s.time * 2 + u.id) * 1.5 - u.y) *
      dt *
      3;
    u.shot -= dt;
    if (u.shot <= 0) {
      const enraged = u.boss && u.hp < u.max * 0.5;

      u.shot = u.boss ? (enraged ? 1.4 : 2.3) : u.heavy ? 3.2 : 4.7;
      for (const target of u.boss && duo ? ["host", "guest"] : [u.who]) {
        s.bolts.push({
          x: u.x,
          y: u.y,
          z: u.z,
          target,
          age: 0,
          power: u.boss ? 16 : u.heavy ? 13 : 8,
        });
      }
      world.fx("launch", u, 3);
    }
  }
  // A bell marks the ground. Its blast also hurts hunters caught in the column.
  if (s.wave > 0 && s.clock >= s.dangerAt && s.units.length) {
    s.dangerAt = s.clock + (s.wave === 3 ? 3.3 : 5.8);
    const mark = duo && Math.floor(s.clock / 4) % 2 ? "guest" : "host",
      p = pilots[mark];
    const danger = {
      x: p.x,
      y: p.y + 1,
      z: p.z,
      age: 0,
      r: s.wave === 3 ? 12 : 9,
    };
    s.strikes.push(danger);
    world.fx("warning", danger, danger.r);
  }
  s.strikes = s.strikes.filter((mark) => {
    mark.age += dt;
    if (mark.age < 1.55) return true;
    world.fx("bell", mark, mark.r);
    world.breakAt(mark, mark.r, 5);
    for (const p of Object.values(pilots)) {
      if (!p || dist(p, mark) > mark.r || s.ward > s.time) continue;
      s.hp = Math.max(0, s.hp - 17);
      world.fx("hurt", p, 4);
    }
    for (const u of s.units)
      if (dist(mark, u) <= mark.r && !(u.boss && u.guard)) {
        u.hp -= 25;
        u.guard = false;
      }
    resolveKills(s, world.fx);
    return false;
  });
  s.bolts = s.bolts.filter((b) => {
    if (!b.owner && s.freeze > s.time) return true;
    b.age += dt;
    if (b.owner) {
      const q = Math.min(1, Math.max(0, b.age / b.duration));
      for (const axis of ["x", "y", "z"])
        b[axis] = b.from[axis] + (b.to[axis] - b.from[axis]) * q;
      b.y += Math.sin(q * Math.PI) * 4;
      if (q < 1) return true;
      if (b.kind === "hunter" && b.age - dt < b.duration && !b.echo) {
        s.units.push({ x: b.x, y: b.y, z: b.z, hp: 0 });
      }
      impact(s, b.owner, b, b.power, world);
      return false;
    }
    const p = pilots[b.target],
      d = Math.hypot(p.x - b.x, p.y + 2 - b.y, p.z - b.z) || 0.01;
    const travel = dt * (9 + s.wave * 2);
    if (d < travel + 1.5 || b.age > 6) {
      if (d < travel + 1.5 && s.ward <= s.time) {
        s.hp = Math.max(0, s.hp - b.power);
        world.fx("hurt", b, 5);
      } else world.fx("block", b, 4);
      return false;
    }
    b.x += ((p.x - b.x) * travel) / d;
    b.y += ((p.y + 2 - b.y) * travel) / d;
    b.z += ((p.z - b.z) * travel) / d;
    return true;
  });
  if (s.hp <= 0) s.phase = "lost";
  else if (
    s.phase === "fight" &&
    s.next === total &&
    !s.units.length &&
    !Object.values(s.hands).some((h) => h.kind === "hunter") &&
    !s.bolts.some((b) => b.owner)
  )
    intermission(s, duo);
}
