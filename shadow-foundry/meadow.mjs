import { City, CELL } from "./hollow-world.mjs";
function seed(a, b, n) {
  let v =
    Math.imul(a + 823, 73856093) ^
    Math.imul(b + 97, 19349663) ^
    Math.imul(n + 22, 83492791);
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}
const colors = {
  house: [0xffdfad, 0xdb8267],
  mill: [0xf2dab1, 0x34758a],
  tree: [0x286749, 0xa9c448],
  hill: [0x90bf70, 0xd0db7a],
  peak: [0x839ca8, 0xfff7dd],
  grass: [0x91ba48, 0xffcd5d],
};
function plot(a, b) {
  const objects = [],
    cx = a * CELL,
    cz = b * CELL,
    random = (n) => seed(a, b, n);
  function add(kind, x, z, w, h, max) {
    const [wall, trim] = colors[kind];
    objects.push({
      kind,
      x: cx + x,
      z: cz + z,
      w,
      d: w,
      body: h,
      h,
      max,
      id: [a, b, objects.length].join(","),
      style: { wall, trim, glow: trim },
    });
  }
  // Ground patches have stable ids, even after all their blades are gone.
  for (let i = 0; i < 16; i++)
    add("grass", (i % 4) * 8 - 12, Math.floor(i / 4) * 8 - 12, 8, 0.56, 1);
  const home = a === 0 && b === 0;
  const feature =
    {
      "0,-1": "house",
      "-1,-1": "mill",
      "1,-1": "house",
      "0,-2": "hill",
      "1,-2": "peak",
      "-1,-2": "hill",
      "-2,-2": "peak",
      "0,-3": "peak",
      "1,0": "hill",
      "-1,0": "house",
    }[[a, b].join(",")] ||
    (Math.max(Math.abs(a), Math.abs(b)) < 2
      ? "field"
      : random(5) < 0.14
        ? "peak"
        : random(5) < 0.42
          ? "hill"
          : random(5) < 0.57
            ? "house"
            : random(5) < 0.605
              ? "mill"
              : "field");
  if (feature === "peak") add(feature, 0, 0, 35, 25 + random(0) * 20, 18);
  if (feature === "hill") add(feature, 0, 0, 29, 9 + random(0) * 7, 10);
  if (feature === "mill") add(feature, 6, 1, 8, 15, 12);
  if (feature === "house") {
    add(feature, -3, 2, 9, 7, 6);
    if (random(3) < 0.6 || a === 0) add(feature, 8, -7, 7, 5, 5);
  }
  if (!home && feature !== "peak") {
    for (let i = 0; i < 3; i++) {
      const side = i % 2 ? 1 : -1;
      add(
        "tree",
        side * (9 + random(i + 10) * 6),
        i === 0 ? 11 : i === 1 ? 9 : -11,
        3,
        4 + random(i + 15) * 5,
        2,
      );
    }
  }
  if (home) {
    add("tree", -13, -8, 4, 7, 2);
    add("tree", 14, -13, 4, 8, 2);
  }
  return { cx: a, cz: b, objects };
}
// 16 grass patches, up to two houses and three trees per tile.
export function meadowId(id) {
  if (
    typeof id !== "string" ||
    !/^[-]?\d+,[-]?\d+,(?:[0-9]|1[0-9]|20)$/.test(id)
  )
    return null;
  const parts = id.split(",").map(Number);
  return parts.every(Number.isSafeInteger) ? parts : null;
}
export class Meadow extends City {
  tile(a, b) {
    const key = a + "," + b;
    if (!this.cache.has(key)) this.cache.set(key, plot(a, b));
    return this.cache.get(key);
  }
  around(x, z) {
    const a = Math.floor((x + 16) / 32),
      b = Math.floor((z + 16) / 32);
    if (a === this.cx && b === this.cz) return;
    this.cx = a;
    this.cz = b;
    this.tiles = [];
    this.near = [];
    this.beacons = [];
    for (let i = -9; i <= 9; i++)
      for (let j = -9; j <= 9; j++) {
        const d = Math.max(Math.abs(i), Math.abs(j)),
          tile = this.tile(a + i, b + j);
        this.tiles.push({ tile, d });
        if (d <= 3)
          this.near.push(...tile.objects.filter((o) => o.kind !== "grass"));
      }
    for (const [key, v] of this.cache)
      if (Math.max(Math.abs(v.cx - a), Math.abs(v.cz - b)) > 11)
        this.cache.delete(key);
  }
  targets(x, z, r) {
    const hits = [];
    for (let i = Math.floor((x - r) / 32); i <= Math.ceil((x + r) / 32); i++)
      for (let j = Math.floor((z - r) / 32); j <= Math.ceil((z + r) / 32); j++)
        for (const o of this.tile(i, j).objects) {
          const d = Math.hypot(o.x - x, o.z - z);
          if (this.hp(o) && d <= r + o.w * 0.34) hits.push(o);
        }
    return hits.sort(
      (a, b) =>
        Number(a.kind === "grass") - Number(b.kind === "grass") ||
        Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z),
    );
  }
  draw(put, cutaway, lift, time = 0) {
    put(0, this.cx * 32, -1.5, this.cz * 32, 1200, 3, 1200, 0x9ac56d);
    for (const { tile, d } of this.tiles) {
      for (const o of tile.objects) {
        const { x, z, kind, w, id } = o,
          hp = this.hp(o);
        if (kind === "grass") {
          if (d > 3) continue;
          if (!hp) {
            put(3, x, 0.02, z, 12, 0.07, 12, 0x765540);
            continue;
          }
          if (d <= 1 && seed(x, z, 35) < 0.31) {
            for (let f = 0; f < 5; f++)
              put(
                2,
                x + seed(x, z, f) * 3,
                0.67,
                z + seed(z, x, f) * 3,
                0.24,
                0.24,
                0.24,
                f % 2 ? 0xffe59d : 0xfffbdf,
                0.78,
              );
          }
          if (d <= 2)
            put(
              5,
              x,
              0.01,
              z,
              8,
              0.75 + seed(tile.cx, tile.cz, Number(id.split(",")[2])) * 0.75,
              8,
              0xa5d847,
              -1,
            );
          continue;
        }
        if (d > 5 && kind !== "hill" && kind !== "peak") continue;
        if (!hp) {
          if (d < 4) put(3, x, 0.045, z, w * 1.25, 0.13, w, 0x725346);
          continue;
        }
        if (d < 3 && cutaway(o)) continue;
        if (d < 3 && lift(o, put)) continue;
        scenery(put, o, hp, time, d);
      }
    }
  }
}
export function scenery(put, o, hp, time, d) {
  const { x, z, w, kind, style } = o,
    h = o.h * (0.36 + (0.64 * hp) / o.max);
  const part = (mesh, dx, y, dz, W, H, D, col, turn = 0, tilt = 0) =>
    put(mesh, x + dx, y, z + dz, W, H, D, col, 0, 0, turn, tilt);
  if (d < 4) part(3, 1, 0.025, -0.7, w * 1.35, 0.05, w * 1.15, 0x76a759);
  if (kind === "peak" || kind === "hill") {
    if (kind === "hill") {
      part(6, 0, -0.4, 0, w, h * 2, w, style.wall, 0.3);
      part(6, -w * 0.28, -0.6, 4, w * 0.66, h * 1.28, w * 0.68, 0xa5cc76);
    } else {
      part(9, 0, h * 0.5, 0, w, h, w, style.wall, 0.4);
      part(10, 0, h * 0.5, 0, w, h, w, 0xfff7e8, 0.4);
      part(
        9,
        -w * 0.28,
        h * 0.29,
        3,
        w * 0.67,
        h * 0.58,
        w * 0.7,
        0x91aaa5,
        0.15,
      );
      part(6, 2, 0, 4, w * 1.04, h * 0.41, w * 0.94, 0x85b966);
    }
    return;
  }
  if (kind === "tree") {
    part(3, 0, h * 0.27, 0, 0.72, h * 0.55, 0.72, 0x795139);
    for (let i = 0; i < 3; i++)
      part(
        6,
        Math.sin(i * 3 + x) * w * 0.13,
        h * (0.45 + 0.16 * i),
        0,
        w * (1.4 - 0.27 * i),
        h * 0.55,
        w * (1.4 - 0.27 * i),
        [0x408467, 0x68a968, 0x99c977][i],
        i,
      );
    return;
  }
  const mill = kind === "mill",
    wall = h * 0.63;
  part(mill ? 3 : 0, 0, wall / 2, 0, w, wall, w * 0.77, style.wall);
  part(
    mill ? 7 : 8,
    0,
    wall + h * 0.18,
    0,
    w * 1.18,
    h * 0.39,
    w * 0.97,
    style.trim,
  );
  if (d > 3) return;
  part(0, 0, 1.2, w * 0.39, 1.55, 2.5, 0.24, 0x583637);
  if (mill) {
    const a = time * 0.72 + x;
    for (let i = 0; i < 4; i++) {
      const b = a + (i * Math.PI) / 2;
      part(
        0,
        Math.cos(b) * 3.4,
        wall + Math.sin(b) * 3.4,
        w * 0.55,
        6.8,
        0.48,
        0.4,
        0x754438,
        0,
        b,
      );
      part(
        0,
        Math.cos(b) * 4.4,
        wall + Math.sin(b) * 4.4,
        w * 0.55 + 0.18,
        4.7,
        1.05,
        0.19,
        0xffe7b7,
        0,
        b,
      );
    }
    part(2, 0, wall, w * 0.63, 1.6, 1.6, 1.6, 0xb45134);
  } else {
    part(0, w * 0.32, h * 0.86, -1, 1, h * 0.46, 1, 0x835246);
    for (const side of [-1, 1]) {
      part(0, side * w * 0.29, wall * 0.55, w * 0.39, 1.5, 1.6, 0.21, 0x6b4134);
      part(
        0,
        side * w * 0.29,
        wall * 0.55,
        w * 0.41,
        1.17,
        1.25,
        0.15,
        0xffb746,
      );
      part(
        0,
        side * w * 0.29,
        wall * 0.55,
        w * 0.43,
        0.11,
        1.35,
        0.1,
        0x583637,
      );
      part(0, side * w * 0.5, wall * 0.5, 0, 0.26, wall, w * 0.73, 0xb58a68);
    }
  }
}
// A clump is one instance. Bending is done per tip in the vertex shader.
export function grassMesh(T) {
  const arr = [];
  for (let j = 0; j < 200; j++) {
    const x = seed(3, 7, j) - 0.5,
      z = seed(1, 2, j) - 0.5,
      r = 0.008 + seed(7, 1, j) * 0.01;
    const h = 0.26 + seed(5, 3, j) * 0.53;
    for (let i = 0; i < 2; i++) {
      const a = i * 1.57 + j,
        dx = Math.cos(a) * r,
        dz = Math.sin(a) * r;
      arr.push(x - dx, 0, z - dz, x + 0.012, h, z + 0.005, x + dx, 0, z + dz);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(arr, 3));
  g.computeVertexNormals();
  return g;
}
