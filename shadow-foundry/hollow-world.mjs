export const CELL = 32;
function hash(x, z, n) {
  let h =
    Math.imul(x ^ 0x9e37, 2246822519) ^
    Math.imul(z, 3266489917) ^
    Math.imul(n + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const districts = [
  {
    name: "Vesper Ward",
    wall: 0x764650,
    roof: 0x302139,
    trim: 0xdb9c77,
    glow: 0xff9954,
  },
  {
    name: "Widowglass",
    wall: 0x57506b,
    roof: 0x26243f,
    trim: 0xaaa5c1,
    glow: 0x79f6eb,
  },
  {
    name: "Ash Choir",
    wall: 0x854656,
    roof: 0x48253d,
    trim: 0xda9b91,
    glow: 0xff66a6,
  },
  {
    name: "Moth Archive",
    wall: 0x646074,
    roof: 0x303949,
    trim: 0xcfc8a2,
    glow: 0xf9de72,
  },
];
export function district(cx, cz) {
  return districts[
    Math.floor(hash(Math.floor(cx / 4), Math.floor(cz / 4), 92) * 4)
  ];
}
export function chunk(cx, cz) {
  const objects = [],
    style = district(cx, cz);
  for (let i = 0; i < 4; i++) {
    const x = cx * CELL + (i % 2 ? 8 : -8) + (hash(cx, cz, i * 7) - 0.5) * 3,
      z = cz * CELL + (i >= 2 ? 8 : -8) + (hash(cx, cz, i * 7 + 1) - 0.5) * 3;
    const landmark = i === 1 && (cx & 7) === 6 && (cz & 7) === 4;
    const kind = landmark ? 5 : Math.floor(hash(cx, cz, i * 7 + 2) * 5);
    const w = landmark ? 20 : kind === 3 ? 4 : 5 + hash(cx, cz, i * 7 + 3) * 3,
      h = landmark
        ? 66 + hash(cx, cz, 57) * 24
        : kind === 3
          ? 5
          : kind === 4
            ? 3.8
            : 5 + hash(cx, cz, i * 7 + 4) * 12;
    const body = h + (kind === 3 ? 2 : w * 0.67);
    objects.push({
      id: cx + "," + cz + "," + i,
      x,
      z,
      w,
      d: w,
      h: body,
      body: h,
      kind,
      monument: landmark
        ? ["Eclipse Orrery", "Choir Gate", "Crown of Embers"][
            Math.floor(hash(cx, cz, 91) * 3)
          ]
        : null,
      style,
      max: landmark ? 26 : kind === 3 || kind === 4 ? 2 : 4,
    });
  }
  return { cx, cz, objects, style };
}
export function architecture(put, o, far = false, health = o.max) {
  const { x, z, w, body: h, style: s, kind } = o;
  const wall = health < o.max ? 0x503541 : s.wall;
  if (kind === 5) {
    const crown = health > o.max * 0.45 ? s.glow : 0xff694d;
    put(3, x, h * 0.12, z, w, h * 0.24, w, wall);
    for (const side of [-1, 1]) {
      put(
        1,
        x + side * w * 0.35,
        h * 0.42,
        z,
        8,
        h * 0.84,
        8,
        s.roof,
        0,
        0,
        0,
        side * 0.06,
      );
      put(0, x + side * w * 0.36, h * 0.35, z, 1, h * 0.65, 1, crown, 0.95);
    }
    if (o.monument === "Eclipse Orrery") {
      put(2, x, h * 0.74, z, 14, 17, 14, wall);
      put(4, x, h * 0.74, z, 27, 27, 9, crown, 1, 0.45, 0.75);
      put(4, x, h * 0.74, z, 31, 31, 11, s.trim, 0.95, 1.15, -0.6);
    } else if (o.monument === "Choir Gate") {
      put(4, x, h * 0.68, z, 26, 38, 12, crown, 0.95, 0, 0.25);
      for (let j = -2; j <= 2; j++)
        put(
          0,
          x + j * 3,
          h * 0.75,
          z,
          1.5,
          12 - Math.abs(j) * 3,
          1.5,
          s.trim,
          0.85,
        );
    } else {
      for (let j = 0; j < 7; j++) {
        const a = (j * Math.PI * 2) / 7;
        put(
          2,
          x + Math.cos(a) * 11,
          h * 0.79,
          z + Math.sin(a) * 11,
          4,
          15,
          4,
          crown,
          0.95,
          0,
          0,
          0.2 * Math.cos(a),
        );
      }
      put(4, x, h * 0.72, z, 25, 25, 8, s.trim, 0.95, Math.PI / 2);
    }
    put(2, x, h * 0.94, z, 4, 9, 4, crown, 1);
    return;
  }
  if (kind === 3) {
    put(3, x, 1, z, w, 2, w, s.wall);
    put(2, x, 4, z, w * 0.75, 6, w * 0.75, s.glow, 0.9, 0, 0.35);
    if (!far) put(4, x, 4, z, w * 1.4, w * 1.4, w, s.trim, 0.4, 1.08, 0.2);
    return;
  }
  put(0, x, h * 0.5, z, w, h, w, wall);
  put(0, x, h, z, w * 1.12, 0.5, w * 1.12, s.trim);
  if (kind === 4) {
    put(2, x, h + 1.3, z, w * 0.7, 3, w * 0.7, s.glow, 0.6);
    return;
  }
  put(
    1,
    x,
    h + w * 0.35,
    z,
    w * 1.29,
    w * 0.8,
    w * 1.29,
    s.roof,
    0,
    0,
    Math.PI / 4,
  );
  if (far) return;
  put(0, x, 0.55, z, w * 1.14, 1.1, w * 1.14, 0x44313e);
  for (const side of [-1, 1]) {
    put(0, x + side * w * 0.48, h * 0.5, z, w * 0.12, h, w * 1.035, s.trim);
    for (const a of [-0.23, 0.23]) {
      put(
        0,
        x + a * w,
        h * 0.61,
        z + side * w * 0.506,
        w * 0.15,
        h * 0.3,
        0.1,
        s.glow,
        0.82,
      );
      put(
        0,
        x + a * w,
        h * 0.61,
        z + side * w * 0.524,
        w * 0.025,
        h * 0.3,
        0.1,
        s.roof,
      );
    }
    put(
      0,
      x + side * w * 0.52,
      h * 0.56,
      z,
      0.1,
      h * 0.27,
      w * 0.22,
      s.glow,
      0.8,
    );
  }
  if (kind === 0 || kind === 2) {
    put(0, x, h + w * 0.83, z, 0.2, 2, 0.2, s.trim);
    put(2, x, h + w * 0.94, z, 0.7, 1.3, 0.7, s.glow, 1);
  }
  if (kind === 1) {
    for (const side of [-1, 1]) {
      put(
        3,
        x + side * w * 0.52,
        h * 0.55,
        z + w * 0.47,
        1.35,
        h * 1.12,
        1.35,
        s.wall,
      );
      put(1, x + side * w * 0.52, h * 1.18, z + w * 0.47, 1.9, 2, 1.9, s.roof);
    }
  }
}
export class City {
  constructor() {
    this.cache = new Map();
    this.damage = new Map();
    this.near = [];
    this.tiles = [];
    this.cx = NaN;
    this.cz = NaN;
  }
  tile(x, z) {
    const key = x + "," + z;
    if (!this.cache.has(key)) this.cache.set(key, chunk(x, z));
    return this.cache.get(key);
  }
  around(x, z) {
    const cx = Math.floor((x + CELL / 2) / CELL),
      cz = Math.floor((z + CELL / 2) / CELL);
    if (cx === this.cx && cz === this.cz) return;
    this.cx = cx;
    this.cz = cz;
    this.tiles = [];
    this.near = [];
    this.beacons = [];
    // Keep only skyline silhouettes outside the detailed streets.
    this.skyline = [];
    for (let a = cx - 14; a <= cx + 14; a++) {
      for (let b = cz - 14; b <= cz + 14; b++) {
        if (Math.max(Math.abs(cx - a), Math.abs(cz - b)) <= 5) continue;
        const o = chunk(a, b).objects[Math.floor(hash(a, b, 66) * 4)];
        if (!o.monument) this.skyline.push(o);
      }
    }
    for (let a = cx - 16; a <= cx + 16; a++)
      if ((a & 7) === 6) {
        for (let b = cz - 16; b <= cz + 16; b++)
          if ((b & 7) === 4) {
            this.beacons.push(chunk(a, b).objects[1]);
          }
      }
    for (let a = -5; a <= 5; a++)
      for (let b = -5; b <= 5; b++) {
        const tile = this.tile(cx + a, cz + b);
        const far = Math.max(Math.abs(a), Math.abs(b)) > 2;
        this.tiles.push({ tile, far });
        if (!far) this.near.push(...tile.objects);
      }
    for (const [key, tile] of this.cache)
      if (Math.max(Math.abs(tile.cx - cx), Math.abs(tile.cz - cz)) > 7)
        this.cache.delete(key);
  }
  targets(x, z, r) {
    const out = [];
    for (
      let a = Math.floor((x - r + 16) / CELL);
      a <= Math.floor((x + r + 16) / CELL);
      a++
    )
      for (
        let b = Math.floor((z - r + 16) / CELL);
        b <= Math.floor((z + r + 16) / CELL);
        b++
      )
        for (const o of (this.cache.get(a + "," + b) ?? chunk(a, b)).objects)
          if (this.hp(o) > 0 && Math.hypot(o.x - x, o.z - z) <= r) out.push(o);
    return out.sort(
      (a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z),
    );
  }
  hp(o) {
    return this.damage.get(o.id) ?? o.max;
  }
  draw(put, cutaway, lift) {
    put(0, this.cx * CELL, -1.6, this.cz * CELL, 1250, 2, 1250, 0x493445);
    for (const o of this.skyline) {
      if (this.hp(o) > 0)
        put(0, o.x, o.body * 0.5, o.z, o.w, o.body, o.w, o.style.wall);
    }
    for (const o of this.beacons) {
      const [a, b] = o.id.split(",").map(Number);
      if (
        Math.max(Math.abs(a - this.cx), Math.abs(b - this.cz)) > 5 &&
        this.hp(o) > 0
      )
        architecture(put, o, true, this.hp(o));
    }
    for (const { tile, far } of this.tiles) {
      const x = tile.cx * CELL,
        z = tile.cz * CELL;
      put(0, x, -0.42, z, CELL, 0.8, CELL, 0x493445);
      if (!far) {
        put(0, x, 0.015, z, 2.4, 0.05, CELL, 0x6a4953);
        put(0, x, 0.025, z, CELL, 0.05, 2.4, 0x76535a);
        put(0, x + 0.92, 0.09, z, 0.075, 0.06, CELL, 0xb28976);
        put(0, x, 0.09, z - 0.92, CELL, 0.06, 0.075, 0xb28976);
      }
      for (const o of tile.objects) {
        const hp = this.hp(o);
        if (hp > 0) {
          if (lift?.(o, put)) continue;
          if (!far && cutaway?.(o))
            put(0, o.x, 0.35, o.z, o.w, 0.7, o.d, o.style.wall);
          else architecture(put, o, far, hp);
        } else if (!far) {
          put(0, o.x, 0.38, o.z, o.w, 0.76, o.w, 0x372a3b);
          for (let i = 0; i < 3; i++)
            put(
              2,
              o.x + Math.cos(i * 2) * 2,
              0.65,
              o.z + Math.sin(i * 2) * 2,
              2.4,
              1.8,
              2.3,
              o.style.wall,
              0,
              0.2,
              i,
            );
        }
      }
    }
  }
}
