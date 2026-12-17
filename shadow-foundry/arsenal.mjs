// The same recipe drives the catalogue, gesture recognizer, simulation and renderer.
export const elements = [
  [
    "Ember",
    "one",
    "☝",
    "Deals extra damage to hunters",
    0xff5327,
    0xffdc62,
    87,
  ],
  [
    "Frost",
    "two",
    "Ⅱ",
    "Freezes hunters for 2.6 seconds",
    0x58d6ff,
    0xe8ffff,
    329,
  ],
  [
    "Volt",
    "three",
    "Ⅲ",
    "Arcs to another nearby target",
    0xa78cff,
    0xffffa0,
    246,
  ],
  ["Tide", "four", "Ⅳ", "Pushes hunters out of range", 0x219cff, 0x83ffed, 110],
  [
    "Briar",
    "love",
    "🤟",
    "Roots hunters and delays their shots",
    0x5bea75,
    0xff98c1,
    164,
  ],
  [
    "Stone",
    "pinky",
    "Pinky",
    "Cracks armor and deals extra structural damage",
    0xffb15f,
    0xffefba,
    55,
  ],
  [
    "Dawn",
    "thumb-up",
    "👍",
    "Mends the team on a hit",
    0xffda65,
    0xfffff2,
    392,
  ],
  [
    "Dusk",
    "thumb-down",
    "👎",
    "Siphons time from enemy attacks",
    0xff52ad,
    0x8534fe,
    73,
  ],
  ["Void", "shaka", "🤙", "Pulls hunters inward", 0x953fff, 0x67edff, 49],
  [
    "Aether",
    "peace",
    "✌",
    "Weaves a temporary team shield",
    0x54f6d0,
    0xffb1fa,
    294,
  ],
].map(([name, pose, icon, effect, color, accent, pitch], i) => ({
  name,
  pose,
  icon,
  effect,
  color,
  accent,
  pitch,
}));
export const forms = [
  [
    "Spire",
    "punch-up",
    "Fist ↑",
    "A tight eruption at the aim point",
    "lift",
    12,
    8,
    0.38,
  ],
  [
    "Crater",
    "punch-down",
    "Fist ↓",
    "Heavy impact in a wide circle",
    "slam",
    17,
    6,
    0.63,
  ],
  [
    "Lance",
    "punch-right",
    "Fist →",
    "Pierces from you to beyond the target",
    "beam",
    9,
    8,
    0.26,
  ],
  [
    "Cross",
    "punch-left",
    "Fist ←",
    "Cuts two crossing lanes",
    "cross",
    19,
    6,
    0.32,
  ],
  [
    "Crown",
    "swipe-up",
    "Palm ↑",
    "A central blast and six satellites",
    "reeds",
    21,
    4,
    0.5,
  ],
  [
    "Rain",
    "swipe-down",
    "Palm ↓",
    "Nine descending strikes",
    "rain",
    19,
    5,
    0.76,
  ],
  [
    "Wave",
    "swipe-right",
    "Palm →",
    "Sweeps a widening fan ahead",
    "fan",
    18,
    5,
    0.47,
  ],
  [
    "Orbit",
    "swipe-left",
    "Palm ←",
    "A rotating spiral around the target",
    "moon",
    20,
    5,
    0.58,
  ],
  [
    "Prison",
    "twin-fist",
    "Two fists",
    "Traps hunters in a ring and interrupts fire",
    "cage",
    15,
    6,
    0.52,
  ],
  [
    "Nova",
    "twin-palm",
    "Two palms",
    "Massive starburst with a long reach",
    "vortex",
    24,
    5,
    0.85,
  ],
].map(([name, gesture, label, description, shape, radius, power, flight]) => ({
  name,
  gesture,
  label,
  description,
  shape,
  radius,
  power,
  flight,
}));
const names = [
  "Fire Pillar|Caldera|Dragon Breath|Scissor Flames|Solar Crown|Cinderfall|Wildfire|Firestorm|Kiln of Kings|Supernova",
  "Ice Fang|Glacial Collapse|Polar Spear|Icebreaker|Rime Throne|Diamond Hail|Whiteout|Snow Devil|Crystal Coffin|Absolute Zero",
  "Tesla Tower|Thunderclap|Railgun|Live Wires|Plasma Halo|Thunderhead|Chain Surge|Ball Lightning|Faraday Cage|Ion Tempest",
  "Geyser|Depth Charge|Waterjet|Split Current|Foam Reef|Cloudburst|Tsunami|Maelstrom|Undertow Cell|Ocean Roar",
  "Worldroot|Seed Bomb|Thorn Spine|Bramble Slash|Rose Garden|Petal Storm|Rolling Thicket|Vine Dervish|Stranglehold|Forest Awakening",
  "Basalt Tooth|Quake Hammer|Obsidian Pike|Fault Lines|Stonehenge|Boulder Shower|Landslide|Dust Devil|Iron Keep|Continental Drift",
  "Sunbeam|Morning Bell|Daybreak|Radiant Cross|Sunflower|Golden Rain|First Light|Sundial|Sanctuary|Aurora Burst",
  "Nightspire|Blood Moon|Shadow Needle|Phantom Claws|Raven Court|Nightfall|Dread Mist|Wraith Dance|Endless Night|Crimson Eclipse",
  "Gravity Spike|Implosion|Dark Matter|Space Tear|Event Horizon|Falling Stars|Gravity Tide|Singularity|Null Zone|Big Crunch",
  "Sky Tower|Spirit Drum|Starlight Arrow|Mirror Edge|Celestial Wheel|Wish Shower|Northern Wind|Nebula Dance|Dream Palace|Cosmic Bloom",
];
export const spells = names.flatMap((row, e) =>
  row.split("|").map((name, f) => {
    const element = elements[e],
      form = forms[f];
    return {
      name,
      id: "spell-" + (e * 10 + f + 1),
      index: 5 + e * 10 + f,
      e,
      f,
      element,
      form,
      color: element.color,
      accent: element.accent,
      pitch: element.pitch * 2 ** (f / 12),
      tier: f >= 8 ? 3 : f >= 4 ? 2 : 1,
      flight: form.flight + e * 0.009,
      profile: [form.shape, form.radius, form.power],
      guide: element.effect + " · " + form.description,
    };
  }),
);
export const registry = new Map(spells.map((s) => [s.id, s]));
export const schoolOf = (pose) => elements.findIndex((e) => e.pose === pose);
export const formOf = (gesture) =>
  forms.findIndex((f) => f.gesture === gesture);
export function filterSpells(search, school = -1) {
  const q = search.trim().toLowerCase();
  return spells.filter(
    (s) =>
      (school === -1 || s.e === school) &&
      [
        s.name,
        s.element.name,
        s.form.name,
        s.form.label,
        s.guide,
        String(s.index - 4),
      ].some((text) => text.toLowerCase().includes(q)),
  );
}
// A union of overlapping circles. Damage is applied once per object, even where lanes intersect.
export function pattern(spell, origin, p, r) {
  const a = Math.atan2(p.z - origin.z, p.x - origin.x),
    d = Math.hypot(p.x - origin.x, p.z - origin.z),
    roll = p.motion?.roll || 0;
  const spots = [];
  const add = (angle, len, size) =>
    spots.push({
      x: p.x + Math.cos(angle) * len,
      z: p.z + Math.sin(angle) * len,
      r: r * size,
    });
  switch (spell.f) {
    case 0:
      add(0, 0, 0.72);
      break;
    case 1:
      add(0, 0, 1);
      break;
    case 2: {
      const count = Math.min(32, Math.ceil(d / (r * 0.65)));
      for (let i = -1; i <= count; i++) add(a, -i * r * 0.65, 0.48);
      break;
    }
    case 3:
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++)
          add(roll + (j * Math.PI) / 2, r * i * 0.36, 0.27);
      break;
    case 4:
      add(0, 0, 0.44);
      for (let i = 0; i < 6; i++) add(roll + (i * Math.PI) / 3, r * 0.83, 0.34);
      break;
    case 5:
      for (let i = 0; i < 9; i++)
        add(roll + i * 2.4, r * Math.sqrt(i / 9), 0.39);
      break;
    case 6:
      for (let i = -3; i <= 3; i++) add(a + i * 0.39, r * 0.68, 0.44);
      add(0, 0, 0.55);
      break;
    case 7:
      for (let i = 0; i < 15; i++) add(roll + i * 0.58, (r * i) / 14, 0.32);
      break;
    case 8:
      add(0, 0, 1);
      break;
    case 9:
      add(0, 0, 0.86);
      for (let i = 0; i < 8; i++) add(roll + (i * Math.PI) / 4, r, 0.42);
      break;
  }
  return spots;
}
export const contains = (zones, o, margin = 0) =>
  zones.some((q) => Math.hypot(q.x - o.x, q.z - o.z) <= q.r + margin);
export function enchant(s, run, p, targets, arc) {
  for (const u of targets) {
    const d = Math.max(0.1, Math.hypot(u.x - p.x, u.z - p.z));
    if (s.f === 8) u.shot = Math.max(u.shot, 2.4);
    switch (s.e) {
      case 0:
        u.hp -= u.boss ? 1 : 5;
        break;
      case 1:
        u.iceUntil = run.time + (u.boss ? 0.6 : 2.6);
        break;
      case 3:
      case 8: {
        const k = s.e === 8 ? -0.78 : 12 / d;
        if (!u.boss) {
          u.x += (u.x - p.x) * k;
          u.z += (u.z - p.z) * k;
        }
        break;
      }
      case 4:
        u.rootUntil = run.time + 3;
        u.shot = Math.max(u.shot, 1.9);
        break;
      case 7:
        u.shot = Math.min(6, u.shot + 3.6);
        break;
    }
  }
  if (s.e === 2 && targets.length) {
    const first = targets[0],
      next = run.units.find(
        (o) =>
          !o.guard &&
          !targets.includes(o) &&
          Math.hypot(o.x - first.x, o.z - first.z) < 42,
      );
    if (next) {
      next.hp -= 8;
      next.hitAt = run.time;
      arc(next, first);
    }
  }
  if (s.e === 6 && targets.length) run.hp = Math.min(100, run.hp + 8);
  if (s.e === 9) run.ward = Math.max(run.ward, run.time + 2.4);
}
