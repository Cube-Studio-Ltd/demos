import { coreHeight } from "./fracture.mjs";
export const reactions = {
  "Eclipse Orrery": { name: "Event Horizon", color: 0xb695ff, last: 3 },
  "Choir Gate": { name: "Thunder Choir", color: 0x77ebff, last: 9 },
  "Crown of Embers": { name: "Cinder Rain", color: 0xff9351, last: 3 },
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function reactionPlan(core, city, hit) {
  const buildings = (r) =>
    city.targets(core.x, core.z, r).filter((o) => !o.monument);
  if (core.monument === "Eclipse Orrery") {
    const nearby = buildings(62),
      pull = nearby.filter((o) => distance(o, core) <= 36);
    return [
      { delay: 0, objects: [], preview: pull },
      { delay: 0.82, objects: [] },
      { delay: 1.72, objects: [core, ...pull] },
      { delay: 2.17, objects: nearby.filter((o) => !pull.includes(o)) },
    ];
  }
  if (core.monument === "Choir Gate") {
    const steps = [{ delay: 0, objects: [core] }],
      pool = buildings(225);
    let source = core;
    for (let i = 1; i <= 9; i++) {
      const score = (b) =>
        (b.x - source.x) * hit.dx +
        (b.z - source.z) * hit.dz -
        0.22 * distance(b, source);
      const candidates = pool.filter(
        (b) =>
          distance(source, b) <= 32 &&
          distance(core, b) > distance(core, source) + 2,
      );
      candidates.sort(
        (a, b) => score(b) - score(a) || a.id.localeCompare(b.id),
      );
      const next = candidates[0];
      if (!next) break;
      steps.push({ delay: 0.25 + i * 0.2, objects: [next], focus: source });
      source = next;
    }
    return steps;
  }
  const pool = buildings(80),
    landings = [];
  for (let i = 0; i < 3; i++) {
    const a = Math.atan2(hit.dz, hit.dx) + (i * Math.PI * 2) / 3;
    const target = {
      x: core.x + Math.cos(a) * (33 + i * 10),
      z: core.z + Math.sin(a) * (33 + i * 10),
    };
    const site = pool
      .filter((b) => landings.every((s) => distance(s, b) > 30))
      .sort((a, b) => distance(a, target) - distance(b, target))[0];
    if (site) landings.push(site);
  }
  return [
    { delay: 0, objects: [core], preview: landings },
    ...landings.map((b, i) => ({
      delay: 1 + i * 0.55,
      objects: pool.filter((o) => distance(o, b) <= 20),
      focus: b,
    })),
  ];
}

export function drawReaction(put, line, fx, age) {
  const { o, stage, items, focus, preview } = fx,
    y = coreHeight(o),
    tau = Math.PI * 2;
  const col = reactions[o.monument].color,
    fade = Math.max(0.01, 1 - age / 1.35);
  const ring = (x, y, z, d, c, tilt = Math.PI / 2, spin = 0) =>
    put(4, x, y, z, d, d, 2, c, 1, tilt, spin);
  if (o.monument === "Eclipse Orrery") {
    if (stage < 2) {
      const k = stage === 0 ? Math.min(1, age / 1.72) : Math.min(1, age / 0.9);
      put(
        2,
        o.x,
        y,
        o.z,
        8 + 9 * k,
        8 + 9 * k,
        8 + 9 * k,
        0x281536,
        0.3,
        0,
        age * 2,
      );
      for (let i = 0; i < 3; i++)
        ring(
          o.x,
          y,
          o.z,
          12 + (1 - k) * (28 + i * 9),
          col,
          0.45 + i * 0.72,
          age * 3 + i,
        );
    } else {
      const r = (stage === 2 ? 40 : 62) * Math.min(1, age * 2);
      ring(o.x, stage === 2 ? y : 1, o.z, 2 * r, stage === 2 ? 0xffecd0 : col);
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12;
        line(
          put,
          o.x + Math.cos(a) * r * 0.68,
          y * fade,
          o.z + Math.sin(a) * r * 0.68,
          o.x + Math.cos(a) * r,
          y * fade + 2,
          o.z + Math.sin(a) * r,
          fade * 0.85,
          col,
        );
      }
    }
  } else if (o.monument === "Choir Gate") {
    if (!stage) {
      for (let i = 0; i < 3; i++)
        ring(o.x, y + i * 4, o.z, 8 + age * 20, col, 0.4 + i * 0.55);
      return;
    }
    if (!focus) return;
    for (const b of items) {
      let x = focus.x,
        h = focus.monument ? coreHeight(focus) : focus.body,
        z = focus.z;
      for (let i = 1; i <= 8; i++) {
        const u = i / 8,
          j = Math.sin(Math.PI * u),
          X =
            focus.x + (b.x - focus.x) * u + j * Math.sin(i * 17 + age * 19) * 2,
          Z =
            focus.z + (b.z - focus.z) * u + j * Math.cos(i * 15 + age * 19) * 2,
          H =
            (focus.monument ? coreHeight(focus) : focus.body) * (1 - u) +
            b.body * u +
            j * (4 + Math.cos(i * 7) * 2);
        line(put, x, h, z, X, H, Z, fade * 0.9, col);
        line(put, x, h + 0.35, z, X, H + 0.35, Z, fade * 0.24, 0xffffff);
        x = X;
        h = H;
        z = Z;
      }
      ring(b.x, b.body, b.z, 4 + age * 9, col, 0.7);
    }
  } else if (stage === 0) {
    preview.forEach((b, i) => {
      const delay = 1 + i * 0.55;
      if (age > delay) return;
      const u = Math.min(1, age / delay);
      const position = (q) => [
        o.x + (b.x - o.x) * q,
        y * (1 - q) + b.body * q + Math.sin(q * Math.PI) * (26 + i * 4),
        o.z + (b.z - o.z) * q,
      ];
      const [x, h, z] = position(u),
        tail = position(Math.max(0, u - 0.18));
      ring(b.x, 0.5, b.z, 26 - age * 4, col);
      line(put, ...tail, x, h, z, 1.2, col);
      put(2, x, h, z, 4, 6, 4, 0xffcf69, 1, age * 4, age * 3);
    });
  } else if (focus) {
    const b = focus,
      r = 1 + Math.min(1, age * 2.8) * 20;
    ring(b.x, 0.7, b.z, 2 * r, col);
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7;
      put(
        1,
        b.x + Math.cos(a) * r * 0.55,
        fade * 8,
        b.z + Math.sin(a) * r * 0.55,
        4 * fade,
        16 * fade,
        4 * fade,
        i % 2 ? col : 0xffcf69,
        1,
      );
    }
  }
}
