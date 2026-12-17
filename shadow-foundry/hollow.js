import {
  elements,
  spells,
  registry,
  pattern,
  contains,
  enchant,
  filterSpells,
} from "./arsenal.mjs";
import { eruption } from "./spectacle.mjs";
import { Meadow, meadowId, scenery } from "./meadow.mjs?v=bloom";
import { createCoach, comboCard } from "./coach.mjs";
import {
  Weave,
  paths,
  riteFor,
  measure,
  safeMotion,
} from "./weave.mjs?v=bloom";
import { drawWeave } from "./seals.mjs?v=bloom";
import { payload, trajectory, pilotPose } from "./motion.mjs";
import {
  fresh,
  choose,
  chapters,
  dist,
  mutations,
  manipulate,
  step,
  resolveKills,
  scoreOf,
} from "./uprising.mjs?v=bloom";
import { renderer } from "./hollow-render.js?v=bloom";
import { City, district, architecture } from "./hollow-world.mjs?v=reactions";
import { Score } from "./hollow-audio.js?v=bloom";
import {
  coreHeight,
  coreRadius,
  linkSeconds,
  coreEntry,
  crossImpact,
} from "./fracture.mjs";
import { reactions, reactionPlan, drawReaction } from "./reactions.mjs";
import { Pair } from "./link.js?v=hollow";
import { Wings, paintHands } from "./stage.js?v=ascend";
import { book, HandSigns } from "./signs.mjs?v=seals";
import { arts, followUp } from "./arts.mjs";
const $ = (s) => document.getElementById(s),
  limit = (n, a, b) => Math.max(a, Math.min(b, n)),
  tau = Math.PI * 2;
const world = $("world"),
  cityWorld = new City(),
  music = new Score(),
  wings = new Wings(),
  signs = new HandSigns();
let city = cityWorld,
  meadow = false,
  hostMeadow = false;
const aim = { u: 0.5, v: 0.52 },
  camera = { x: 0, z: 0, yaw: 0.48, zoom: 27, shake: 0 },
  player = { x: 0, y: 0, z: 0 },
  mate = { x: 0, y: 0, z: 0 };
const ceiling = 125,
  burstSpeed = 128,
  burstDuration = 0.29;
const charges = new Map(),
  lifts = new Map(),
  reacting = new Set();
let arrivals = [],
  aftershocks = [],
  fractures = [],
  airBurst = false;
let desiredHeight = 0,
  wakes = [],
  cruising = false;
let flying = false,
  dashTime = 0,
  dashReady = 0,
  dashX = 0,
  dashZ = 0,
  destination = null,
  courseDelay = 0,
  collapses = [];
function chooseCourse(next = false) {
  const living = (city.beacons || [])
    .filter((o) => city.hp(o) > 0)
    .sort((a, b) => distanceTo(a) - distanceTo(b));
  const index = living.findIndex((o) => o.id === destination?.id);
  destination =
    living[next ? (index + 1) % Math.min(living.length, 4) : 0] || null;
}
function distanceTo(o) {
  return Math.hypot(o.x - player.x, o.z - player.z);
}
function setFlight(on) {
  if (
    screen !== "play" ||
    !["fight", "free"].includes(run.phase) ||
    $("book").open ||
    on === flying ||
    dashTime > 0
  )
    return;
  flying = on;
  desiredHeight = on ? Math.max(player.y, 14) : 0;
  cruising = false;
  music.tone(on ? 180 : 540, on ? 720 : 125, 0.48, 0.24, "triangle");
  feedback(on ? "Open your palm to cruise" : "Descending");
  shards(player.x, player.y + 1, player.z, 18, 0x93ffe9, 7);
}
function dash(dx = 0, dz = -1) {
  if (
    screen !== "play" ||
    !["fight", "free"].includes(run.phase) ||
    $("book").open ||
    t < dashReady
  )
    return;
  dashReady = t + 0.72;
  airBurst = flying;
  dashTime = flying ? burstDuration : 0.24;
  const c = Math.cos(camera.yaw),
    s = Math.sin(camera.yaw);
  dashX = dx * c + dz * s;
  dashZ = dz * c - dx * s;
  if (flying) {
    const wake = {
      x: player.x,
      y: player.y + 1.8,
      z: player.z,
      dx: dashX,
      dz: dashZ,
    };
    addWake(wake, 0x76ffed);
    if (role !== "guest") queueImpact(wake, "host");
    if (role) pair.send?.({ k: "wake", ...wake });
    if (!reduced) camera.boost = 1;
    music.tone(330, 83, 0.32, 0.23, "sawtooth");
  }
  music.hiss(0.18, 0.35, 5400);
}
function queueImpact(wake, who) {
  // Use the pilot's district even when the partner is far outside our render area.
  const reach = burstSpeed * burstDuration;
  const nearby = city.targets(wake.x, wake.z, reach + coreRadius);
  for (const o of nearby) {
    if (!o.monument) continue;
    const entry = coreEntry(o, wake, reach);
    if (entry)
      arrivals.push({
        o,
        id: o.id,
        who,
        dx: wake.dx,
        dz: wake.dz,
        ...entry,
        at: t + entry.distance / burstSpeed,
      });
  }
}
function objectById(id) {
  if (typeof id !== "string" || !/^[-]?\d+,[-]?\d+,[0-3]$/.test(id))
    return null;
  const [a, b, i] = id.split(",").map(Number);
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) return null;
  return city.tile(a, b).objects[i];
}
function presentBreak(o, stage, items, who, focus = null, preview = []) {
  const hit = t,
    prime = stage === "prime",
    profile = reactions[o.monument],
    gravity = o.monument === "Eclipse Orrery";
  if (prime) charges.set(o.id, { ...who, at: hit });
  else charges.delete(o.id);
  if (gravity && stage === 0) {
    reacting.add(o.id);
    for (const b of preview) lifts.set(b.id, { core: o, at: t });
  }
  if (gravity && stage === 2) {
    reacting.delete(o.id);
    for (const [id, l] of lifts) if (l.core.id === o.id) lifts.delete(id);
  }
  if (
    distanceTo(o) > 150 &&
    (!focus || distanceTo(focus) > 130) &&
    items.every((b) => distanceTo(b) > 120)
  )
    return;
  if (prime && role) destination = o;
  music.fracture(stage, o.monument);
  heat = prime ? Math.min(1, heat + 0.3) : 1;
  const epicenter =
    focus && !prime && stage > 0 && o.monument === "Crown of Embers"
      ? focus
      : o;
  if (prime || stage === 0 || (gravity && stage === 2)) {
    shards(
      epicenter.x,
      coreHeight(o),
      epicenter.z,
      prime || (gravity && stage === 0) ? 22 : 90,
      prime ? 0x85ffee : profile.color,
      gravity && stage === 2 ? 28 : 11,
    );
    feedback(
      prime
        ? role
          ? "Core cracked · cross from another side!"
          : "Core impact"
        : stage === 0
          ? profile.name
          : "Event Horizon · release",
    );
  } else
    feedback(
      o.monument === "Choir Gate"
        ? "Thunder Choir · relay " + stage
        : o.monument === "Crown of Embers"
          ? "Cinder Rain · impact " + stage
          : stage === 1
            ? "Event Horizon · compression"
            : "Event Horizon · shockwave",
    );
  camera.shake = Math.max(
    camera.shake,
    reduced
      ? 0
      : prime
        ? 0.22
        : gravity && stage === 2
          ? 1.35
          : o.monument === "Choir Gate"
            ? 0.26
            : 0.62,
  );
  fractures.push({
    o,
    stage,
    items,
    at: hit,
    focus,
    preview,
    life:
      stage === 0
        ? gravity
          ? 1.72
          : o.monument === "Crown of Embers"
            ? 2.11
            : 1
        : 1.35,
  });
}
function destroyForReaction(core, item, stage) {
  // The orrery has already drawn these structures into its center.
  if (core.monument === "Eclipse Orrery" && stage === 2 && item.id !== core.id)
    return;
  ruin(item, false);
  if (!item.monument && distanceTo(item) < 110)
    collapses.push({ o: item, at: t });
}
function emitBreak(o, stage, objects, who = null, focus = null, preview = []) {
  const changed = [],
    items = [];
  for (const item of objects) {
    if (city.hp(item) <= 0) continue;
    const hp =
      stage === "prime"
        ? role
          ? Math.max(1, city.hp(item) - 3)
          : Math.max(0, city.hp(item) - 3)
        : 0;
    city.damage.set(item.id, hp);
    changed.push([item.id, hp]);
    items.push(item);
    if (!hp) {
      ruins++;
      destroyForReaction(o, item, stage);
    }
  }
  if (stage !== "prime") {
    for (const hunter of run.units) {
      if (
        !(hunter.boss && hunter.guard) &&
        items.some((b) => dist(b, hunter) < 19)
      )
        hunter.hp -= hunter.boss ? 38 : 30;
    }
    resolveKills(run, burstFx);
  }
  presentBreak(o, stage, items, who, focus, preview);
  if (role === "host")
    pair.send?.({
      k: "fracture",
      core: o.id,
      stage,
      changed,
      who,
      ruins,
      focus: focus?.id,
      preview: preview.map((b) => b.id),
    });
}
function tickBreaks() {
  for (const [id, c] of charges)
    if (t - c.at > linkSeconds || city.damage.get(id) === 0) charges.delete(id);
  if (role === "guest") return;
  arrivals.sort((a, b) => a.at - b.at);
  while (arrivals.length && arrivals[0].at <= t) {
    const hit = arrivals.shift(),
      o = hit.o;
    if (!city.hp(o) || reacting.has(o.id)) continue;
    if (!role || crossImpact(charges.get(o.id), hit, t)) {
      reactionPlan(o, city, hit).forEach((step, stage) => {
        if (stage === 0)
          emitBreak(o, 0, step.objects, null, step.focus, step.preview);
        else aftershocks.push({ o, ...step, stage, at: t + step.delay });
      });
    } else {
      const { id, who, dx, dz, sideX, sideZ } = hit;
      emitBreak(o, "prime", [o], { id, who, dx, dz, sideX, sideZ });
    }
  }
  aftershocks = aftershocks.filter((w) => {
    if (w.at > t) return true;
    emitBreak(w.o, w.stage, w.objects, null, w.focus);
    return false;
  });
}
function receiveBreak(m) {
  if (
    (m.stage !== "prime" &&
      (!Number.isInteger(m.stage) || m.stage < 0 || m.stage > 9)) ||
    !Array.isArray(m.changed) ||
    m.changed.length > 128
  )
    return;
  const core = objectById(m.core);
  if (!core?.monument || m.stage > reactions[core.monument].last) return;
  const objects = [];
  for (const row of m.changed) {
    if (!Array.isArray(row)) continue;
    const [id, hp] = row,
      o = objectById(id);
    if (!o || !Number.isInteger(hp) || hp < 0 || hp > o.max) continue;
    if (!hp && city.hp(o) > 0) {
      destroyForReaction(core, o, m.stage);
    }
    city.damage.set(id, hp);
    objects.push(o);
  }
  ruins = m.ruins;
  const preview = Array.isArray(m.preview)
    ? m.preview.slice(0, 64).map(objectById).filter(Boolean)
    : [];
  presentBreak(core, m.stage, objects, m.who, objectById(m.focus), preview);
}
const seal = new Weave(),
  second = new HandSigns();
let summons = [],
  quietHand = 0,
  remoteCharge = null,
  syncAt = 0,
  previewPoint = null,
  lastHint = "";
const coach = createCoach(
  $,
  seal,
  cancelSeal,
  () => avOn && !!stream?.getVideoTracks().length,
);
for (const path of paths) {
  const row = document.createElement("div");
  row.innerHTML = comboCard(path);
  $("recipes").append(row);
}
function cancelSeal() {
  if (seal.mode === "hand") quietHand = performance.now() + 450;
  if (seal.mode && role) pair.send?.({ k: "charging", id: null });
  music.silence();
  seal.reset();
  previewPoint = null;
  lastHint = "";
  $("fire").disabled = false;
  visible("seal", false);
  visible("aura", false);
  $("ritual").textContent = "Magic · N";
}
function beginSeal() {
  if (seal.mode) {
    cancelSeal();
    return;
  }
  if (run.hands[me()] || grip) {
    feedback("Release your grip first");
    return;
  }
  seal.mode = "keys";
  visible("seal", true);
  $("seal").innerHTML =
    "<strong>Choose a spell</strong> · G for gestures<div id='sealChoices'></div>";
  for (const path of paths) {
    const b = document.createElement("button");
    b.textContent = path.index + 1 + " " + path.name;
    b.onclick = () => chooseSeal(path);
    $("sealChoices").append(b);
  }
  const more = document.createElement("button");
  more.textContent = "100 spells · B";
  more.onclick = () => openBook(true);
  $("sealChoices").append(more);
  $("ritual").textContent = "Cancel · Esc";
}
function chooseSeal(path) {
  if (!path) return;
  seal.reset();
  seal.mode = "keys";
  seal.path = path;
  seal.set("keys", performance.now());
  previewPoint = null;
  activate();
}
function activate() {
  const path = seal.path;
  syncAt = -10;
  lastHint = "";
  $("ritual").textContent = "Cancel · Esc";
  $("fire").disabled = seal.mode === "hand";
  $("aura").style.setProperty(
    "--tint",
    "#" + path.color.toString(16).padStart(6, "0"),
  );
  $("aura").dataset.tier = path.tier;
  visible("seal", true);
  visible("aura", true);
  music.charge(path.tier, path.index, path.pitch);
  music.tone(138, 570, 0.21, 0.27, "triangle");
}
function point() {
  if (seal.lock) return seal.lock;
  return previewPoint || target();
}
function releaseSeal() {
  if (!seal.path || t - lastCast < 0.46) return;
  const id = seal.path.id,
    p = { ...point(), motion: { ...seal.m } };
  cancelSeal();
  fire(id, p, true);
}
function readSeal(id, slots, aspect) {
  const now = performance.now();
  if (
    screen !== "play" ||
    $("book").open ||
    !["fight", "free"].includes(run.phase) ||
    now < quietHand
  )
    return true;
  if (seal.mode === "keys") return true;
  if (grip || run.hands[me()]) return false;
  const event = seal.track(
    measure(slots[0], signs.sample?.pose, aspect),
    measure(slots[1], second.sample?.pose, aspect),
    now,
    id,
  );
  if (event === "element") {
    coach.close();
    visible("seal", true);
    $("ritual").textContent = "Cancel · Esc";
    $("seal").innerHTML =
      "<strong>Choose an element</strong><br>" +
      elements.map((e) => e.icon + " " + e.name).join(" · ");
    music.tone(183, 600, 0.35, 0.24);
    return true;
  }
  if (!event) return false;
  if (event === "cancel") {
    cancelSeal();
    return true;
  }
  if (
    event === "start" &&
    seal.phase === "channel" &&
    equipped?.e === seal.rune
  )
    seal.path = equipped;
  if (event === "start" || event === "shift") activate();
  if (event === "lock") {
    seal.lock = { ...point() };
    music.tone(820, 122, 0.21, 0.34, "triangle");
  }
  if (event === "beat") {
    music.tone(145, 43, 0.39, 0.51);
    music.hiss(0.17, 0.16, 3500);
  }
  if (event === "cast") {
    releaseSeal();
    return true;
  }
  if (seal.path && !seal.lock && event !== "wait") setAim(seal.m.u, seal.m.v);
  return true;
}
function updateWeave(now, dt) {
  if (seal.mode && (seal.expired(now) || $("book").open)) {
    cancelSeal();
    return;
  }
  if (!seal.path) return;
  const m = seal.m;
  if (seal.mode === "keys") {
    m.speed = performance.now() - lastAim < 120 ? flick : 0;
    m.u = aim.u;
    m.v = aim.v;
    m.roll = (aim.u - 0.5) * 5;
    m.power =
      seal.keyAt !== null
        ? limit(0.22 + (now - seal.keyAt) / 1050, 0, 1)
        : 0.42;
    m.span = m.power;
    m.lift = m.power;
  } else if (now - seal.last > 125) m.speed *= Math.exp(-dt * 9);
  if (!seal.lock) {
    const p = target(),
      k = 1 - Math.exp(-dt * 24);
    if (!previewPoint) previewPoint = p;
    else
      for (const a of ["x", "y", "z"])
        previewPoint[a] += (p[a] - previewPoint[a]) * k;
  }
  music.follow(m);
  if (seal.lock) {
    const screenPoint = gpu.project(seal.lock);
    if (!screenPoint.behind) setAim(screenPoint.u, screenPoint.v);
  }
  $("aura").style.opacity = reduced ? 0.32 : 0.25 + 0.64 * m.power;
  if (lastHint !== seal.hint) {
    lastHint = seal.hint;
    $("seal").innerHTML =
      "<strong>" +
      (seal.phase === "channel" ? seal.path.element.name : seal.path.name) +
      "</strong> · " +
      lastHint +
      "<div id='forceMeter'><i></i></div>";
  }
  $("forceMeter").firstChild.style.transform = "scaleX(" + m.power + ")";
  if (role && t - syncAt > 0.07) {
    syncAt = t;
    pair.send?.({ k: "charging", id: seal.path.id, p: point(), motion: m });
  }
}
$("ritual").onclick = beginSeal;
function summon(p, who) {
  const path = riteFor(p.id);
  if (!path || !validatePoint(p, who === "guest" ? mate : player)) return;
  p = { ...p, motion: safeMotion(p.motion) };
  if (!p.sealed) p.motion.lift = 0.85;
  summons.push({ p, who, path, at: t });
  if (role === "host") pair.send?.({ k: "summon", p, who });
  music.tone(
    path.id === "horns" ? 960 : 310,
    48,
    path.flight * 0.77,
    0.25,
    "triangle",
  );
  music.hiss(path.flight * 0.72, 0.17, 1800);
}
function launch(p, who) {
  if (registry.has(p.id)) p = { ...p, sealed: true };
  if (p.id === "punch-down" || (p.sealed && riteFor(p.id))) summon(p, who);
  else apply(p, who);
}
function tickSummons(dt) {
  for (let i = summons.length - 1; i >= 0; i--) {
    const { at, path, p, who } = summons[i];
    if (t - at < path.flight) {
      if (role !== "guest" && p.id === "tripod") {
        for (const u of run.units) {
          if (u.boss || u.guard || dist(u, p) > 33) continue;
          const k = 1 - Math.exp(-dt * 3.3);
          u.x += (p.x - u.x) * k;
          u.z += (p.z - u.z) * k;
        }
      }
      continue;
    }
    summons.splice(i, 1);
    if (role !== "guest") apply(p, who, true);
  }
}
function handleSign(id) {
  if (
    screen !== "play" ||
    !["fight", "free"].includes(run.phase) ||
    $("book").open
  )
    return;
  if (id === "one") {
    markSight();
    return;
  }
  if (id === "pinch") {
    handLost = 0;
    grip = "hand";
    grasp("grab");
    return;
  }
  if (
    id !== "thumb-up" &&
    id !== "thumb-down" &&
    !(flying && (id === "palm" || id.startsWith("swipe-")))
  )
    fire(id);
  if (id === "thumb-up") setFlight(true);
  if (id === "thumb-down") setFlight(false);
  const dir = {
    "swipe-up": [0, -1],
    "swipe-down": [0, 1],
    "swipe-left": [-1, 0],
    "swipe-right": [1, 0],
  }[id];
  if (dir) dash(...dir);
}
function markSight() {
  const marked = gpu.sight(
    aim.u,
    aim.v,
    city.beacons.filter((o) => city.hp(o) > 0),
  );
  if (!marked) return;
  destination = marked;
  if (role) pair.send?.({ k: "course", id: marked.id });
  feedback((role ? "Party marker · " : "Marked · ") + marked.monument);
}
function addWake(wake, col) {
  wakes.push({ ...wake, col, at: t });
  if (wakes.length > 8) wakes.shift();
}
$("dash").onclick = () => dash();
$("fly").onclick = () => setFlight(!flying);
$("course").onclick = () => {
  chooseCourse(true);
  if (role && destination) pair.send?.({ k: "course", id: destination.id });
};
$("strike").onclick = () => {
  if (destination && distanceTo(destination) <= 55 && city.hp(destination) > 0)
    fire(equipped?.id ?? ids[selected], {
      x: destination.x,
      z: destination.z,
      y: destination.body * 0.58,
    });
};
const ids = book.map((s) => s.id);
let selected = ids.indexOf("punch-down"),
  screen = "home",
  role = "",
  gpu,
  ready = false;
let t = 0,
  previous = performance.now(),
  heat = 0,
  ruins = 0,
  lastCombo = {},
  lastCast = -10,
  lastPeerCast = -10,
  lastSync = 0,
  room = "",
  pointer = null,
  mediaToken = 0,
  rec = null,
  stream = null,
  avOn = false,
  micOk = false,
  mediaMode = "off",
  restoreAt = 0;
let blasts = [],
  debris = [],
  keys = new Set(),
  lastTip = 0,
  lastHud = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const profiles = {
  one: ["beam", 12, 4],
  peace: ["halo", 13, 2],
  two: ["cross", 13, 3],
  three: ["stars", 19, 3],
  four: ["cage", 14, 2],
  palm: ["push", 15, 3],
  "thumb-up": ["well", 11, 1],
  "thumb-down": ["brand", 14, 4],
  horns: ["arc", 20, 3],
  love: ["heart", 12, 1],
  shaka: ["tide", 16, 3],
  pinky: ["thread", 18, 2],
  "l-shape": ["corner", 16, 3],
  tripod: ["prism", 14, 2],
  pinch: ["vortex", 12, 2],
  "middle-pinch": ["hour", 15, 1],
  "ring-pinch": ["mine", 16, 4],
  "pinky-pinch": ["feather", 13, 2],
  "punch-up": ["lift", 12, 3],
  "punch-down": ["slam", 16, 4],
  "punch-left": ["hook", 13, 3],
  "punch-right": ["ram", 17, 4],
  "swipe-up": ["reeds", 14, 3],
  "swipe-down": ["rain", 16, 3],
  "swipe-left": ["moon", 14, 3],
  "swipe-right": ["fan", 15, 3],
};
for (const s of spells) profiles[s.id] = s.profile;
let lastRitual = null,
  focus = 0;
function visible(id, yes) {
  $(id).hidden = !yes;
}
function feedback(text) {
  $("impact").textContent = text;
  lastTip = t + 1.15;
}
let equipped = null;
function slots(i) {
  equipped = null;
  selected = (i + ids.length) % ids.length;
  $("arts").textContent = arts.get(ids[selected]).name + " ▾";
}
slots(selected);
for (const sign of book) {
  const b = document.createElement("button");
  b.innerHTML = "<small>" + sign.name + "</small>" + arts.get(sign.id).name;
  const hint = document.createElement("span");
  hint.textContent = sign.hint;
  b.append(hint);
  b.onclick = () => {
    slots(ids.indexOf(sign.id));
    $("book").close();
  };
  $("list").append(b);
}

let browsing = spells[0];
for (const [i, school] of elements.entries())
  $("school").add(new Option(school.name, i));
function combo(s) {
  return (
    "🤘 Horns  →  " +
    s.element.icon +
    " " +
    book.find((b) => b.id === s.element.pose).name +
    "  →  " +
    s.form.label
  );
}
function previewSpell(s) {
  browsing = s;
  for (const b of $("spellGrid").children)
    b.setAttribute("aria-pressed", String(b.dataset.id === s.id));
  const sign = book.find((b) => b.id === s.element.pose);
  $("selection").innerHTML =
    '<button id="equip">Equip · Space</button><strong>' +
    s.name +
    "</strong> · " +
    s.element.name +
    " / " +
    s.form.name +
    "<div>" +
    combo(s) +
    "</div><span>Hold horns (index + pinky). " +
    sign.hint +
    " Aim, then finish with " +
    s.form.label +
    ".</span><br>" +
    s.guide;
  $("equip").onclick = () => {
    cancelSeal();
    coach.close();
    equipped = s;
    $("arts").textContent = s.name + " ▾";
    $("book").close();
    feedback(s.name + " · Hold Space");
  };
}
function catalogue() {
  const list = filterSpells($("searchSpell").value, Number($("school").value));
  $("spellGrid").replaceChildren();
  for (const s of list) {
    const b = document.createElement("button");
    b.dataset.id = s.id;
    b.style.setProperty("--ink", "#" + s.color.toString(16).padStart(6, "0"));
    b.innerHTML =
      "<small>" +
      String(s.index - 4).padStart(3, "0") +
      " · " +
      s.element.name +
      " / " +
      s.form.name +
      "</small>" +
      s.name;
    b.onclick = () => previewSpell(s);
    $("spellGrid").append(b);
  }
  if (list.length) previewSpell(list.includes(browsing) ? browsing : list[0]);
  else
    $("selection").textContent =
      "No spells found. Try another element or a shorter search.";
  $("spellGrid").scrollTop = 0;
}
function openBook(extended = false) {
  if (!$("book").open) {
    cancelSeal();
    keys.clear();
    $("book").showModal();
  }
  $("book").classList.toggle("extended", extended);
  $("catalog").hidden = !extended;
  $("essentials").hidden = extended;
  $("basicTab").setAttribute("aria-pressed", String(!extended));
  $("spellTab").setAttribute("aria-pressed", String(extended));
  if (extended) {
    catalogue();
    $("searchSpell").focus();
    $("searchSpell").select();
  }
  $("book").scrollTop = 0;
}
$("searchSpell").oninput = $("school").onchange = catalogue;
$("spellTab").onclick = $("library").onclick = () => openBook(true);
$("basicTab").onclick = $("arts").onclick = () => openBook();
$("close").onclick = () => $("book").close();
function cutaway(o) {
  if (screen !== "play") return o.body > 10 && Math.hypot(o.x, o.z) < 44;
  const dx = o.x - camera.x,
    dz = o.z - camera.z,
    s = Math.sin(camera.yaw),
    c = Math.cos(camera.yaw),
    along = dx * s + dz * c;
  return (
    along > 1 &&
    along < camera.zoom + o.w * 0.5 &&
    Math.abs(dx * c - dz * s) < o.w * 0.72 + 1 &&
    o.h > (camera.y || 0) + 2 + along * 0.4
  );
}
function target() {
  const locked = run.units
    .map((u) => ({ u, p: gpu.project(u) }))
    .filter(({ p }) => !p.behind)
    .map(({ p, u }) => ({
      u,
      d: Math.hypot(((aim.u - p.u) * innerWidth) / innerHeight, aim.v - p.v),
    }))
    .sort((a, b) => a.d - b.d)[0];
  if (
    locked &&
    locked.d < (locked.u.boss ? 0.24 : 0.13) &&
    distanceTo(locked.u) < 85
  )
    return { x: locked.u.x, y: locked.u.y, z: locked.u.z };
  const candidates = city.near.filter(
    (o) => city.hp(o) > 0 && !lifts.has(o.id) && !cutaway(o),
  );
  const hit = gpu.sight(aim.u, aim.v, candidates) || gpu.pick(aim.u, aim.v);
  if (hit && Math.hypot(hit.x - player.x, hit.z - player.z) < 85)
    return {
      x: hit.x,
      z: hit.z,
      y: hit.body ? hit.body * 0.63 : hit.h ? 2 : 0.6,
    };
  return {
    x: player.x - Math.sin(camera.yaw) * 15,
    z: player.z - Math.cos(camera.yaw) * 15,
    y: 2,
  };
}
function colorOf(id) {
  return registry.get(id)?.color ?? parseInt(arts.get(id).color.slice(1), 16);
}
function shards(x, y, z, n, col, power) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * tau,
      speed = (0.3 + Math.random()) * power,
      life = 0.45 + Math.random() * 1.15;
    debris.push({
      x,
      y,
      z,
      vx: Math.cos(a) * speed,
      vy: (0.35 + Math.random()) * power,
      vz: Math.sin(a) * speed,
      col: i % 5 ? col : 0xffebb9,
      s: 0.18 + Math.random() * 0.67,
      life,
      start: life,
      spin: Math.random() * 7,
    });
  }
  if (debris.length > 780) debris.splice(0, debris.length - 780);
}
function showCast(p, origin) {
  if (p.sealed && origin === player) coach.success(p.id);
  origin.releaseAt = t;
  if (Math.hypot(p.x - player.x, p.z - player.z) > 110) return;
  const rite = p.sealed ? riteFor(p.id) : null,
    tier = rite?.tier || 0;
  const spell = registry.get(p.id);
  const [shape, r] = profiles[p.id],
    col = rite?.color ?? colorOf(p.id),
    big = !!p.combo || p.sealed;
  blasts.push({
    ...p,
    ox: origin.x,
    oz: origin.z,
    spell,
    spectacular: !!rite,
    zones: spell
      ? pattern(spell, origin, p, limit(p.radius || r, 4, 65))
      : null,
    shape,
    r: tier
      ? r * (1 + tier * 0.18 + (p.motion?.power || 0) * 0.52)
      : big
        ? r * 1.4
        : r,
    col,
    age: 0,
    life: big ? 1.7 : 1.08,
  });
  if (blasts.length > 30) blasts.shift();
  shards(p.x, p.y, p.z, big ? 62 : 25, col, big ? 12 : 8);
  camera.shake = Math.max(camera.shake, reduced ? 0 : big ? 0.72 : 0.3);
  heat = Math.min(1, heat + 0.2);
  music.blast(
    spell?.pitch ?? arts.get(p.id).pitch,
    big,
    ["slam", "mine", "lift", "ram"].includes(shape),
  );
  if (rite) {
    music.detonate(tier);
    if (spell) {
      const root = spell.pitch;
      for (let j = 0; j < 3; j++)
        music.tone(
          root * (1 + j * 0.5),
          root * (0.37 + spell.e * 0.075),
          0.56 + j * 0.14,
          0.19,
          spell.e % 2 ? "sine" : "triangle",
          0.05 + j * (0.045 + spell.f * 0.008),
        );
    }
    if (!reduced)
      $("shock").animate(
        [
          { opacity: 0 },
          { opacity: 0.09 * tier, offset: 0.08 },
          { opacity: 0 },
        ],
        220 + tier * 90,
      );
    if (tier === 3 && !spell) {
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8,
          d = 11 + (j % 2) * 7;
        blasts.push({
          ...p,
          x: p.x + Math.cos(a) * d,
          z: p.z + Math.sin(a) * d,
          shape:
            p.id === "two" ? "cross" : p.id === "tripod" ? "vortex" : "slam",
          r: 10,
          col,
          age: 0,
          life: 1 + j * 0.15,
        });
      }
    }
  }
  feedback(p.combo || rite?.name || spell?.name || arts.get(p.id).name);
}
function ruin(o, coreSound = true) {
  if (o.kind === "grass") return;
  if (Math.hypot(o.x - player.x, o.z - player.z) > 110) return;
  if (meadow && o.kind !== "tree") {
    collapses.push({ o, at: t });
    if (o.kind === "peak" || o.kind === "hill") {
      music.tone(95, 28, 1.45, 0.45, "triangle");
      if (!reduced) camera.shake = Math.max(camera.shake, 0.53);
    }
  }
  if (o.monument) {
    collapses.push({ o, at: t });
    courseDelay = t + 2.1;
    if (coreSound) music.blast(90, true, true);
  }
  shards(
    o.x,
    o.body * 0.55,
    o.z,
    Math.round(12 + o.body),
    o.style.wall,
    8 + o.w * 0.55,
  );
  blasts.push({
    x: o.x,
    y: 1,
    z: o.z,
    shape: "rubble",
    age: 0,
    life: 0.82,
    col: o.style.glow,
    r: o.w * 0.96,
  });
}
function validatePoint(p, origin) {
  return (
    p &&
    (arts.has(p.id) || registry.has(p.id)) &&
    [p.x, p.y, p.z].every(Number.isFinite) &&
    Math.hypot(p.x - origin.x, p.z - origin.z) < 91 &&
    Math.abs(p.y) < 100
  );
}
function apply(p, who, landed = false) {
  const origin = who === "guest" ? mate : player;
  if (!landed && !validatePoint(p, origin)) return;
  const other = lastRitual;
  const fusion =
    role === "host" &&
    other &&
    other.who !== who &&
    t - other.at <= 2 &&
    Math.hypot(p.x - other.x, p.z - other.z) < 23;
  const combo = fusion
    ? { name: "Eclipse Convergence" }
    : followUp(lastCombo[who], p.id, t);
  lastRitual = fusion ? null : { who, at: t, x: p.x, z: p.z };
  p = {
    id: p.id,
    x: p.x,
    y: p.y,
    z: p.z,
    fusion: !!fusion,
    motion: safeMotion(p.motion),
    sealed: !!p.sealed && !!riteFor(p.id),
    landed,
    combo: combo?.name || "",
  };
  lastCombo[who] = { id: p.id, at: t };
  const tier = p.sealed ? riteFor(p.id).tier : 0;
  const [shape, r, base] = profiles[p.id],
    radius =
      r *
      Math.max(
        fusion ? 2.2 : combo ? 1.65 : 1,
        tier ? 1 + tier * 0.18 + p.motion.power * 0.52 : 1,
      ),
    power =
      base +
      Math.round([0, 7, 13, 22][tier] * (0.5 + 0.5 * p.motion.power)) +
      (combo ? 3 : 0) +
      (focus > t ? 1 : 0);
  const spell = registry.get(p.id),
    zones = spell ? pattern(spell, origin, p, radius) : null;
  p.radius = radius;
  const targets = zones
    ? [
        ...new Map(
          zones
            .flatMap((q) => city.targets(q.x, q.z, q.r))
            .map((o) => [o.id, o]),
        ).values(),
      ]
    : city.targets(p.x, p.z, radius);
  let hits = targets;
  if (
    ["beam", "brand", "thread", "lift", "feather"].includes(shape) &&
    !combo &&
    !tier
  )
    hits = targets.slice(0, shape === "beam" ? 2 : 1);
  if (shape === "stars" && !combo) hits = targets.slice(0, 3);
  if (spell?.f === 8)
    for (const u of run.units) {
      if (!u.boss && !u.guard && contains(zones, u, u.size))
        u.rootUntil = run.time + 2.4;
    }
  if (shape === "well") run.hp = Math.min(100, run.hp + 5);
  if (!spell && ["halo", "heart", "cage"].includes(shape))
    run.ward = run.time + 2;
  if (shape === "hour") run.freeze = run.time + (tier ? 4 : 2);
  if (tier === 3)
    run.bolts = run.bolts.filter(
      (b) =>
        b.owner ||
        dist(b, p) > radius ||
        run.units.some((u) => u.boss && u.guard),
    );
  if (tier && shape === "heart") run.hp = Math.min(100, run.hp + 10);
  if (shape === "prism") focus = t + 2;
  const changes = [];
  for (const o of hits) {
    if (reacting.has(o.id) || lifts.has(o.id)) continue;
    const v = Math.max(0, city.hp(o) - power - (spell?.e === 5 ? 10 : 0));
    city.damage.set(o.id, v);
    changes.push([o.id, v]);
    if (!v) {
      if (o.kind !== "grass") ruins++;
      ruin(o);
    } else shards(o.x, o.body * 0.6, o.z, 5, o.style.trim, 5);
  }
  const affected = [];
  for (const e of run.units) {
    const d = Math.hypot(e.x - p.x, e.z - p.z);
    if (zones ? !contains(zones, e, e.size) : d > radius) continue;
    if (e.guard) {
      if (e.boss) continue;
      if (combo || tier === 3 || spell?.e === 5) {
        e.guard = false;
        burstFx("block", e, 5);
      } else continue;
    }
    affected.push(e);
    if (p.sealed && shape === "arc") burstFx("arc", e, 3, p);
    e.hitAt = run.time;
    e.hp -= e.boss ? Math.max(1, Math.floor(power * 0.5)) : power;
    if (shape === "push" || shape === "tide") {
      const f = (shape === "push" ? 4 : -4) / Math.max(1, d);
      e.x += (e.x - p.x) * f;
      e.z += (e.z - p.z) * f;
    }
  }
  if (spell)
    enchant(spell, run, p, affected, (u, from) => burstFx("arc", u, 4, from));
  resolveKills(run, burstFx);
  showCast(p, origin);
  if (role === "host") pair.send?.({ k: "event", p, who, changes, ruins });
}
function fire(id = equipped?.id ?? ids[selected], point, sealed = false) {
  if (registry.has(id)) sealed = true;
  if (seal.mode) return;
  if (
    screen !== "play" ||
    !["fight", "free"].includes(run.phase) ||
    $("book").open ||
    t - lastCast < 0.46
  )
    return;
  lastCast = t;
  const p = { ...(point || target()), id, sealed };
  if (role === "guest") {
    if (sealed || id === "punch-down") {
      pair.send?.({ k: "cast", p });
      return;
    }
    const combo = followUp(lastCombo.guest, id, t);
    lastCombo.guest = { id, at: t };
    showCast({ ...p, combo: combo?.name || "" }, player);
    pair.send?.({ k: "cast", p });
  } else launch(p, "host");
}
function resetCity() {
  cancelSeal();
  summons = [];
  remoteCharge = null;
  lifts.clear();
  reacting.clear();
  contacts = [];
  pendingFx = [];
  charges.clear();
  arrivals = [];
  aftershocks = [];
  fractures = [];
  airBurst = false;
  dashTime = 0;
  collapses = [];
  courseDelay = 0;
  lastRitual = null;
  city.damage.clear();
  ruins = 0;
  blasts = [];
  debris = [];
  lastCombo = {};
}
function rebuild() {
  if (t < restoreAt) return;
  restoreAt = t + 1;
  if (role === "guest" || run.phase !== "free") return;
  resetCity();
  run.hands = {};
  run.bolts = [];
  grip = "";
  pair.send?.({ k: "reset" });
  feedback(meadow ? "Meadow restored" : "The city rises");
}
$("rebuild").onclick = rebuild;
function start(side = "", field = false, training = false) {
  meadow = field;
  city = meadow ? new Meadow() : cityWorld;
  camera.meadow = meadow;
  visible("navigation", !meadow);
  visible("health", !meadow);
  visible("meadowTools", meadow);
  visible("battle", !side);
  visible("practiceBook", !side || meadow);
  coach.close();
  for (const body of [player, mate]) {
    body.motion = null;
    delete body.grabAt;
    delete body.releaseAt;
  }
  run = fresh();
  shown = "";
  if (meadow) run.phase = "free";
  role = side;
  screen = "play";
  keys.clear();
  grip = "";
  pointer = null;
  lastSnapshot = -1;
  heat = 0;
  focus = 0;
  lastPeerCast = lastCast = -10;
  restoreAt = 0;
  Object.assign(player, { x: side === "guest" ? 3 : 0, z: 0 });
  Object.assign(mate, { x: 0, z: 0 });
  Object.assign(camera, {
    x: player.x,
    z: 0,
    yaw: meadow ? 0 : 0.48,
    zoom: 27,
    shake: 0,
  });
  resetCity();
  city.around(player.x, player.z);
  chooseCourse();
  flying = false;
  dashTime = dashReady = desiredHeight = 0;
  wakes = [];
  camera.boost = 0;
  cruising = false;
  player.y = mate.y = camera.y = 0;
  camera.lift = 0;
  if (destination)
    camera.yaw = Math.atan2(player.x - destination.x, player.z - destination.z);
  for (const id of ["home", "over", "lobby"]) visible(id, false);
  visible("hud", true);
  visible("exit", true);
  music.start();
  phaseUI();
  setAim(0.5, 0.48);
  if (training) coach.open();
}
function home() {
  coach.close();
  meadow = camera.meadow = false;
  city = cityWorld;
  screen = "home";
  role = "";
  visible("upgrade", false);
  $("book").close();
  pair.close();
  keys.clear();
  releaseMedia();
  run = fresh();
  resetCity();
  player.x = player.z = 0;
  camera.x = camera.z = 0;
  camera.zoom = 45;
  camera.lift = 11;
  wakes = [];
  camera.boost = 0;
  camera.y = player.y = 0;
  for (const id of ["hud", "lobby", "over", "exit"]) visible(id, false);
  visible("home", true);
}
function enterMedia() {
  if (mediaMode === "off") enableMedia();
  music.start();
}
function train() {
  enterMedia();
  start("", true, true);
}
$("lesson").onclick = train;
$("sandbox").onclick = () => {
  enterMedia();
  start("", true);
};
$("practiceBook").onclick = () => {
  $("book").close();
  if (meadow) coach.open();
  else if (!role) train();
};
$("learn").onclick = () => coach.open();
$("battle").onclick = () => {
  if (role) return;
  try {
    localStorage.setItem("sf-intro", "done");
  } catch {}
  start();
};
$("solo").onclick = () => {
  let first = true;
  try {
    first = localStorage.getItem("sf-intro") !== "done";
  } catch {}
  if (first) train();
  else {
    enterMedia();
    start();
  }
};
$("retry").onclick = () => {
  if (role === "host") pair.send({ k: "retry" });
  start(role);
};
$("roam").onclick = () => {
  run.phase = "free";
  phaseUI();
  snapshot();
};
$("done").onclick = $("exit").onclick = $("back").onclick = home;
$("mix").onclick = () => {
  $("mix").textContent = music.toggle() ? "Sound off" : "Sound on";
};
function roomType(field) {
  hostMeadow = field;
  $("battleRoom").setAttribute("aria-pressed", String(!field));
  $("valeRoom").setAttribute("aria-pressed", String(field));
}
$("battleRoom").onclick = () => roomType(false);
$("valeRoom").onclick = () => roomType(true);
function lobby() {
  roomType(new URLSearchParams(location.search).get("map") === "meadow");
  screen = "lobby";
  room = "";
  visible("home", false);
  visible("lobby", true);
  visible("invite", false);
  $("net").textContent = "Create a room or enter your friend's code.";
  enterMedia();
}
$("coop").onclick = lobby;
const pair = new Pair(
  (isHost) => start(isHost ? "host" : "guest", hostMeadow),
  (m) => {
    if (!m || screen !== "play") return;
    if (role === "guest") {
      if (m.k === "retry") {
        start("guest");
        return;
      }
      if (m.k === "state") {
        if (meadow !== (m.meadow === true)) start("guest", m.meadow === true);
        run = m.run;
        ruins = m.ruins;
        phaseUI();
        return;
      }
      if (m.k === "fx") {
        burstFx(m.kind, m.p, m.r, m.from);
        return;
      }
    } else if (m.k === "pick") {
      choose(run, "guest", m.id, true);
      phaseUI();
      snapshot();
      return;
    }
    if (!["fight", "free"].includes(run.phase)) return;
    if (role === "host" && m.k === "force") {
      manipulate(run, "guest", m.action, m.point, mate, arena, m.speed);
      return;
    }
    if (m.k === "pos" && Number.isFinite(m.x) && Number.isFinite(m.z)) {
      mate.yaw = Number.isFinite(m.yaw) ? m.yaw : 0;
      mate.x = m.x;
      mate.z = m.z;
      mate.y = Number.isFinite(m.y) ? limit(m.y, 0, ceiling) : 0;
    }
    if (
      m.k === "wake" &&
      [m.x, m.y, m.z, m.dx, m.dz].every(Number.isFinite) &&
      m.y >= 0 &&
      m.y <= ceiling + 2 &&
      Math.abs(Math.hypot(m.dx, m.dz) - 1) < 0.01
    ) {
      addWake(m, 0xffb85b);
      if (
        role === "host" &&
        Math.hypot(m.x - mate.x, m.z - mate.z) < 30 &&
        Math.abs(m.y - mate.y) < 20
      )
        queueImpact(m, "guest");
    }
    if (
      m.k === "course" &&
      typeof m.id === "string" &&
      /^-?\d+,-?\d+,1$/.test(m.id)
    ) {
      const [a, b] = m.id.split(",").map(Number);
      if (
        Number.isSafeInteger(a) &&
        Number.isSafeInteger(b) &&
        (a & 7) === 6 &&
        (b & 7) === 4
      ) {
        const o = city.tile(a, b).objects[1];
        if (city.hp(o) > 0) {
          destination = o;
          feedback("Partner marked " + o.monument);
        }
      }
    }
    if (m.k === "charging") {
      const path = riteFor(m.id);
      remoteCharge =
        path && validatePoint({ ...m.p, id: m.id }, mate)
          ? {
              p: m.p,
              motion: safeMotion(m.motion),
              path,
              at: remoteCharge?.path === path ? remoteCharge.at : t,
              last: t,
            }
          : null;
      return;
    }
    if (role === "host" && m.k === "cast" && t - lastPeerCast >= 0.33) {
      lastPeerCast = t;
      if (validatePoint(m.p, mate)) launch(m.p, "guest");
    }
    if (role === "guest" && m.k === "summon" && m.p) summon(m.p, m.who);
    if (role === "guest" && m.k === "fracture") receiveBreak(m);

    if (role === "guest" && m.k === "reset") {
      resetCity();
      grip = "";
      feedback(meadow ? "Meadow restored" : "The city rises");
    }
    if (
      role === "guest" &&
      (m.k === "blocks" ||
        (m.k === "event" &&
          m.p &&
          (arts.has(m.p.id) || registry.has(m.p.id)) &&
          [m.p.x, m.p.y, m.p.z].every(Number.isFinite))) &&
      Array.isArray(m.changes)
    ) {
      if (m.k === "event" && (m.who !== "guest" || m.p.fusion || m.p.landed))
        showCast(m.p, m.who === "guest" ? player : mate);
      for (const [id, v] of m.changes) {
        if (typeof id !== "string" || !Number.isInteger(v)) continue;
        const coords = meadow ? meadowId(id) : id.split(",").map(Number);
        if (!coords) continue;
        const [a, b, i] = coords;
        if (
          !meadow &&
          (![a, b, i].every(Number.isSafeInteger) || i < 0 || i > 3)
        )
          continue;
        if (Math.abs(a - city.cx) <= 4 && Math.abs(b - city.cz) <= 4) {
          const o = city.tile(a, b).objects[i];
          if (o && !v && city.hp(o) > 0) ruin(o);
        }
        city.damage.set(id, v);
      }
      ruins = m.ruins;
    }
  },
  () => {
    home();
    $("load").textContent =
      "Partner disconnected. Create a fresh room to play again.";
  },
  (msg, id) => {
    $("net").textContent = msg;
    if (id) {
      room = id;
      visible("invite", true);
    }
  },
  "sf-uprising-v1-",
);
$("host").onclick = () => {
  if (ready) pair.room();
};
$("join").onsubmit = (e) => {
  e.preventDefault();
  const c = $("code").value.trim().toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(c)) {
    $("net").textContent = "Use the six-character room code.";
    return;
  }
  pair.room(c);
};
$("invite").onclick = async () => {
  const url = new URL(location.href);
  url.searchParams.set("room", room);
  url.searchParams.set("map", hostMeadow ? "meadow" : "city");
  try {
    await navigator.clipboard.writeText(url.href);
    $("net").textContent = "Invite copied · " + room;
  } catch {
    $("net").textContent = url.href;
  }
};

function releaseMedia() {
  if (seal.mode === "hand") cancelSeal();
  mediaToken++;
  avOn = false;
  micOk = false;
  mediaMode = "off";
  if (rec) {
    rec.onend = null;
    rec.abort();
    rec = null;
  }
  wings.stop();
  stream?.getTracks().forEach((track) => track.stop());
  stream = null;
  visible("preview", false);
  $("media").textContent = "";
  $("av").textContent = "Camera + voice";
  signs.reset();
  second.reset();
}
function listen(token) {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech || !micOk || rec) return;
  const voice = new Speech();
  rec = voice;
  voice.lang = "en-US";
  voice.continuous = true;
  voice.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const words = e.results[i][0].transcript
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, " ")
        .trim();
      const sign = book.find((s) =>
        [arts.get(s.id).name, s.name, s.id.replaceAll("-", " ")].some(
          (name) => words === name.toLowerCase(),
        ),
      );
      if (/^(grab|catch|throw|crush)$/.test(words))
        grasp(words === "catch" ? "grab" : words);
      else if (spells.some((s) => s.name.toLowerCase() === words))
        fire(spells.find((s) => s.name.toLowerCase() === words).id);
      else if (sign) fire(sign.id);
      else if (/^(cast|blast|fire)$/.test(words)) fire();
    }
  };
  voice.onerror = (e) => {
    if (!["no-speech", "aborted"].includes(e.error)) {
      voice.onend = null;
      $("media").textContent = "Voice unavailable · click or sign to cast";
    }
  };
  voice.onend = () => {
    if (token === mediaToken && avOn) {
      try {
        voice.start();
      } catch {}
    }
  };
  try {
    voice.start();
  } catch {
    rec = null;
  }
}
async function enableMedia() {
  if (mediaMode === "pending") return;
  releaseMedia();
  const token = mediaToken;
  mediaMode = "pending";
  $("av").textContent = "Requesting access…";
  const constraints = {
    video: { width: 320, height: 240, facingMode: "user" },
    audio: { echoCancellation: true },
  };
  try {
    let capture;
    try {
      capture = await navigator.mediaDevices.getUserMedia(constraints);
    } catch (e) {
      if (e.name !== "NotFoundError") throw e;
      const devices = await navigator.mediaDevices.enumerateDevices();
      capture = await navigator.mediaDevices.getUserMedia({
        audio: devices.some((d) => d.kind === "audioinput"),
        video: devices.some((d) => d.kind === "videoinput"),
      });
    }
    if (token !== mediaToken) {
      capture.getTracks().forEach((tr) => tr.stop());
      return;
    }
    stream = capture;
    micOk = !!stream.getAudioTracks().length;
    mediaMode = "on";
    avOn = true;
    $("av").textContent = "Disable camera / mic";
    listen(token);
    if (stream.getVideoTracks().length) {
      const video = $("cam");
      await wings.enable(
        video,
        (x, y, slot) => {
          if (!seal.mode && !slot) setAim(x, 1 - y);
        },
        () => {},
        false,
        (slots, pressed) => {
          paintHands($("bones"), video, slots, pressed, false);
          second.read(
            slots[1],
            performance.now(),
            video.videoWidth / video.videoHeight,
          );
          const id = signs.read(
            slots[0],
            performance.now(),
            video.videoWidth / video.videoHeight,
          );
          if (
            grip !== "hand" &&
            readSeal(id, slots, video.videoWidth / video.videoHeight)
          )
            return;
          if (id === "one" && slots[0])
            setAim(1 - slots[0][8].x, slots[0][8].y);
          if (grip === "hand") {
            if (!slots[0]) {
              if (!handLost) handLost = performance.now();
              if (performance.now() - handLost > 450) grasp("throw");
            } else {
              handLost = 0;
              if (signs.fist) grasp("crush");
              else if (!pressed[0]) grasp("throw");
            }
          } else if (id) handleSign(id);
        },
        () => visible("preview", true),
        stream,
        true,
      );
    }
    if (token === mediaToken && !$("media").textContent)
      $("media").textContent = rec
        ? "Say an art name or “cast”"
        : "Aim + cast with hands or mouse";
  } catch (e) {
    if (token !== mediaToken) return;
    releaseMedia();
    mediaMode = "declined";
    $("media").textContent =
      "Camera / voice unavailable · mouse and keys ready";
  }
}
$("av").onclick = () => {
  if (avOn || mediaMode === "pending") {
    releaseMedia();
    mediaMode = "disabled";
  } else enableMedia();
};
window.addEventListener("pagehide", releaseMedia);
function setAim(u, v) {
  const now = performance.now();
  flick = Math.min(
    1,
    (Math.hypot(u - aim.u, v - aim.v) * 400) / Math.max(12, now - lastAim),
  );
  lastAim = now;
  aim.u = limit(u, 0, 1);
  aim.v = limit(v, 0, 1);
  $("cursor").style.left = aim.u * 100 + "vw";
  $("cursor").style.top = aim.v * 100 + "vh";
}

world.oncontextmenu = (e) => e.preventDefault();
world.onpointerdown = (e) => {
  if (screen !== "play" || $("hud").hidden) return;
  setAim(e.clientX / innerWidth, e.clientY / innerHeight);
  if (pointer) return;
  world.setPointerCapture(e.pointerId);
  pointer = { x: e.clientX, id: e.pointerId };
  if (e.button === 0 && !seal.mode) {
    grip = "mouse";
    grasp("grab");
  }
};
world.onpointermove = (e) => {
  if (pointer && pointer.id !== e.pointerId) return;
  if (pointer && grip !== "mouse" && !seal.mode) {
    camera.yaw -= (e.clientX - pointer.x) * 0.009;
    pointer.x = e.clientX;
  }
  setAim(e.clientX / innerWidth, e.clientY / innerHeight);
};
world.onpointerup = world.onpointercancel = (e) => {
  if (pointer && pointer.id !== e.pointerId) return;
  if (grip === "mouse") grasp("throw");
  pointer = null;
};
world.onwheel = (e) => {
  camera.zoom = limit(camera.zoom + e.deltaY * 0.035, 12, 67);
  e.preventDefault();
};
$("fire").onclick = () => (seal.mode ? releaseSeal() : fire());
window.addEventListener("keydown", (e) => {
  if (
    screen !== "play" ||
    !["fight", "free"].includes(run.phase) ||
    $("book").open ||
    e.target.tagName === "INPUT"
  )
    return;
  if (
    ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
      e.code,
    )
  )
    e.preventDefault();
  if (e.code === "KeyN") {
    if (!e.repeat) beginSeal("keys");
    return;
  }
  if (seal.mode) {
    if (e.code === "Escape") {
      cancelSeal();
      return;
    }
    if (e.code === "Space") {
      if (!e.repeat && seal.mode === "keys" && seal.path)
        seal.keyAt = performance.now();
      return;
    }
    if (/^Digit[1-5]$/.test(e.code)) {
      if (!e.repeat && seal.mode === "keys")
        chooseSeal(paths[Number(e.code.slice(-1)) - 1]);
      return;
    }
    if (["KeyZ", "KeyX", "KeyQ", "KeyR"].includes(e.code)) return;
  }
  keys.add(e.code);
  if (e.code === "Space" && !e.repeat) {
    if (equipped) {
      chooseSeal(equipped);
      seal.keyAt = performance.now();
    } else fire();
  }
  if (e.repeat) return;
  if (e.code === "KeyZ") toggleGrip();
  if (e.code === "KeyX") grasp("crush");
  if (e.code === "KeyP") markSight();
  if (e.code === "KeyE") dash();
  if (e.code === "KeyF") setFlight(!flying);
  if (e.code === "KeyQ") fire("punch-up");
  if (e.code === "KeyR") fire("punch-down");
  if (e.code === "Escape" && role === "") openBook();
  if (e.code === "KeyG") openBook();
  if (e.code === "KeyB") openBook(true);
});
window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.code === "Space" && seal.mode === "keys" && seal.keyAt !== null)
    releaseSeal();
});
window.addEventListener("blur", () => {
  if (seal.mode) cancelSeal();
  keys.clear();
  grip = "";
  pointer = null;
});
for (const btn of document.querySelectorAll("[data-walk]")) {
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId);
    keys.add(btn.dataset.walk);
  };
  btn.onpointerup = btn.onpointercancel = () => keys.delete(btn.dataset.walk);
}
function move(dt) {
  const down = (a, b) => Number(keys.has(a) || keys.has(b)),
    x = down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
    z = down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp");
  const active = !$("book").open;
  const palm =
    active &&
    !seal.mode &&
    performance.now() > quietHand &&
    flying &&
    avOn &&
    performance.now() - signs.last < 230
      ? signs.openPalm
      : null;
  const axis = (v) => Math.sign(v) * limit((Math.abs(v) - 0.1) / 0.24, 0, 1);
  cruising = !!palm;
  const turn = palm ? axis(palm.x - 0.5) : 0;
  const climb = palm ? axis(0.5 - palm.y) : 0;
  if (active)
    camera.yaw -=
      (turn + Number(keys.has("KeyL")) - Number(keys.has("KeyJ"))) * 1.85 * dt;
  if (flying && active) {
    desiredHeight = limit(
      desiredHeight +
        (climb + Number(keys.has("KeyT")) - Number(keys.has("KeyC"))) * 38 * dt,
      3,
      ceiling,
    );
  }
  const forward = limit(z - (palm ? 1 : 0), -1, 1),
    c = Math.cos(camera.yaw),
    s = Math.sin(camera.yaw);
  if (dashTime > 0) {
    const step = Math.min(dt, dashTime) * (flying ? burstSpeed : 104);
    dashTime = Math.max(0, dashTime - dt);
    player.x += dashX * step;
    player.z += dashZ * step;
    shards(player.x, player.y + 1.6, player.z, 4, 0x76ffe1, 3);
  } else if (active) {
    const speed =
      ((flying
        ? 50
        : keys.has("ShiftLeft") || keys.has("ShiftRight")
          ? 36
          : 18) *
        dt) /
      Math.max(1, Math.hypot(x, forward));
    player.x += (x * c + forward * s) * speed;
    player.z += (forward * c - x * s) * speed;
  }
  if (!(airBurst && dashTime > 0))
    player.y +=
      ((flying ? desiredHeight : 0) - player.y) * (1 - Math.exp(-dt * 6));
  camera.boost = Math.max(0, (camera.boost || 0) - dt * 2.4);
  const raising = seal.lock && (seal.path.index === 0 || seal.path.index === 1);
  const viewLift =
    (flying ? 8 : 2) + (raising && !reduced ? 3 * seal.m.lift : 0);
  camera.lift += (viewLift - camera.lift) * (1 - Math.exp(-dt * 3));
  const blend = 1 - Math.exp(-dt * 12);
  camera.y += (player.y - camera.y) * blend;
  camera.x += (player.x - camera.x) * blend;
  camera.z += (player.z - camera.z) * blend;
  if (role && t - lastSync > 0.1) {
    pair.send?.({
      k: "pos",
      x: player.x,
      z: player.z,
      y: player.y,
      yaw: camera.yaw,
    });
    lastSync = t;
  }
  if (run.hands[me()] && t - lastGripMove > 0.06) {
    grasp("move");
    lastGripMove = t;
  }
}
let run = fresh(),
  lastSnapshot = -1,
  shown = "",
  grip = "",
  flick = 0,
  lastAim = 0,
  lastGripMove = 0,
  handLost = 0,
  record = 0;
try {
  record = Number(localStorage.getItem("sf-best")) || 0;
} catch {}
function showRecord() {
  $("record").textContent = record
    ? "Personal best · " + record.toLocaleString()
    : "";
}
showRecord();
setAim(0.5, 0.52);
const me = () => (role === "guest" ? "guest" : "host");
function snapshot() {
  if (role === "host") {
    pair.send?.({ k: "state", run, ruins, meadow });
    lastSnapshot = t;
  }
}
let contacts = [],
  pendingFx = [];
const squeezeTime = 0.115;
function burstFx(kind, p, r, from) {
  if (role === "host")
    pair.send?.({
      k: "fx",
      kind,
      p: { x: p.x, y: p.y, z: p.z, kind: p.kind, pilot: p.pilot, col: p.col },
      r,
      from,
    });
  // Keep scoring immediate. Sync the pop and sound to the end of the squeeze on each peer.
  if (p.pilot && ["blast", "gravity", "kill"].includes(kind)) {
    pendingFx.push({ at: t + squeezeTime, kind, p: { ...p }, r, from });
    return;
  }
  playBurst(kind, p, r, from);
}
function playBurst(kind, p, r, from) {
  if (distanceTo(p) > 120) return;
  const col =
    {
      bell: 0xff6447,
      kill: 0xff667f,
      hurt: 0xff394e,
      gravity: 0xb887ff,
      launch: 0xff6a3a,
      blast: 0xffb856,
    }[kind] || 0x80ffe2;
  if (p.pilot) {
    const body = p.pilot === me() ? player : mate;
    if (kind === "grab") body.grabAt = t;
    if (kind === "throw" || kind === "compress") body.releaseAt = t;
  }
  if (["compress", "blast", "gravity", "hurt", "block"].includes(kind)) {
    contacts.push({
      kind,
      x: p.x,
      y: p.y,
      z: p.z,
      material: p.kind,
      col: p.col,
      at: t,
      r,
      color: col,
    });
    if (contacts.length > 20) contacts.shift();
    if (kind === "compress") {
      music.tone(715, 95, 0.12, 0.26, "triangle");
      return;
    }
  }
  if (kind === "renew") {
    feedback("The second seal");
    music.fracture("prime");
    return;
  }
  if (kind === "warning") {
    music.tone(312, 310, 0.95, 0.26, "triangle");
    music.tone(462, 464, 0.98, 0.2, "sine", 0.23);
    if (distanceTo(p) < r) feedback("Move out of the ring!");
    return;
  }
  if (kind === "grab") {
    music.tone(135, 610, 0.26, 0.28, "triangle");
    feedback(p.kind === "missile" ? "Caught!" : "In your grasp");
  } else if (kind === "throw" || kind === "launch") {
    music.hiss(0.19, 0.27, 4400);
    music.tone(450, 71, 0.26, 0.15);
  } else if (kind === "hurt") {
    music.blast(84, false, true);
    $("life").animate([{ opacity: 0.2 }, { opacity: 1 }], 300);
  } else if (kind === "block") music.tone(620, 870, 0.25, 0.21);
  else {
    if (kind === "arc" && from)
      blasts.push({
        ...p,
        shape: "arc",
        ox: from.x,
        oz: from.z,
        r,
        col,
        age: 0,
        life: 0.5,
      });
    else
      blasts.push({
        x: p.x,
        y: p.y,
        z: p.z,
        shape: kind === "gravity" ? "vortex" : "slam",
        r,
        col,
        age: 0,
        life: 0.66,
      });
    music.blast(156, r >= 13, true);
    heat = Math.min(1, heat + 0.25);
    if (!reduced) camera.shake = Math.max(camera.shake, 0.32);
  }
  shards(p.x, p.y, p.z, kind === "kill" ? 32 : 10, col, 8);
}
function damageBlock(b, damage) {
  const v = Math.max(0, city.hp(b) - damage);
  city.damage.set(b.id, v);
  if (!v) {
    if (b.kind !== "grass") ruins++;
    ruin(b);
  }
  return [b.id, v];
}
const arena = {
  fx: burstFx,
  lift(aim, origin) {
    const b = city
      .targets(aim.x, aim.z, 11)
      .find(
        (o) =>
          !o.monument &&
          o.kind !== "grass" &&
          !lifts.has(o.id) &&
          dist(o, origin) < 55,
      );
    if (!b) return { kind: "stone", x: origin.x, y: origin.y + 1, z: origin.z };
    const change = damageBlock(b, 1);
    pair.send?.({ k: "blocks", changes: [change], ruins });
    return { kind: "roof", x: b.x, y: b.body, z: b.z, col: b.style.trim };
  },
  breakAt(p, r, damage) {
    const changes = city
      .targets(p.x, p.z, r)
      .filter((b) => !lifts.has(b.id) && !reacting.has(b.id))
      .map((b) => damageBlock(b, damage));
    if (changes.length) pair.send?.({ k: "blocks", changes, ruins });
  },
};
function grasp(action) {
  if (seal.mode) return;
  if (screen !== "play" || $("book").open) return;
  let point = target();
  if (action === "grab") {
    const close = run.bolts.find((b) => {
      if (b.owner) return false;
      const p = gpu.project(b);
      return (
        !p.behind &&
        Math.hypot(((p.u - aim.u) * innerWidth) / innerHeight, p.v - aim.v) <
          0.1
      );
    });
    if (close) point = { x: close.x, y: close.y, z: close.z };
  }
  const speed = performance.now() - lastAim < 240 ? flick : 0;
  if (role === "guest") pair.send?.({ k: "force", action, point, speed });
  else manipulate(run, "host", action, point, player, arena, speed);
  if (action === "throw" || action === "crush") grip = "";
}
function toggleGrip() {
  grasp(run.hands[me()] ? "throw" : "grab");
}
$("grab").onclick = toggleGrip;
$("crush").onclick = () => grasp("crush");
function phaseUI() {
  const key =
    run.phase + ":" + run.wave + ":" + (run.offers[me()] || []).join();
  if (shown === key) return;
  shown = key;
  const pick = run.phase === "pick",
    ended = ["lost", "won"].includes(run.phase);
  if (pick || ended) {
    cancelSeal();
    summons = [];
    remoteCharge = null;
    keys.clear();
    pointer = null;
    grip = "";
    $("book").close();
    $("targets").replaceChildren();
  }
  visible("upgrade", pick);
  visible("over", ended);
  visible("hud", !ended && !pick);
  visible("rebuild", run.phase === "free" && role !== "guest");
  if (pick) {
    $("waveclear").textContent = chapters[run.wave] + " cleared · +15 HP";
    $("choiceHint").textContent = run.offers[me()]
      ? "Take one power into the next fight."
      : "Waiting for your partner…";
    $("offers").replaceChildren();
    for (const id of run.offers[me()] || []) {
      const b = document.createElement("button");
      b.innerHTML =
        "<strong>" +
        mutations[id][0] +
        "</strong><span>" +
        mutations[id][1] +
        "</span>";
      b.onclick = () => {
        if (role === "guest") pair.send({ k: "pick", id });
        else {
          choose(run, me(), id, !!role);
          snapshot();
          phaseUI();
        }
      };
      $("offers").append(b);
    }
  } else if (ended) {
    const win = run.phase === "won",
      score = scoreOf(run, ruins);
    $("outcome").textContent = win ? "THE BELL KEEPER FELL" : "THE HUNT ENDED";
    $("ending").textContent = win ? "The city is yours." : "They caught you.";
    $("result").textContent =
      score +
      " points · " +
      run.kills +
      " hunters · " +
      run.catches +
      " missiles caught · " +
      ruins +
      " ruins";
    $("best").textContent =
      score > record ? "New personal best" : "Personal best · " + record;
    record = Math.max(score, record);
    try {
      localStorage.setItem("sf-best", String(record));
    } catch {}
    showRecord();
    visible("retry", role !== "guest");
    visible("roam", win && role !== "guest");
    if (role === "guest")
      $("best").textContent += " · Host chooses what’s next";
    music.tone(win ? 220 : 164, win ? 880 : 40, 1.5, 0.38, "triangle");
  } else {
    feedback(
      meadow
        ? "Sunwind Meadow"
        : run.phase === "free"
          ? "Free flight"
          : chapters[run.wave],
    );
  }
}
function simulate(dt) {
  tickSummons(dt);
  if (role !== "guest") {
    step(
      run,
      !role && seal.mode === "hand" && seal.path ? dt * 0.38 : dt,
      { host: { ...player, yaw: camera.yaw }, guest: role ? mate : null },
      arena,
    );
    if (
      t - lastSnapshot > 0.065 ||
      run.phase === "pick" ||
      run.phase === "won" ||
      run.phase === "lost"
    )
      snapshot();
  }
  phaseUI();
}
function huntHUD() {
  const h = run.hands[me()],
    boss = run.units.find((u) => u.boss),
    free = run.phase === "free";
  $("label").textContent = meadow
    ? "SUNWIND MEADOW" + (role ? " · DUO" : "")
    : free
      ? "FREE FLIGHT"
      : run.wave +
        1 +
        " / 4   " +
        chapters[run.wave].toUpperCase() +
        (role ? " · DUO" : "");
  $("score").textContent = meadow
    ? ruins + " destroyed · Sandbox"
    : free
      ? ruins + " ruins · " + district(city.cx, city.cz).name
      : scoreOf(run, ruins) +
        " pts · " +
        run.kills +
        " down" +
        (run.combo > 1 && run.time - run.last < 3 ? " · ×" + run.combo : "");
  $("hp").textContent = (role ? "Team " : "") + run.hp + " HP";
  $("life").value = run.hp;
  $("build").textContent = run.builds[me()]
    .map((k) => mutations[k][0])
    .join(" · ");
  $("grab").textContent = h ? "Throw · Z" : "Grab · Z";
  $("crush").disabled = !h;
  $("guide").textContent = guideText(h, boss, free);
}
function guideText(h, boss, free) {
  if (run.strikes.some((s) => distanceTo(s) < s.r))
    return "Dash out · E or swipe! The blast hurts hunters too";
  if (h?.kind === "missile" && boss?.guard)
    return "Aim at the Bell Keeper and throw to break the seal";
  if (h)
    return (
      h.kind.toUpperCase() +
      " · Aim & " +
      (grip ? "release" : "press Z") +
      " to throw · Fist or X to crush"
    );
  if (run.bolts.some((b) => !b.owner && dist(player, b) < 16))
    return "Missile incoming! Pinch or hold click to catch";
  if (boss)
    return (
      "Bell Keeper · " +
      boss.hp +
      (boss.guard
        ? " HP · Return a missile to break the seal"
        : " HP · Exposed! Throw everything you can")
    );
  if (run.units.some((u) => u.guard))
    return "Armored hunter · Throw a roof or missile to break its shield";
  if (equipped) return combo(equipped) + " · Hold Space, aim & release";
  if (meadow) return "N · Magic    F · Fly    WASD · Move    Right drag · Turn";
  if (free) return "Explore the skyline · Point or press P to mark a landmark";
  if (!run.kills)
    return avOn
      ? "Make an OK circle to aim a meteor · G for all five spells"
      : "N for magic · Hold click to grab a hunter and release to throw.";
  if (run.kills === 1) return "Grab a rooftop · Aim at a hunter and release";
  return flying
    ? "Open palm to steer · T/C altitude · Right drag to turn"
    : "Grab rooftops for ammo · Space casts · G opens spells";
}
function markers() {
  const list = [...run.units, ...run.bolts.filter((b) => !b.owner)];
  const root = $("targets");
  while (root.children.length > list.length) root.lastChild.remove();
  list.forEach((u, i) => {
    const el =
        root.children[i] || root.appendChild(document.createElement("span")),
      v = gpu.project(u);
    const outside =
      v.behind || v.u < 0.03 || v.u > 0.97 || v.v < 0.12 || v.v > 0.9;
    const left = v.behind ? 1 - v.u : v.u;
    el.style.left = limit(left, 0.045, 0.955) * 100 + "%";
    el.style.top = limit(v.behind ? 0.5 : v.v, 0.18, 0.82) * 100 + "%";
    el.className = outside ? "edge" : u.target ? "missile" : "enemy";
    el.textContent = outside
      ? left < 0.5
        ? "◀"
        : "▶"
      : u.target
        ? "CATCH"
        : u.boss
          ? (u.guard ? "SEALED" : "EXPOSED") + " · " + u.hp
          : u.guard
            ? "ARMORED"
            : u.shot < 0.8
              ? "FIRING"
              : u.hp + " HP";
  });
}
function drawHunt(put) {
  const example = coach.example();
  if (example && example.flight < 1) {
    const p = {
      x: player.x - Math.sin(camera.yaw) * 16,
      y: 4,
      z: player.z - Math.cos(camera.yaw) * 16,
    };
    drawWeave(
      put,
      line,
      player,
      p,
      example.path,
      example.m,
      t,
      reduced,
      example.flight,
    );
  } else if (example) {
    const f = Math.min(1, (example.flight - 1) * example.path.flight * 1.8);
    if (f < 1)
      for (let j = 0; j < 14; j++) {
        const a = (tau * j) / 14;
        put(
          2,
          player.x - Math.sin(camera.yaw) * 16 + Math.cos(a) * f * 9,
          3 + Math.sin(f * Math.PI) * 3,
          player.z - Math.cos(camera.yaw) * 16 + Math.sin(a) * f * 9,
          1 - f,
          5 * (1 - f),
          1 - f,
          example.path.color,
          1,
        );
      }
  }

  if (seal.path)
    drawWeave(put, line, player, point(), seal.path, seal.m, t, reduced);
  if (remoteCharge && t - remoteCharge.last < 0.9)
    drawWeave(
      put,
      line,
      mate,
      remoteCharge.p,
      remoteCharge.path,
      remoteCharge.motion,
      t,
      reduced,
    );
  for (const cast of summons)
    drawWeave(
      put,
      line,
      cast.who === me() ? player : mate,
      cast.p,
      cast.path,
      cast.p.motion,
      t,
      reduced,
      limit((t - cast.at) / cast.path.flight, 0, 1),
    );
  for (const mark of run.strikes) {
    const { x, y, z, r, age } = mark;
    for (const radius of [r, r * Math.max(0.01, 1 - age / 1.55)])
      put(4, x, y, z, radius * 2, radius * 2, 1.5, 0xff482b, 1, Math.PI / 2);
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10 + t,
        px = x + Math.cos(a) * r,
        pz = z + Math.sin(a) * r;
      line(put, px, y, pz, px, y + 3 + age * 6, pz, 0.12, 0xff7e44);
    }
  }

  for (const p of run.bolts) {
    if (p.owner) continue;
    const victim = p.target === me() ? player : mate;
    if (dist(victim, p) < 16)
      line(
        put,
        p.x,
        p.y,
        p.z,
        victim.x,
        victim.y + 2,
        victim.z,
        0.065,
        0xff8453,
      );
  }
  for (const u of run.units) {
    const windup = Math.max(0, 1 - u.shot / 0.58) ** 2;
    const recoil = Math.max(0, 1 - (run.time - (u.firedAt ?? -10)) / 0.28);
    const hit = Math.max(0, 1 - (run.time - (u.hitAt ?? -10)) / 0.24);
    const pose = reduced ? 1 : 1 - 0.27 * windup + 0.34 * recoil - 0.31 * hit;
    const { x, y, z, size: s } = u,
      c =
        run.freeze > run.time || u.iceUntil > run.time
          ? 0x85fcff
          : u.shot < 0.8
            ? 0xffefac
            : 0xff4160;
    if (u.iceUntil > run.time || u.rootUntil > run.time) {
      for (let j = 0; j < 6; j++) {
        const a = (j * tau) / 6;
        put(
          1,
          x + Math.cos(a) * s,
          y - s,
          z + Math.sin(a) * s,
          s * 0.6,
          s * 2.6,
          s * 0.6,
          u.iceUntil > run.time ? 0x98eaff : 0x6dff80,
          1,
          0,
          t,
        );
      }
    }
    if (u.boss) keeper(put, u, pose);
    else
      put(
        2,
        x,
        y,
        z,
        (2 * s) / Math.sqrt(pose),
        2.4 * s * pose,
        (2 * s) / Math.sqrt(pose),
        hit > 0.55 ? 0xffddbc : 0x241531,
        hit * 0.8,
        0,
        t,
      );
    if (windup > 0) {
      const diameter = s * (4.3 - windup * 3.3);
      put(4, x, y, z, diameter, diameter, 1, 0xffcc69, 1, Math.PI / 2, t);
      for (let i = 0; i < 5; i++) {
        const angle = (i * tau) / 5 + t * 3;
        put(
          2,
          x + Math.sin(angle) * diameter,
          y + s * (1 - windup),
          z + Math.cos(angle) * diameter,
          0.45,
          0.8,
          0.45,
          0xffdf97,
          1,
        );
      }
    }
    put(4, x, y, z, s * 2.6, s * 2.6, s, c, 1, 0.6, t);
    for (const side of [-1, 1]) {
      put(
        1,
        x + side * s,
        y + s * 0.9,
        z,
        s * 0.64,
        s * 2,
        s * 0.64,
        c,
        0.75,
        0,
        0,
        -side * 0.6,
      );
      put(
        2,
        x + side * s * 0.5,
        y + 0.2 * s,
        z + s * 0.8,
        s * 0.48,
        s * 0.25,
        s * 0.48,
        0xffc577,
        1,
      );
      if (u.heavy || u.boss)
        put(2, x + side * s * 1.5, y, z, s, s * 2, s, 0xea8456, 0.7, 0, t);
    }
    if (u.guard)
      for (let i = 0; i < 2; i++)
        put(4, x, y, z, s * 3.3, s * 3.3, 2, 0x80eefe, 1, 0.85 + i, t * 0.6);
    if (u.boss)
      for (let j = 0; j < 8; j++) {
        const a = t + (j * tau) / 8;
        put(
          1,
          x + Math.sin(a) * 9,
          y + 6,
          z + Math.cos(a) * 9,
          2,
          6,
          2,
          c,
          0.8,
        );
      }
  }
  for (const [who, h] of Object.entries(run.hands)) {
    const owner = who === me() ? player : mate;
    const tension = Math.min(
      1,
      Math.hypot(h.vx || 0, h.vy || 0, h.vz || 0) / 65,
    );
    const color = who === me() ? 0x86faff : 0xffbb7a;
    const bend = 1.5 * (1 - tension);
    let last = [owner.x, owner.y + 2, owner.z];
    for (let i = 1; i <= 6; i++) {
      const q = i / 6;
      const next = [
        owner.x + (h.x - owner.x) * q,
        owner.y + 2 + (h.y - owner.y - 2) * q - bend * Math.sin(q * Math.PI),
        owner.z + (h.z - owner.z) * q,
      ];
      line(put, ...last, ...next, 0.085 + tension * 0.09, color);
      last = next;
    }
    const size = 4.4 + Math.sin(t * 5) * 0.24 + tension;
    put(4, h.x, h.y, h.z, size, size, 1, color, 1, 1.1, t);
    payload(put, h, t, reduced ? 1 : 1 + tension * 0.25);
  }
  for (const b of run.bolts) {
    if (b.age < 0) continue;
    if (b.owner) {
      payload(
        put,
        b,
        t + b.age * 6,
        reduced ? 1 : 1 + 0.26 * Math.sin((Math.PI * b.age) / b.duration),
      );
      let last = b;
      for (let i = 1; i <= 6 && b.age > (i - 1) * 0.025; i++) {
        const next = trajectory(b, b.age - i * 0.025);
        line(
          put,
          last.x,
          last.y,
          last.z,
          next.x,
          next.y,
          next.z,
          (7 - i) * 0.052,
          b.echo ? 0xe9a7ff : 0x92ffeb,
        );
        last = next;
      }
    } else {
      const victim = b.target === me() ? player : mate;
      const n = Math.max(
        0.01,
        Math.hypot(b.x - victim.x, b.y - victim.y - 2, b.z - victim.z),
      );
      line(
        put,
        b.x,
        b.y,
        b.z,
        b.x + ((b.x - victim.x) * 3) / n,
        b.y + ((b.y - victim.y - 2) * 3) / n,
        b.z + ((b.z - victim.z) * 3) / n,
        0.27,
        0xff8d3d,
      );
      put(2, b.x, b.y, b.z, 1.6, 2.2, 1.6, 0xff491c, 1, t * 3, t);
      put(4, b.x, b.y, b.z, 2.5, 2.5, 1, 0xffd177, 1, t * 2, t);
    }
  }
  contacts = contacts.filter((c) => t - c.at < 0.34);
  for (const c of contacts) {
    const age = (t - c.at) / 0.34;
    if (c.kind === "compress") {
      const q = Math.min(1, (t - c.at) / squeezeTime);
      if (q < 1)
        payload(
          put,
          { ...c, kind: c.material },
          t,
          1 - 0.72 * q,
          1 - 0.85 * q * q,
        );
      continue;
    }
    const size = 1 + Math.min(10, c.r) * (1 - (1 - age) ** 3);
    put(4, c.x, c.y, c.z, size, size, 1, c.color, 1, 0.6, t);
    if (!reduced && age < 0.4)
      put(2, c.x, c.y, c.z, 4 * (1 - age), 2, 4 * (1 - age), 0xffedcf, 1);
  }
  if (run.ward > run.time)
    put(4, player.x, player.y + 2, player.z, 6, 6, 2, 0x8affee, 1, 1, t);
}
function avatar(put, body, col) {
  const { x, z, y: altitude } = body;
  const { bank, lean, stretch, wing, kick } = body.pose;
  const h = altitude + 1.7 * stretch + Math.sin(t * 3 + x) * 0.12;
  const headX = x + bank * 0.86,
    headZ = z + lean * 0.86;
  if (wing > 0.02) {
    for (const side of [-1, 1]) {
      const flap = reduced ? 0 : Math.sin(t * 5) * 0.62;
      const elbow = [
        x + side * 3 * wing - bank,
        h + 1 + wing * (1 + flap + side * bank),
        z + wing - lean,
      ];
      const tip = [
        x + side * 5.3 * wing - bank * 1.8,
        h + 1 + wing * (-0.4 + flap * 0.58 + side * bank + kick),
        z + 2 * wing - lean * 2,
      ];
      line(put, x, h + 1, z, ...elbow, 0.36 * wing, col);
      line(put, ...elbow, ...tip, 0.2 * wing, col);
    }
  }
  const width = 2.1 / Math.sqrt(stretch);
  put(
    1,
    x,
    h,
    z,
    width,
    3 * stretch,
    width,
    0x261629,
    0,
    lean * 0.35,
    0,
    -bank * 0.35,
  );
  put(2, headX, h + 1.55 * stretch, headZ, 1.5, 1.75, 1.5, col, 0.8);
  for (const side of [-1, 1]) {
    put(
      1,
      headX + side * 0.74,
      h + 2.1 * stretch,
      headZ,
      0.64,
      2,
      0.64,
      0x27172e,
      0,
      lean * 0.24,
      0,
      -side * 0.48 - bank * 0.35,
    );
    put(
      2,
      x + side * (1.24 + kick * 0.6),
      h + 0.36 + kick,
      z,
      0.48,
      0.78,
      0.48,
      col,
      1,
    );
  }
  put(4, x, 0.21, z, 3.5, 3.5, 1, col, 0.8, Math.PI / 2);
}
function line(put, x, y, z, X, Y, Z, width, col) {
  const dx = X - x,
    dy = Y - y,
    dz = Z - z,
    len = Math.hypot(dx, dy, dz);
  if (!len) return;
  put(
    0,
    (x + X) / 2,
    (y + Y) / 2,
    (z + Z) / 2,
    width,
    len,
    width,
    col,
    1,
    Math.atan2(dz, dy),
    0,
    -Math.asin(dx / len),
  );
}
function magic(put, b) {
  const { shape, x, y, z, r, col } = b,
    p = b.age / b.life,
    fade = 1 - p,
    reach = r * (0.17 + 0.83 * Math.sqrt(p)),
    s = Math.sin,
    a = Math.cos;
  const ring = (rad, height, tilt = Math.PI / 2, angle = 0) =>
    put(
      4,
      x,
      height,
      z,
      rad * 2,
      rad * 2,
      Math.max(0.12, fade),
      col,
      0.98,
      tilt,
      angle,
    );
  const spike = (angle, dist, height, width, tilt = 0) =>
    put(
      1,
      x + a(angle) * dist,
      height / 2,
      z + s(angle) * dist,
      width,
      height,
      width,
      col,
      0.95,
      tilt,
      angle,
    );
  ring(reach, 0.22);
  switch (shape) {
    case "beam":
    case "thread":
    case "arc": {
      let xx = b.ox,
        yy = 3,
        zz = b.oz;
      const n = shape === "beam" ? 1 : shape === "thread" ? 12 : 7;
      for (let i = 1; i <= n; i++) {
        const k = i / n,
          j = i === n ? 0 : s(i * 17 + p * 11) * (shape === "arc" ? 2.8 : 0.7),
          X = b.ox + (x - b.ox) * k + j,
          Z = b.oz + (z - b.oz) * k - j,
          Y = 3 + (y - 3) * k + Math.abs(j);
        line(
          put,
          xx,
          yy,
          zz,
          X,
          Y,
          Z,
          (shape === "beam" ? 0.8 : 0.36) * fade + 0.06,
          col,
        );
        xx = X;
        yy = Y;
        zz = Z;
      }
      break;
    }
    case "slam":
    case "mine":
    case "rubble":
    case "push":
      for (let i = 0; i < (shape === "mine" ? 16 : 8); i++) {
        const an = (i * tau) / (shape === "mine" ? 16 : 8);
        spike(
          an,
          reach,
          fade * (shape === "slam" ? 11 : 5) + 0.1,
          2 * fade + 0.1,
          0.52,
        );
        if (shape === "slam")
          line(
            put,
            x,
            0.18,
            z,
            x + a(an) * reach,
            0.24,
            z + s(an) * reach,
            0.28,
            col,
          );
      }
      if (shape === "mine")
        put(2, x, 2 + fade * 4, z, fade * 8, fade * 8, fade * 8, col, 1);
      if (shape === "push") ring(reach * 0.8, 1 + 4 * p);
      break;
    case "lift":
    case "reeds":
    case "rain":
    case "stars": {
      const n = { lift: 5, reeds: 12, rain: 16, stars: 3 }[shape];
      for (let i = 0; i < n; i++) {
        const an = i * 2.4,
          dist = ((i + 1) / n) * r * 0.68,
          h =
            shape === "rain"
              ? 22 * fade
              : shape === "stars"
                ? 12 + 6 * s(p * 6 + i)
                : 1 + 13 * p;
        put(
          shape === "stars" ? 2 : 1,
          x + a(an) * dist,
          h,
          z + s(an) * dist,
          shape === "stars" ? 3 : 1.6,
          shape === "lift" ? 11 : 5,
          2,
          col,
          1,
          shape === "rain" ? Math.PI : 0,
          t + i,
        );
      }
      if (shape === "lift") ring(reach * 0.48, 1 + 16 * p);
      break;
    }
    case "cross":
    case "corner":
    case "brand":
    case "prism":
    case "cage": {
      const n = { cross: 4, corner: 2, brand: 3, prism: 3, cage: 8 }[shape];
      for (let i = 0; i < n; i++) {
        const an = shape === "corner" ? (i * Math.PI) / 2 : (i * tau) / n,
          X = x + a(an) * reach,
          Z = z + s(an) * reach;
        line(
          put,
          X,
          0.25,
          Z,
          shape === "cross" ? x - a(an) * reach : shape === "cage" ? X : x,
          shape === "cross" ? 0.4 : fade * 12 + 0.4,
          shape === "cross" ? z - s(an) * reach : shape === "cage" ? Z : z,
          0.34 + fade * 0.42,
          col,
        );
      }
      if (shape === "cage") ring(reach, fade * 12 + 0.4);
      break;
    }
    case "well":
    case "vortex":
    case "hour":
    case "halo":
    case "heart":
    case "tide":
      for (let i = 0; i < 4; i++) {
        const q = (p + i / 4) % 1;
        ring(
          (shape === "hour"
            ? Math.abs(q - 0.5) * 2 + 0.12
            : shape === "vortex"
              ? 1 - q
              : q + 0.18) *
            r *
            0.72,
          shape === "tide" ? 1 + s(q * Math.PI) * 5 : q * 10,
          shape === "heart" ? q * 3 : shape === "halo" ? 1.05 : Math.PI / 2,
          q * 2,
        );
      }
      if (shape === "heart")
        put(2, x, 4, z, 6 * fade, 7 * fade, 6 * fade, col, 1, 0, t);
      break;
    default: {
      const sweep =
        { hook: 2.5, ram: 0.3, moon: 3.6, fan: 1.6, feather: 0.8 }[shape] || 2;
      for (let i = 0; i < 10; i++) {
        const an =
            camera.yaw +
            Math.PI +
            (i / 9 - 0.5) * sweep +
            p * (shape === "hook" ? 2 : 0.2),
          dist = reach * (shape === "ram" ? 1.4 : 1);
        line(
          put,
          x + a(an) * dist * 0.55,
          shape === "feather" ? 8 * fade : 1 + i * 0.16,
          z + s(an) * dist * 0.55,
          x + a(an) * dist,
          shape === "moon" ? 4 + 3 * s((i / 9) * Math.PI) : 2 + i * 0.3,
          z + s(an) * dist,
          0.45 * fade + 0.13,
          col,
        );
      }
      break;
    }
  }
  if (b.fusion) {
    const high = 8 + 12 * p;
    put(2, x, high, z, 8 * fade + 1, 8 * fade + 1, 8 * fade + 1, 0x170b24);
    for (let i = 0; i < 3; i++)
      put(
        4,
        x,
        high,
        z,
        14 + i * 2,
        14 + i * 2,
        2,
        i === 1 ? 0xffa347 : 0xb5ffed,
        1,
        i * 0.85,
        t * 2,
      );
    for (let i = 0; i < 12; i++) {
      const an = (i * tau) / 12;
      line(
        put,
        x,
        high,
        z,
        x + Math.cos(an) * reach,
        0.35,
        z + Math.sin(an) * reach,
        0.45 * fade + 0.1,
        0xffd28d,
      );
    }
  }
  if (b.combo) {
    ring(reach * 1.2, 3 + p * 5, 1.06, p * 3);
    ring(reach * 0.8, 4 + p * 9, 0.73, -p * 2);
    for (let i = 0; i < 8; i++)
      spike((i * tau) / 8, reach * 0.7, fade * 19 + 0.25, 2.3);
  }
}
function keeper(put, boss = null, pose = 1) {
  const a = camera.yaw,
    c = Math.cos(a),
    s = Math.sin(a),
    x = boss ? 0 : innerWidth < 650 ? 4 : 12,
    y = (boss ? boss.y : 20) + Math.sin(t * 1.6) * 0.65;
  function piece(mesh, dx, dy, dz, w, h, d, col, glow = 0, roll = 0) {
    put(
      mesh,
      (boss?.x || 0) + (x + dx) * c + dz * s,
      y + dy * pose,
      (boss?.z || 0) + dz * c - (x + dx) * s,
      w / Math.sqrt(pose),
      h * pose,
      d,
      col,
      glow,
      0,
      a,
      roll,
    );
  }
  piece(4, 0, 2, -4, 21, 21, 5, 0xffac57, 1);
  piece(4, 0, 2, -4, 19, 19, 3, 0xe96655, 0.75);
  piece(2, 0, -3, 0, 9, 19, 7, 0x24152e);
  piece(2, 0, 2, 1, 8, 9, 6, 0x431e3c);
  piece(2, 0, 1, 4, 4.8, 6, 1.8, 0xf0ccb0);
  piece(2, 0, -3, 4, 1.3, 3, 1, 0xff6c38, 1);
  for (const side of [-1, 1]) {
    piece(2, side * 0.89, 1.8, 4.9, 1.6, 0.45, 0.5, 0xff5724, 1, side * 0.25);
    piece(1, side * 2.35, 6, 1, 2.3, 7, 2, 0x2b152d, 0, -side * 0.38);
    for (let j = 0; j < 5; j++) {
      piece(
        2,
        side * (4 + j * 1.4),
        1 - j * 0.45 + Math.sin(t * 1.7 + j * 0.4),
        -1,
        2.3,
        10 - j * 0.54,
        3,
        0x341830,
        0,
        -side * (0.54 + j * 0.09),
      );
      piece(
        2,
        side * (4 + j * 1.4),
        1 - j * 0.45 + Math.sin(t * 1.7 + j * 0.4),
        0.6,
        0.32,
        6 - j * 0.4,
        0.6,
        0xff7451,
        1,
        -side * (0.54 + j * 0.09),
      );
    }
  }
  for (let j = 0; j < 12; j++) {
    const q = (j * tau) / 12 + t * 0.16;
    piece(
      2,
      Math.cos(q) * 11,
      2 + Math.sin(q) * 11,
      -4,
      0.5,
      1.5,
      0.5,
      0xffc380,
      1,
      q - Math.PI / 2,
    );
  }
}
function draw(put) {
  const falling = summons.find((s) => s.p.sealed && s.path.index === 2);
  const field =
    seal.phase === "rock"
      ? { p: point(), m: seal.m, fade: 1 }
      : remoteCharge?.path.index === 2 && t - remoteCharge.last < 0.9
        ? { p: remoteCharge.p, m: remoteCharge.motion, fade: 1 }
        : falling
          ? {
              p: falling.p,
              m: falling.p.motion,
              fade: limit(1 - (t - falling.at) / falling.path.flight, 0, 1),
            }
          : null;
  city.draw(
    put,
    cutaway,
    (b, draw) => {
      if (b.kind === "grass") return false;
      const lift = lifts.get(b.id);
      if (!lift) {
        if (b.monument || !field || dist(b, field.p) > 10) return false;
        const k = field.m.lift * field.fade,
          angle = field.m.roll * 0.8 * field.fade,
          origin = field.p,
          dx = b.x - origin.x,
          dz = b.z - origin.z;
        const x = origin.x + dx * Math.cos(angle) - dz * Math.sin(angle),
          z = origin.z + dz * Math.cos(angle) + dx * Math.sin(angle);
        if (meadow) {
          scenery(
            (mesh, X, Y, Z, ...args) =>
              draw(mesh, X + x - b.x, Y + k * 8, Z + z - b.z, ...args),
            b,
            city.hp(b),
            t,
            0,
          );
          return true;
        }
        architecture(
          (mesh, X, Y, Z, sx, sy, sz, col, glow, rx = 0, ry = 0, rz = 0) =>
            draw(
              mesh,
              X + x - b.x,
              Y + k * 8,
              Z + z - b.z,
              sx,
              sy,
              sz,
              col,
              glow,
              rx,
              ry,
              rz,
            ),
          b,
          true,
          city.hp(b),
        );
        return true;
      }
      const u = limit((t - lift.at) / 1.72, 0, 1),
        k = u * u,
        core = lift.core;
      const dx = b.x - core.x,
        dz = b.z - core.z,
        a = k * 1.55;
      const x = core.x + (dx * Math.cos(a) - dz * Math.sin(a)) * (1 - k),
        z = core.z + (dx * Math.sin(a) + dz * Math.cos(a)) * (1 - k);
      const scale = 1 - 0.92 * k;
      architecture(
        (mesh, X, Y, Z, sx, sy, sz, col, glow, rx = 0, ry = 0, rz = 0) => {
          draw(
            mesh,
            x + (X - b.x) * scale,
            Y * scale + coreHeight(core) * k,
            z + (Z - b.z) * scale,
            sx * scale,
            sy * scale,
            sz * scale,
            col,
            glow,
            rx,
            ry + a,
            rz + u * 0.35,
          );
        },
        b,
        true,
        city.hp(b),
      );
      return true;
    },
    t,
  );
  if (screen === "home" || screen === "lobby") keeper(put);
  if (screen === "play") {
    for (const o of city.beacons) {
      if (!city.hp(o) || distanceTo(o) > 175) continue;
      const y = coreHeight(o),
        armed = charges.has(o.id),
        col = armed ? 0xff668f : reactions[o.monument].color;
      put(
        2,
        o.x,
        y,
        o.z,
        armed ? 12 : 8,
        armed ? 14 : 9,
        armed ? 12 : 8,
        col,
        1,
        0,
        t,
      );
      // Each core gives a glimpse of its behavior before the pilots commit.
      if (!armed && !reacting.has(o.id)) {
        for (let i = 0; i < 3; i++) {
          const phase = t * 0.85 + (i * tau) / 3;
          if (o.monument === "Eclipse Orrery") {
            put(
              2,
              o.x + Math.cos(phase) * 10,
              y + Math.sin(phase) * 3,
              o.z + Math.sin(phase) * 8,
              2,
              2,
              2,
              col,
              0.95,
            );
          } else if (o.monument === "Choir Gate") {
            const pulse = Math.max(0, Math.cos(phase * 2)) ** 7;
            put(
              2,
              o.x + (i - 1) * 5,
              y + 8,
              o.z,
              1 + pulse,
              2 + pulse * 4,
              1 + pulse,
              col,
              1,
            );
          } else {
            const rise = (t * 0.55 + i / 3) % 1;
            put(
              1,
              o.x + Math.cos(i * 2) * 7,
              y + rise * 12,
              o.z + Math.sin(i * 2) * 7,
              1.6 * (1 - rise),
              3,
              1.6 * (1 - rise),
              col,
              1,
            );
          }
        }
      }
      if (armed && role) {
        const charge = charges.get(o.id),
          sx = charge.sideX,
          sz = charge.sideZ;
        const entryX = o.x - sx * 25,
          entryZ = o.z - sz * 25;
        put(
          4,
          entryX,
          y,
          entryZ,
          12,
          12,
          3,
          0xffd17b,
          1,
          0,
          Math.atan2(sx, sz),
        );
        for (let k = 0; k < 3; k++) {
          const d = 11 + ((k * 4 + t * 8) % 12);
          put(2, o.x - sx * d, y, o.z - sz * d, 0.85, 0.85, 0.85, 0xffedb3, 1);
        }
      }
      for (let j = 0; j < 2; j++)
        put(
          4,
          o.x,
          y,
          o.z,
          2 * coreRadius,
          2 * coreRadius,
          2,
          col,
          0.95,
          1 + j * 0.8,
          t * (j ? -0.85 : 0.75),
        );
    }
    fractures = fractures.filter((f) => t - f.at < f.life);
    for (const f of fractures) {
      const age = t - f.at;
      if (f.stage !== "prime") {
        drawReaction(put, line, f, age);
        continue;
      }
      const span = 4 + 15 * Math.min(1, age * 2.6);
      for (let i = 0; i < 3; i++)
        put(
          4,
          f.o.x,
          coreHeight(f.o),
          f.o.z,
          span,
          span,
          2,
          i === 1 ? 0xffcc71 : reactions[f.o.monument].color,
          1,
          i * 0.85 + age,
          i + age,
        );
    }
  }
  for (const { o, at } of collapses) {
    if (o.kind) {
      const age = (t - at) / (o.kind === "peak" ? 1.3 : 0.75);
      if (age >= 1) continue;
      const k = age * age;
      scenery(
        (mesh, x, y, z, sx, sy, sz, col, glow, rx = 0, ry = 0, rz = 0) => {
          put(
            mesh,
            x + (x - o.x) * k * 0.4,
            y * (1 - k),
            z + (z - o.z) * k * 0.4,
            sx * (1 - k * 0.3),
            sy * (1 - k),
            sz,
            col,
            glow,
            rx,
            ry,
            rz + Math.sin(x + z) * k * 0.43,
          );
        },
        o,
        o.max,
        t,
        0,
      );
      continue;
    }
    const f = limit((t - at) / 2, 0, 1),
      a = f * f * 0.8;
    architecture(
      (mesh, x, y, z, sx, sy, sz, col, glow, rx = 0, ry = 0, rz = 0) => {
        put(
          mesh,
          x + y * Math.sin(a),
          Math.max(-15, y * Math.cos(a) - o.body * f * f * 0.8),
          z,
          sx,
          sy,
          sz,
          col,
          glow,
          rx,
          ry,
          rz - a,
        );
      },
      o,
      false,
      1,
    );
  }
  collapses = collapses.filter((c) => t - c.at < 2);
  if (screen === "play" && destination && city.hp(destination) > 0) {
    const o = destination;
    put(4, o.x, o.h + 5 + Math.sin(t * 2), o.z, 9, 9, 3, 0xffd89b, 1, 1.1, t);
  }
  wakes = wakes.filter((w) => t - w.at < 0.82);
  for (const w of wakes) {
    const age = t - w.at,
      head = Math.min(age, burstDuration) * burstSpeed,
      tail = burstSpeed * burstDuration * limit((age - 0.19) / 0.63, 0, 1),
      fade = 1 - limit((age - 0.19) / 0.63, 0, 1);
    for (let lane = -1; lane <= 1; lane++) {
      let x0, y0, z0;
      for (let j = 0; j <= 8; j++) {
        const q = j / 8,
          dist = tail + (head - tail) * q;
        const width = lane * (0.6 + Math.sin(q * Math.PI) * 1.05);
        const x = w.x + w.dx * dist - w.dz * width,
          z = w.z + w.dz * dist + w.dx * width;
        const y = w.y + lane * 0.38 + Math.sin(q * Math.PI * 2 + lane) * 0.24;
        if (j)
          line(
            put,
            x0,
            y0,
            z0,
            x,
            y,
            z,
            (lane ? 0.34 : 0.55) * fade * (0.22 + 0.78 * q),
            lane ? w.col : 0xfff3d6,
          );
        x0 = x;
        y0 = y;
        z0 = z;
      }
    }
  }
  avatar(put, player, 0x98fff0);
  if (role) avatar(put, mate, 0xffb459);
  if (screen === "play") drawHunt(put);
  for (const b of blasts) {
    magic(put, b);
    if (b.spectacular) eruption(put, line, b, t, reduced);
  }
  for (const d of debris) {
    const size = d.s * Math.min(1, d.life * 4);
    put(
      2,
      d.x,
      d.y,
      d.z,
      size,
      size * 2,
      size,
      d.col,
      0.65,
      t * d.spin,
      t + d.spin,
    );
  }
  for (let i = 0; i < 55; i++) {
    const a = i * 2.399,
      r = 9 + (i % 16) * 2.2;
    put(
      2,
      camera.x + Math.cos(a) * r,
      1 + ((i * 0.77 + t * 0.75) % 13),
      camera.z + Math.sin(a) * r,
      0.1,
      0.24,
      0.1,
      i % 3 ? 0xffb075 : 0x93eff2,
      0.95,
    );
  }
}
function frame(now) {
  const dt = Math.min(0.12, (now - previous) / 1000);
  previous = now;
  t += dt;
  updateWeave(now, dt);
  coach.update();
  while (pendingFx.length && pendingFx[0].at <= t) {
    const { kind, p, r, from } = pendingFx.shift();
    playBurst(kind, p, r, from);
  }
  camera.shake *= Math.exp(-dt * 7);
  heat = Math.max(0, heat - dt * 0.13);
  if (screen === "play") {
    if (["fight", "free"].includes(run.phase) && (role || !$("book").open)) {
      move(dt);
      tickBreaks();
      simulate(dt);
    }
    music.tick(Math.max(heat, Math.min(0.95, run.units.length / 7)));
  } else if (screen === "home" && !reduced) camera.yaw += dt * 0.06;
  city.around(camera.x, camera.z);
  for (const b of blasts) b.age += dt;
  blasts = blasts.filter((b) => b.age < b.life);
  for (const d of debris) {
    d.life -= dt;
    d.x += d.vx * dt;
    d.z += d.vz * dt;
    d.vy -= 19 * dt;
    d.y += d.vy * dt;
    if (d.y < 0.2) {
      d.y = 0.2;
      d.vy = Math.abs(d.vy) * 0.28;
    }
  }
  debris = debris.filter((d) => d.life > 0);
  player.pose = pilotPose(player, dt, t, reduced);
  if (role) mate.pose = pilotPose(mate, dt, t, reduced);
  gpu.render(camera, t, draw);
  if (screen === "play" && !$("hud").hidden) markers();
  if (screen === "play" && t - lastHud > 0.14) {
    lastHud = t;
    huntHUD();
    if (!destination || (!city.hp(destination) && t >= courseDelay))
      chooseCourse();
    const goal = destination,
      dist = goal ? distanceTo(goal) : Infinity;
    const bearing = goal
      ? Math.atan2(goal.x - player.x, player.z - goal.z) + camera.yaw
      : 0;
    const arrow = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][
      ((Math.round(bearing / (Math.PI / 4)) % 8) + 8) % 8
    ];
    $("beacon").textContent = goal
      ? arrow + " " + goal.monument + " · " + Math.round(dist) + " m"
      : "Horizon clear";
    $("integrity").textContent = goal
      ? city.hp(goal) === 0
        ? "LANDMARK COLLAPSED"
        : Math.round((city.hp(goal) / goal.max) * 100) +
          "% core · " +
          (flying
            ? (cruising ? "Cruising" : "Airborne") +
              " · " +
              Math.round(player.y) +
              " m high · " +
              (((Math.round((-camera.yaw * 180) / Math.PI) % 360) + 360) %
                360) +
              "°"
            : "Grounded")
      : "";
    const charge = goal && charges.get(goal.id);
    $("duocore").textContent =
      (role || flying) && goal && city.hp(goal) > 0
        ? charge
          ? "CORE CRACKED · " +
            Math.max(0, linkSeconds - t + charge.at).toFixed(1) +
            "s · " +
            (charge.who === role
              ? "Partner strikes next"
              : "Gold ring → dash into core")
          : (role ? "Cross-dash · core altitude " : "Dash through core at ") +
            Math.round(coreHeight(goal) - 1.8) +
            " m"
        : "";
    $("fly").textContent = flying ? "Land · F" : "Fly · F";
    $("strike").disabled = !goal || dist > 55 || city.hp(goal) <= 0;
    if (t > lastTip) $("impact").textContent = "";
  }
  requestAnimationFrame(frame);
}
const entrances = [
  ...document.querySelectorAll("#solo,#coop,#lesson,#sandbox"),
];
entrances.forEach((b) => (b.disabled = true));
try {
  gpu = await renderer(world, () => {
    ready = false;
    $("load").textContent = "Graphics connection lost. Reload to return.";
  });
  camera.zoom = 45;
  camera.lift = 11;
  ready = true;
  entrances.forEach((b) => (b.disabled = false));
  $("load").textContent = "Mouse, touch or camera · no account required";
  requestAnimationFrame(frame);
  const code = new URLSearchParams(location.search).get("room");
  if (code) {
    lobby();
    $("code").value = code.toUpperCase();
  } else enableMedia();
} catch (err) {
  $("load").textContent = err.message;
  console.error(err);
}
