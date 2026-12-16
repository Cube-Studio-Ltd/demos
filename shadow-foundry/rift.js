import { openStage, Chimes, Wings, paintHands } from "./stage.js?v=rift";
import { book, byId, HandSigns } from "./signs.mjs";
import { arts, recipes, linkWindow } from "./arts.mjs";
import { HandCombat } from "./combat.mjs";
import { drawArt } from "./art-fx.mjs";
const $ = (id) => document.getElementById(id),
  canvas = $("arena"),
  ctx = canvas.getContext("2d");
let combat = new HandCombat(),
  artEffects = [];
const slots = { Q: "punch-up", R: "punch-down" };
const demoCtx = $("artDemo").getContext("2d");
let demoStart = 0;
const echoSigns = [
  ["one", "peace", "three"],
  ["pinch", "palm", "horns"],
  ["two", "four", "love"],
  ["pinky", "thumb-up", "thumb-down"],
];
function verse() {
  return echoSigns[Math.min(game.score, echoSigns.length - 1)];
}
function showArt(id, x, y, combo) {
  const art = arts.get(id);
  artEffects.push({ id, x, y, combo, born: t });
  if (artEffects.length > 40) artEffects.shift();
  sound.tone(
    art.pitch,
    0.38,
    0,
    0.28,
    id.startsWith("punch") ? "triangle" : "sine",
  );
  sound.tone(art.pitch * (id === "punch-down" ? 0.5 : 1.5), 0.5, 0.08, 0.22);
  if (combo) {
    sound.phoenix(1);
    stage.fx = [x, y, 0];
    burst(combo === "slam" ? "impact" : "hit", x, y, art.color);
  }
}
function useArt(id) {
  if (scene !== "fight") return;
  if (trial.id === "echo") {
    if (game.echo.playing) return;
    const note = verse().indexOf(id);
    showArt(id, aim.x, aim.y);
    if (note >= 0) answer(syllables[note]);
    else
      notice(
        "Echo this verse with " +
          verse()
            .map((i) => byId.get(i).name)
            .join(", ") +
          ".",
      );
    return;
  }
  const report = combat.cast(
    id,
    game,
    trial.id,
    { ...aim },
    w / h,
    strike,
    showArt,
  );
  const follow = recipes.find((r) => r.first === id);
  shout(report.message);
  if (report.combo)
    notice(
      report.combo.name +
        " · " +
        combat.combos +
        " combo" +
        (combat.combos === 1 ? "" : "s") +
        " landed",
    );
  else if (follow && !report.blocked)
    notice(
      follow.hint +
        " · " +
        byId.get(follow.last).name +
        " within " +
        linkWindow +
        "s",
    );
  if (scene === "fight") hud();
}
for (const key of ["Q", "R"]) {
  $("slot" + key).onclick = () => useArt(slots[key]);
  $("equip" + key).onclick = () => {
    slots[key] = selectedSign.id;
    $("slot" + key).textContent = arts.get(selectedSign.id).name + " · " + key;
    $("lessonResult").textContent = "Equipped on " + key;
  };
}
for (const r of recipes) {
  const li = document.createElement("li");
  li.textContent =
    byId.get(r.first).name + " → " + byId.get(r.last).name + " · " + r.name;
  $("recipes").append(li);
}
const sound = new Chimes(),
  wings = new Wings(),
  tau = Math.PI * 2;
const trials = [
  {
    id: "ninja",
    name: "Moonblade Dojo",
    icon: "☾",
    description: "Cut through twelve ink spirits before they escape.",
    guide:
      "Aim and click to slash. A fast drag can cut through several spirits.",
    goal: 12,
  },
  {
    id: "echo",
    name: "Echo Shrine",
    icon: "♬",
    description: "Listen to the shrine. Answer its spell melody from memory.",
    guide:
      "Watch and listen, then repeat the spell sequence with buttons, keys or voice.",
    goal: 4,
  },
  {
    id: "mirror",
    name: "Mirror Sovereign",
    icon: "◈",
    description: "Duel a masked giant. Reflect its bolts to break its guard.",
    guide:
      "Cast Ward as the bolt enters the gold ring, then slash the exposed mask.",
    goal: 10,
  },
  {
    id: "stars",
    name: "Starfall Weaver",
    icon: "✧",
    description:
      "Bind three living constellations before their stars burn out.",
    guide:
      "Strike the numbered stars in order. Each finished constellation buys time.",
    goal: 3,
  },
];
const colors = ["#ffb15e", "#65f6dc", "#f5a6ff", "#83adff"];
let scene = "menu",
  trial,
  game,
  render,
  t = 0,
  previous = performance.now(),
  focusId = 0,
  handEpoch = 0,
  recognition;
let w = 1,
  h = 1,
  unit = 1,
  particles = [],
  events = [],
  tipTime = 0,
  messageTime = 0,
  down = false,
  dragX = 0,
  dragY = 0;
const aim = { x: 0.5, y: 0.5 };
const stage = {
  b: [0, 0, 0, 0],
  g: [0, 0],
  owner: 0,
  n: 0,
  players: 0,
  fx: [0.5, 0.5, 9],
  pulse: [9, 9],
  rite: { phase: 0, power: 0, age: 0, held: 0 },
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const random = (a, b) => a + Math.random() * (b - a);
function notice(text) {
  $("msg").textContent = text;
  messageTime = t + 4;
}
function shout(text) {
  $("call").textContent = text;
  tipTime = t + 1.6;
}
function resize() {
  w = innerWidth;
  h = innerHeight;
  unit = Math.min(w, h);
  const d = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(w * d);
  canvas.height = Math.round(h * d);
  ctx.setTransform(d, 0, 0, d, 0, 0);
}
resize();
addEventListener("resize", resize);
function burst(kind, x, y, color = colors[0]) {
  const life = kind === "nova" ? 1.3 : kind === "ward" ? 0.85 : 0.55;
  events.push({ kind, x, y, color, age: 0, life, angle: random(-0.9, -0.25) });
  const count = kind === "nova" ? 85 : kind === "slash" ? 18 : 35;
  for (let i = 0; i < count; i++) {
    const a = random(0, tau),
      v = random(0.035, kind === "nova" ? 0.55 : 0.25),
      duration = random(0.25, life);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      age: 0,
      life: duration,
      color: i % 5 === 0 ? "#fff9cf" : color,
    });
  }
  if (particles.length > 520) particles.splice(0, particles.length - 520);
  stage.fx = [x, y, 0];
}
function soundFx(k) {
  if (k === "nova") {
    sound.phoenix(1);
    return;
  }
  if (k === "ward") {
    sound.readySpell();
    return;
  }
  if (k === "hit") {
    sound.tone(98, 0.25, 0, 0.55, "triangle");
    sound.tone(65, 0.34, 0.04, 0.32);
    return;
  }
  sound.tone(440, 0.1, 0, 0.28, "sawtooth");
  sound.tone(880, 0.19, 0.045, 0.2, "triangle");
}
function make(x, y, life, rank = 0) {
  return {
    id: ++game.serial,
    x,
    y,
    bx: x,
    by: y,
    age: 0,
    life,
    rank,
    phase: random(0, tau),
  };
}
function stars() {
  game.nodes = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + game.score * 0.72 + 0.28;
    game.nodes.push(
      make(0.5 + Math.cos(a) * 0.24, 0.46 + Math.sin(a) * 0.17, 99, i + 1),
    );
  }
  game.rank = 1;
  game.path = [];
  focusId = game.nodes[0].id;
}
function begin(o) {
  stopInput();
  combat = new HandCombat();
  artEffects = [];
  trial = o;
  game = {
    hp: 4,
    score: 0,
    energy: 2,
    elapsed: 0,
    next: 0,
    serial: 0,
    nodes: [],
    rank: 1,
    path: [],
    limit: 26,
    cycle: 0,
    exposed: 0,
    ward: 0,
    wardCd: 0,
    slashCd: 0,
    chain: 0,
    lastHit: -9,
    reflections: 0,
  };
  events = [];
  particles = [];
  stage.fx[2] = 9;
  stage.owner = o.id === "stars" ? 1 : o.id === "mirror" ? 0.55 : 0;
  if (o.id === "echo") melody();
  if (o.id === "stars") stars();
  if (o.id === "mirror") game.nodes = [make(0.51, 0.39, 99)];
  aim.x = 0.5;
  aim.y = 0.47;
  scene = "fight";
  $("menu").hidden = $("panel").hidden = true;
  $("hud").hidden = $("pause").hidden = false;
  $("title").textContent = o.name;
  $("guide").textContent =
    o.guide + (o.id === "echo" ? "" : " · Arrow keys select a target.");
  $("msg").textContent = "";
  shout(o.id === "echo" ? "Listen to the shrine" : o.name);
  sound.start();
  sound.tone(260, 0.6);
  hud();
}
function hud() {
  const g = game;
  $("hearts").textContent = "◆".repeat(g.hp) + "◇".repeat(4 - g.hp);
  $("objective").textContent =
    trial.id === "echo"
      ? g.score +
        " / 4 melodies · " +
        (g.echo.playing
          ? "Listen"
          : "Your turn " + (g.echo.index + 1) + " / " + g.echo.notes.length)
      : trial.id === "mirror"
        ? "Mask integrity " +
          (trial.goal - g.score) +
          " / " +
          trial.goal +
          (g.exposed > 0
            ? " · EXPOSED"
            : g.cycle > 2.4
              ? " · WARD NOW"
              : " · charging")
        : trial.id === "stars"
          ? g.score +
            " / 3 patterns · " +
            Math.ceil(Math.max(0, g.limit - g.elapsed)) +
            " s"
          : g.score + " / 12 spirits · combo ×" + g.chain;
  $("ward").disabled = g.wardCd > 0;
  $("ward").textContent =
    g.wardCd > 0 ? "Ward " + g.wardCd.toFixed(1) + "s" : "Ward · W";
  $("nova").disabled = g.energy < 3;
  $("nova").textContent =
    g.energy >= 3 ? "Nova ready · E" : "Nova " + g.energy + "/3";
  if (trial.id === "echo") {
    for (const id of ["blade", "ward", "nova"]) $(id).disabled = g.echo.playing;
    $("ward").textContent = "Ward · W";
    $("nova").textContent = "Nova · E";
  } else $("blade").disabled = false;
}
function end(win) {
  scene = "result";
  stopInput();
  $("hud").hidden = $("pause").hidden = true;
  $("panel").hidden = false;
  $("eyebrow").textContent = trial.name;
  $("headline").textContent = win ? "Rift sealed." : "The rift holds.";
  $("report").textContent =
    game.score +
    " / " +
    trial.goal +
    " " +
    {
      echo: "melodies answered",
      ninja: "spirits banished",
      stars: "patterns sealed",
      mirror: "mask integrity removed",
    }[trial.id] +
    " · " +
    Math.ceil(game.elapsed) +
    " seconds. " +
    (win ? "" : "Try again with a fresh spell charge.");
  if (combat.combos)
    $("report").textContent +=
      " · " +
      combat.combos +
      " hand-art combo" +
      (combat.combos === 1 ? "" : "s");
  $("primary").textContent = "Play again";
  if (win) sound.finale();
  else sound.tone(98, 0.9);
}
function damage() {
  if (scene !== "fight") return;
  if (combat.barrier > game.elapsed) {
    combat.barrier = 0;
    showArt("love", 0.5, 0.66);
    shout("Heart Pact absorbed the hit");
    return;
  }
  game.hp--;
  game.chain = 0;
  burst("hurt", 0.5, 0.66, "#ff777e");
  soundFx("hit");
  if (!game.hp) end(false);
}
function reward() {
  game.energy = Math.min(3, game.energy + 1);
  game.chain = game.elapsed - game.lastHit < 2.5 ? game.chain + 1 : 1;
  game.lastHit = game.elapsed;
  sound.tone(320 + game.chain * 55, 0.23, 0, 0.28);
}
function strike(node, power = 1) {
  if (scene !== "fight" || !node) return;
  if (trial.id === "mirror") {
    if (game.exposed <= 0) {
      shout("Mask sealed · reflect its bolt");
      return;
    }
    game.score = Math.min(trial.goal, game.score + power);
    burst("hit", node.x, node.y, colors[2]);
    reward();
  } else if (trial.id === "stars") {
    if (node.rank !== game.rank) {
      game.limit -= 1;
      shout("Find star " + game.rank);
      return;
    }
    burst("hit", node.x, node.y, colors[1]);
    game.path.push([node.x, node.y]);
    game.rank++;
    reward();
    if (game.rank === 5) {
      game.score++;
      game.limit += 4;
      burst("nova", 0.5, 0.45, colors[1]);
      if (game.score < trial.goal) stars();
    }
  } else {
    if (!game.nodes.includes(node)) return;
    game.nodes = game.nodes.filter((n) => n !== node);
    game.score++;
    reward();
    burst("hit", node.x, node.y, colors[2]);
  }
  if (game.score >= trial.goal) end(true);
}
function distance(n, x, y) {
  return Math.hypot(((n.x - x) * w) / unit, ((n.y - y) * h) / unit);
}
function nearest(x, y, r) {
  return game.nodes
    .filter((n) => trial.id !== "stars" || n.rank >= game.rank)
    .map((n) => [distance(n, x, y), n])
    .sort((a, b) => a[0] - b[0])
    .find((v) => v[0] <= r)?.[1];
}
const syllables = ["slash", "ward", "nova"];
function melody() {
  const notes = Array.from({ length: game.score + 2 }, () =>
    Math.floor(Math.random() * 3),
  );
  game.echo = { notes, index: 0, playing: true, next: game.elapsed + 0.85 };
}
function sing(note) {
  const word = syllables[note];
  burst(word, 0.28 + note * 0.22, 0.49, colors[note]);
  sound.tone([329.63, 440, 659.25][note], 0.52, 0, 0.45, "triangle");
  shout(wings.model ? byId.get(verse()[note]).name : word.toUpperCase());
}
function answer(spell) {
  const e = game.echo;
  if (e.playing) return;
  const note = syllables.indexOf(spell);
  sing(note);
  if (note !== e.notes[e.index]) {
    damage();
    if (scene === "fight") {
      e.index = 0;
      e.playing = true;
      e.next = game.elapsed + 0.95;
      shout("Listen again");
    }
    return;
  }
  if (++e.index === e.notes.length) {
    game.score++;
    if (game.score === trial.goal) {
      end(true);
      return;
    }
    melody();
    shout("Verse complete!");
  }
}
function cast(spell) {
  if (scene !== "fight") return;
  if (trial.id === "echo") {
    answer(spell);
    return;
  }
  if (spell === "ward") {
    if (game.wardCd > 0) return;
    game.ward = 0.85;
    game.wardCd = 2.1;
    burst("ward", 0.5, 0.66, colors[1]);
    soundFx("ward");
  } else if (spell === "nova") {
    if (game.energy < 3) {
      shout("Land hits to charge Nova");
      return;
    }
    game.energy = 0;
    burst("nova", aim.x, aim.y, colors[0]);
    soundFx("nova");
    if (trial.id === "stars") {
      game.limit += 4;
      shout("Starlight · +4 seconds");
    } else if (trial.id === "mirror") {
      if (game.exposed > 0) strike(game.nodes[0], 3);
      else {
        game.exposed = 1.6;
        shout("Nova broke the seal!");
      }
    } else {
      for (const n of [...game.nodes]) {
        if (scene === "fight") {
          game.nodes = game.nodes.filter((v) => v !== n);
          game.score++;
          burst("hit", n.x, n.y, colors[2]);
          if (game.score >= trial.goal) end(true);
        }
      }
    }
  } else {
    if (game.slashCd > 0) return;
    game.slashCd = 0.18;
    burst("slash", aim.x, aim.y);
    soundFx("slash");
    strike(nearest(aim.x, aim.y, trial.id === "mirror" ? 0.105 : 0.066));
  }
  if (scene === "fight") hud();
}
function update(dt) {
  const g = game;
  g.elapsed += dt;
  combat.tick(g);
  if (scene !== "fight") return;
  const motionDt = combat.slow > g.elapsed ? dt * 0.32 : dt;
  if (trial.id === "stars")
    g.limit += combat.stall > g.elapsed ? dt : dt - motionDt;
  if (trial.id === "stars" && g.ward > 0) g.limit += Math.min(dt, g.ward);
  for (const k of ["ward", "wardCd", "slashCd", "exposed"])
    g[k] = Math.max(0, g[k] - dt);
  if (trial.id === "echo") {
    const e = g.echo;
    if (e.playing && g.elapsed >= e.next) {
      if (e.index < e.notes.length) {
        sing(e.notes[e.index++]);
        e.next = g.elapsed + 0.85;
      } else {
        e.index = 0;
        e.playing = false;
        shout("Your turn");
      }
    }
  } else if (trial.id === "ninja") {
    g.next -= motionDt;
    if (g.next <= 0 && g.score + g.nodes.length < trial.goal) {
      g.next = Math.max(0.62, 1.25 - g.score * 0.04);
      g.nodes.push(make(random(0.19, 0.81), random(0.31, 0.62), 4.6));
    }
    for (const n of [...g.nodes]) {
      if (n.frozen > g.elapsed || n.airUntil > g.elapsed) continue;
      n.age += motionDt;
      n.x = n.bx + 0.055 * Math.sin(n.phase + n.age * 1.5);
      n.y = n.by + 0.035 * Math.cos(n.age * 1.8 + n.phase);
      if (n.age >= n.life) {
        if (g.ward > 0) {
          strike(n);
          shout("Deflected!");
        } else {
          g.nodes = g.nodes.filter((a) => a !== n);
          damage();
        }
        if (scene !== "fight") return;
      }
    }
  } else if (trial.id === "mirror") {
    if (g.exposed === 0) {
      if (combat.stall <= g.elapsed && !(g.nodes[0].airUntil > g.elapsed))
        g.cycle += motionDt;
      if (g.cycle >= 3.05) {
        g.cycle = 0;
        if (g.ward > 0) {
          g.reflections++;
          g.exposed = 2;
          reward();
          burst("nova", 0.51, 0.39, colors[1]);
          shout("Reflected! Slash the mask");
        } else damage();
      }
    }
  } else if (g.elapsed >= g.limit) {
    end(false);
    return;
  }
  if (
    scene === "fight" &&
    Math.floor(g.elapsed * 12) !== Math.floor((g.elapsed - dt) * 12)
  )
    hud();
}
function stopInput() {
  down = false;
  stopVoice();
  stopCam();
}
function pause() {
  if (scene !== "fight") return;
  stopInput();
  scene = "paused";
  $("panel").hidden = false;
  $("hud").hidden = $("pause").hidden = true;
  $("eyebrow").textContent = trial.name;
  $("headline").textContent = "Flight paused";
  $("report").textContent = "Resume when you are ready.";
  $("primary").textContent = "Resume";
}
function menu() {
  stopInput();
  scene = "menu";
  game = null;
  trial = null;
  particles = [];
  events = [];
  $("menu").hidden = false;
  $("hud").hidden = $("pause").hidden = $("panel").hidden = true;
}
$("primary").onclick = () => {
  if (scene === "paused") {
    scene = "fight";
    $("panel").hidden = true;
    $("hud").hidden = $("pause").hidden = false;
    previous = performance.now();
  } else begin(trial);
};
$("return").onclick = menu;
$("pause").onclick = pause;
$("mute").onclick = () => {
  sound.start();
  $("mute").textContent = sound.toggle() ? "Sound on" : "Sound off";
};
for (const [i, id] of ["blade", "ward", "nova"].entries())
  $(id).onclick = () => cast(["slash", "ward", "nova"][i]);
function sweep(x, y) {
  const dx = ((aim.x - x) * w) / unit,
    dy = ((aim.y - y) * h) / unit,
    len = dx * dx + dy * dy;
  if (!len || game.slashCd > 0) return;
  const targets = game.nodes.filter((n) => {
    const along = clamp(
      ((((n.x - x) * w) / unit) * dx + (((n.y - y) * h) / unit) * dy) / len,
      0,
      1,
    );
    return distance(n, x + (aim.x - x) * along, y + (aim.y - y) * along) < 0.05;
  });
  if (trial.id === "ninja" && targets.length) {
    game.slashCd = 0.18;
    soundFx("slash");
    burst("slash", aim.x, aim.y);
    for (const n of targets) strike(n);
  } else cast("slash");
}
function pointer(e) {
  aim.x = e.clientX / w;
  aim.y = e.clientY / h;
}
canvas.onpointerdown = (e) => {
  if (scene !== "fight") return;
  canvas.setPointerCapture(e.pointerId);
  pointer(e);
  dragX = aim.x;
  dragY = aim.y;
  down = true;
  if (trial.id === "echo") {
    down = false;
    cast(syllables[clamp(Math.round((aim.x - 0.28) / 0.22), 0, 2)]);
  } else cast("slash");
};
canvas.onpointermove = (e) => {
  pointer(e);
  if (
    scene === "fight" &&
    down &&
    Math.hypot((aim.x - dragX) * w, (aim.y - dragY) * h) > unit * 0.035
  ) {
    sweep(dragX, dragY);
    dragX = aim.x;
    dragY = aim.y;
  }
};
canvas.onpointerup = canvas.onpointercancel = () => (down = false);
addEventListener("keydown", (e) => {
  if (scene !== "fight" || e.repeat) return;
  if (e.code === "Escape") {
    pause();
    return;
  }
  if (e.code === "Space" && e.target.tagName === "BUTTON") e.target.blur();
  if (e.code === "KeyQ" || e.code === "KeyR") {
    e.preventDefault();
    useArt(slots[e.code.slice(-1)]);
    return;
  }
  if (["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(e.code)) {
    e.preventDefault();
    const a = game.nodes.filter(
      (n) => trial.id !== "stars" || n.rank >= game.rank,
    );
    if (!a.length) return;
    const idx = a.findIndex((n) => n.id === focusId),
      delta = ["ArrowLeft", "ArrowUp"].includes(e.code) ? -1 : 1;
    const n = a[(idx + delta + a.length) % a.length] || a[0];
    focusId = n.id;
    aim.x = n.x;
    aim.y = n.y;
    return;
  }
  const spell = { Space: "slash", KeyW: "ward", KeyE: "nova" }[e.code];
  if (spell) {
    e.preventDefault();
    cast(spell);
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
function stopVoice() {
  const rec = recognition;
  recognition = null;
  if (rec) {
    rec.onend = rec.onresult = rec.onerror = null;
    rec.abort();
  }
  $("voice").textContent = "Speak spells";
}
$("voice").onclick = () => {
  if (recognition) {
    stopVoice();
    return;
  }
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) {
    notice("Voice unavailable here. Use Space, W and E or the spell buttons.");
    return;
  }
  const rec = new Speech();
  recognition = rec;
  rec.lang = "en-US";
  rec.continuous = true;
  rec.interimResults = false;
  rec.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (!e.results[i].isFinal) continue;
      const words =
        e.results[i][0].transcript
          .toLowerCase()
          .match(/\b(slash|ward|nova)\b/g) || [];
      for (const word of words) cast(word);
    }
  };
  rec.onerror = (e) => {
    notice("Voice: " + e.error + ". Spell buttons are ready.");
    stopVoice();
  };
  rec.onend = stopVoice;
  try {
    rec.start();
    $("voice").textContent = "Voice on · stop";
    notice(
      "Say “Slash”, “Ward”, or “Nova”. Your browser handles speech recognition.",
    );
  } catch {
    stopVoice();
    notice("Microphone unavailable.");
  }
};
function stopCam() {
  handEpoch++;
  signs.reset();
  lastSignTime = -Infinity;
  wings.stop();
  $("cam").srcObject = null;
  $("preview").hidden = true;
  $("hand").disabled = false;
  $("hand").textContent = "Use hand";
  $("dojoCam").disabled = false;
  $("dojoCam").textContent = "Start camera";
}
const signs = new HandSigns(),
  practiced = new Set();
let selectedSign = book[0],
  lastSignTime = -Infinity,
  resumeAfterDojo = false;
function actionName(sign) {
  return arts.get(sign.id).name;
}
function chooseSign(sign) {
  selectedSign = sign;
  demoStart = performance.now();
  $("lessonName").textContent = sign.name + " · " + actionName(sign);
  $("lessonHint").textContent = sign.hint + " " + arts.get(sign.id).hint;
  $("lessonResult").textContent = "Try this sign.";
  for (const b of $("signList").children)
    b.setAttribute("aria-pressed", String(b.dataset.sign === sign.id));
}
for (const sign of book) {
  const b = document.createElement("button");
  b.dataset.sign = sign.id;
  b.textContent = sign.name;
  b.onclick = () => chooseSign(sign);
  $("signList").append(b);
}
function openDojo() {
  resumeAfterDojo = scene === "fight";
  if (resumeAfterDojo) pause();
  $("dojoFeed").append($("preview"));
  chooseSign(selectedSign);
  $("progress").textContent =
    practiced.size + " / " + book.length + " practiced";
  $("dojo").showModal();
}
$("school").onclick = $("guideSigns").onclick = openDojo;
$("closeDojo").onclick = () => $("dojo").close();
$("dojo").addEventListener("close", () => {
  stopCam();
  document.body.append($("preview"));
  if (resumeAfterDojo && scene === "paused") $("primary").click();
  resumeAfterDojo = false;
});
function readSigns(slots, pressed) {
  const cam = $("cam");
  paintHands($("bones"), cam, slots, pressed, false);
  const now = performance.now(),
    id = signs.read(slots[0], now, cam.videoWidth / cam.videoHeight || 1);
  if (id) {
    const sign = byId.get(id);
    lastSignTime = now;
    $("signStatus").textContent = sign.name + " · " + actionName(sign);
    if ($("dojo").open) {
      if (id === selectedSign.id) {
        practiced.add(id);
        $("signList")
          .querySelector('[data-sign="' + id + '"]')
          .classList.add("learned");
        $("lessonResult").textContent = "Matched! " + sign.name;
        $("progress").textContent =
          practiced.size + " / " + book.length + " practiced";
      } else
        $("lessonResult").textContent =
          "Detected " + sign.name + ". Try " + selectedSign.name + ".";
    } else if (scene === "fight") {
      useArt(id);
    }
  } else if (!slots[0] || now - lastSignTime > 1500) {
    $("signStatus").textContent = slots[0]
      ? "Tracking · hold a pose or move"
      : "Show your hand";
  }
}
$("dojoCam").onclick = $("hand").onclick = async () => {
  if (wings.stream) {
    stopCam();
    return;
  }
  const token = ++handEpoch;
  $("hand").disabled = true;
  $("dojoCam").disabled = true;
  try {
    await wings.enable(
      $("cam"),
      (x, y) => {
        aim.x = x;
        aim.y = y;
      },
      () => {},
      false,
      readSigns,
      () => {
        $("preview").hidden = false;
      },
    );
    if (token === handEpoch) {
      $("hand").textContent = "Hand on · stop";
      $("dojoCam").textContent = "Stop camera";
      notice(
        "Punch up to launch. Punch down before the spirit lands for Skyfall.",
      );
    }
  } catch {
    if (token === handEpoch) {
      stopCam();
      notice("Camera unavailable. Use the pointer to aim.");
      if ($("dojo").open)
        $("lessonResult").textContent =
          "Camera unavailable. Allow camera access in your browser and try again.";
    }
  } finally {
    if (token === handEpoch) $("dojoCam").disabled = $("hand").disabled = false;
  }
};

function line(x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function ring(x, y, r, color, width, start = 0, end = tau) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), start, end);
  ctx.stroke();
}
function shape(points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
function rune(x, y, r, color, ticks, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ring(0, 0, r, color, 1.4);
  for (let j = 0; j < ticks; j++) {
    ctx.rotate(tau / ticks);
    line(r * 0.88, 0, r * 1.08, 0, color, 2);
    if (j % 2 === 0)
      shape(
        [
          [r * 0.98, 0],
          [r * 1.12, -2],
          [r * 1.22, 0],
          [r * 1.12, 2],
        ],
        color,
      );
  }
  ctx.restore();
}
function mask(x, y, size, boss, exposed) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  const gem = exposed ? "#ffcf78" : boss ? "#df8bff" : "#87f6ea";
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    shape(
      [
        [0, 0.87],
        [0.71, 0.29],
        [0.83, -0.46],
        [0.52, -0.37],
        [0.62, -1.02],
        [0.25, -0.6],
        [0, -0.68],
      ],
      "#33213e",
    );
    shape(
      [
        [0, 0.7],
        [0.58, 0.2],
        [0.68, -0.34],
        [0.37, -0.32],
        [0.49, -0.79],
        [0.16, -0.43],
        [0, -0.52],
      ],
      side < 0 ? "#a6a0ba" : "#e6d6cd",
    );
    shape(
      [
        [0, -0.49],
        [0.25, -0.33],
        [0.3, -0.06],
        [0.12, 0.02],
        [0, 0.34],
      ],
      side < 0 ? "#655875" : "#a393a6",
    );
    shape(
      [
        [0.12, -0.09],
        [0.53, -0.24],
        [0.4, -0.02],
        [0.19, 0.05],
      ],
      "#23182d",
    );
    line(0.19, -0.015, 0.44, -0.145, gem, 0.047);
    shape(
      [
        [0.17, 0.24],
        [0.44, 0.13],
        [0.3, 0.36],
        [0.12, 0.45],
      ],
      "#59445d",
    );
    if (boss) {
      shape(
        [
          [0.45, -0.57],
          [0.92, -0.74],
          [1.08, -1.25],
          [0.94, -0.33],
          [0.55, -0.2],
        ],
        side < 0 ? "#a35c91" : "#e8a19a",
      );
      line(0.45, 0.48, 0.78, 0.76, gem, 0.035);
      ring(0.8, 0.86, 0.1, gem, 0.035);
    }
    ctx.restore();
  }
  ctx.restore();
}
// The nova's paper dragon is a tapered spiral, drawn tail-first so the head
// and the overlapping scales travel together as the shockwave expands.
function dragon(r, k, tint) {
  ctx.save();
  const head = k * 5.4 - 0.8;
  for (let i = 0; i <= 22; i++) {
    const u = i / 22,
      a = head - (1 - u) * 3.6;
    const radius = r * (0.52 + 0.25 * u);
    ctx.save();
    ctx.translate(Math.cos(a) * radius, Math.sin(a) * radius * 0.62);
    ctx.rotate(Math.atan2(Math.cos(a) * 0.62, -Math.sin(a)));
    const size =
      unit * (0.006 + 0.024 * u) * Math.sin((Math.min(1, k * 7) * Math.PI) / 2);
    ctx.scale(size, size);
    shape(
      [
        [-1.1, 0],
        [-0.2, -0.64],
        [0.74, -0.17],
        [0.97, 0.22],
        [0, 0.52],
      ],
      i % 2 ? tint : "#f2e5b6",
    );
    shape(
      [
        [-0.62, -0.2],
        [-0.98, -1.14],
        [0.38, -0.31],
      ],
      "#fff7d0",
    );
    if (i === 22) {
      shape(
        [
          [-1, -0.04],
          [-0.6, -1.13],
          [0.48, -0.72],
          [1.75, -0.12],
          [0.6, 0.29],
          [-0.48, 0.47],
        ],
        "#ffe4a2",
      );
      shape(
        [
          [-0.54, -0.64],
          [-1.46, -1.9],
          [-0.15, -0.89],
        ],
        tint,
      );
      line(0.05, -0.53, 0.43, -0.44, "#341c45", 0.13);
      line(0.96, 0.06, 1.87, 0.41, tint, 0.09);
    }
    ctx.restore();
  }
  ctx.restore();
}
function effects(dt) {
  for (const p of particles) {
    p.age += dt;
    p.x += (p.vx * dt * unit) / w;
    p.y += (p.vy * dt * unit) / h;
    p.vy += dt * 0.13;
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    line(
      p.x * w,
      p.y * h,
      p.x * w - p.vx * unit * 0.037,
      p.y * h - p.vy * unit * 0.037,
      p.color,
      2,
    );
  }
  particles = particles.filter((p) => p.age < p.life);
  ctx.globalAlpha = 1;
  for (const e of events) {
    e.age += dt;
    const k = Math.min(1, e.age / e.life),
      x = e.x * w,
      y = e.y * h;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(e.angle);
    ctx.globalAlpha = (1 - k) ** 0.8;
    if (e.kind === "slash") {
      const len = unit * (0.055 + 0.21 * Math.sin((k * Math.PI) / 2));
      ctx.shadowBlur = 16;
      ctx.shadowColor = e.color;
      shape(
        [
          [-len, 8],
          [0, -5],
          [len, -14],
          [len * 0.22, 0],
          [-len * 0.64, 9],
        ],
        "#fff4c8",
      );
      line(-len * 0.6, 15, len * 0.72, -3, e.color, 2);
      ctx.beginPath();
      ctx.moveTo(-len, 10);
      ctx.quadraticCurveTo(len * 0.18, -len * 0.55, len, -14);
      ctx.quadraticCurveTo(len * 0.1, -len * 0.38, -len, 10);
      ctx.fillStyle = e.color;
      ctx.fill();
    } else if (e.kind === "nova") {
      const r = (0.04 + 0.5 * k) * unit;
      dragon(r, k, e.color);
      ctx.shadowBlur = 14;
      ctx.shadowColor = e.color;
      rune(0, 0, r, e.color, 18, k);
      ring(0, 0, r * 0.77, "#fff6d2", 2);
      for (let j = 0; j < 8; j++) {
        ctx.rotate(tau / 8);
        shape(
          [
            [r * 0.43, 0],
            [r * 0.78, -3],
            [r * 1.16, 0],
            [r * 0.7, 2],
          ],
          e.color,
        );
      }
    } else {
      const r = unit * (0.015 + 0.12 * k);
      ring(0, 0, r, e.color, 2 + (1 - k) * 4);
      if (e.kind === "ward") rune(0, 0, r * 0.8, e.color, 8, k);
    }
    ctx.restore();
  }
  events = events.filter((e) => e.age < e.life);
}
function paint(dt) {
  ctx.clearRect(0, 0, w, h);
  const playing = scene === "fight" || scene === "paused" || scene === "result";
  if (playing && game) {
    const g = game;
    if (trial.id === "ninja") {
      const glow = g.chain >= 3 ? "#ac708f" : "#714761";
      ctx.save();
      ctx.translate(w * 0.51, h * 0.64);
      ctx.scale(unit * 0.32, unit * 0.32);
      for (const sign of [-1, 1]) {
        shape(
          [
            [sign * 0.87, 0.04],
            [sign * 0.79, 0.04],
            [sign * 0.84, -0.68],
            [sign * 0.91, -0.68],
          ],
          "#352438",
        );
      }
      shape(
        [
          [-1.1, -0.72],
          [-0.72, -0.66],
          [0.72, -0.66],
          [1.1, -0.72],
          [1.03, -0.61],
          [0.68, -0.56],
          [-0.68, -0.56],
          [-1.03, -0.61],
        ],
        glow,
      );
      line(-0.92, -0.44, 0.92, -0.44, glow, 0.045);
      line(-0.05, -0.57, -0.05, -0.44, glow, 0.042);
      ctx.restore();
    }
    if (trial.id === "echo") {
      for (let i = 0; i < 3; i++) {
        const x = (0.28 + i * 0.22) * w,
          y = 0.49 * h;
        rune(x, y, unit * 0.058, colors[i], 6 + i, t * (i % 2 ? 0.36 : -0.36));
        ctx.fillStyle = "#fff1d0";
        ctx.font = "bold " + Math.max(13, unit * 0.028) + "px monospace";
        ctx.textAlign = "center";
        ctx.fillText(
          wings.model ? byId.get(verse()[i]).name : syllables[i].toUpperCase(),
          x,
          y + 5,
        );
      }
    } else if (trial.id === "mirror") {
      const n = g.nodes[0];
      const x = n.x * w,
        y = n.y * h;
      const exposed = g.exposed > 0;
      rune(x, y, unit * 0.113, exposed ? colors[0] : colors[2], 12, t * 0.26);
      mask(x, y, unit * 0.078, true, exposed);
      const endX = 0.5 * w,
        endY = 0.66 * h;
      rune(
        endX,
        endY,
        unit * 0.047,
        g.ward > 0 ? colors[1] : colors[0],
        6,
        -t * 0.7,
      );
      if (!exposed) {
        const k = clamp((g.cycle - 1.35) / 1.7, 0, 1);
        if (k > 0) {
          const px = x + (endX - x) * k,
            py = y + (endY - y) * k;
          line(x, y, px, py, "#ed8eff5c", 3);
          rune(px, py, unit * 0.019, colors[2], 5, t * 4);
          ctx.fillStyle = "#fff1ff";
          ctx.beginPath();
          ctx.arc(px, py, unit * 0.008, 0, tau);
          ctx.fill();
        }
        if (g.cycle > 2.4) {
          ctx.fillStyle = "#ffdea4";
          ctx.font = "bold 15px monospace";
          ctx.textAlign = "center";
          ctx.fillText("WARD NOW", endX, endY + unit * 0.085);
        }
      }
    } else if (trial.id === "stars") {
      for (let i = 1; i < g.path.length; i++)
        line(
          g.path[i - 1][0] * w,
          g.path[i - 1][1] * h,
          g.path[i][0] * w,
          g.path[i][1] * h,
          colors[1],
          3,
        );
      for (const n of g.nodes) {
        const done = n.rank < g.rank,
          active = n.rank === g.rank,
          x = n.x * w,
          y = n.y * h,
          r = unit * 0.037;
        ctx.globalAlpha = done ? 0.38 : 1;
        rune(
          x,
          y,
          r * (active ? 1.12 : 0.84),
          active ? colors[0] : colors[1],
          4,
          t * 0.4,
        );
        ctx.fillStyle = "#fff3d6";
        ctx.font = "bold " + Math.max(15, r * 0.78) + "px monospace";
        ctx.textAlign = "center";
        ctx.fillText(done ? "✦" : n.rank, x, y + 5);
        ctx.globalAlpha = 1;
      }
    } else
      for (const n of g.nodes) {
        const x = n.x * w,
          y = n.y * h;
        rune(x, y, unit * 0.043, colors[2], 4, -t);
        ring(
          x,
          y,
          unit * 0.052,
          n.life - n.age < 1 ? colors[0] : colors[1],
          2,
          -Math.PI / 2,
          -Math.PI / 2 + tau * Math.max(0, 1 - n.age / n.life),
        );
        mask(x, y, unit * 0.035, false, false);
      }
    if (scene === "fight") {
      const x = aim.x * w,
        y = aim.y * h;
      ring(x, y, unit * 0.019, "#ffefc6", 1.5);
      for (let i = 0; i < 4; i++) {
        const a = (i * tau) / 4 + t * 0.55;
        line(
          x + Math.cos(a) * unit * 0.022,
          y + Math.sin(a) * unit * 0.022,
          x + Math.cos(a) * unit * 0.031,
          y + Math.sin(a) * unit * 0.031,
          colors[0],
          2,
        );
      }
    }
  } else {
    mask(w * 0.75, h * 0.43, unit * 0.089, true, false);
    rune(w * 0.75, h * 0.43, unit * 0.126, colors[2], 14, t * 0.19);
  }
  effects(dt);
  artEffects = artEffects.filter((e) => t - e.born < (e.combo ? 1.55 : 1.05));
  for (const e of artEffects)
    drawArt(ctx, e.id, e.x * w, e.y * h, unit * 0.14, t - e.born, e.combo);
  if (scene === "fight" && trial.id !== "echo") {
    for (const n of game.nodes) {
      const x = n.x * w,
        y = n.y * h;
      if (n.frozen > game.elapsed)
        rune(x, y, unit * 0.055, "#a7ddff", 4, -t * 0.6);
      if (n.marked > game.elapsed)
        ring(
          x,
          y,
          unit * (0.04 + 0.035 * (n.marked - game.elapsed)),
          "#ff698c",
          2,
        );
      if (n.airBase != null) {
        ctx.save();
        ctx.setLineDash([3, 6]);
        line(x, y + unit * 0.036, x, n.airBase * h, "#b6faff", 1.8);
        ctx.restore();
        ctx.fillStyle = "#cfffff";
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.fillText("AIRBORNE", x, y - unit * 0.07);
      }
      if (combat.thread?.n === n && combat.thread.until > game.elapsed)
        line(aim.x * w, aim.y * h, x, y, "#d7a8ec", 1.6);
    }
  }
}
function frame(now) {
  const dt = Math.min(0.09, (now - previous) / 1000);
  previous = now;
  const tick = scene === "paused" ? 0 : dt;
  t += tick;
  stage.fx[2] += tick;
  if (scene === "fight") update(tick);
  if (t > tipTime) $("call").textContent = "";
  if (t > messageTime) $("msg").textContent = "";
  render(stage, scene === "menu" ? 0 : 1, t);
  paint(tick);
  if ($("dojo").open) {
    demoCtx.clearRect(0, 0, 240, 112);
    drawArt(
      demoCtx,
      selectedSign.id,
      120,
      68,
      43,
      Math.min(0.98, ((now - demoStart) / 1000) % 1.4),
    );
  }
  requestAnimationFrame(frame);
}
for (const o of trials) {
  const b = document.createElement("button");
  b.className = "trial";
  b.disabled = true;
  b.dataset.mode = o.id;
  b.innerHTML =
    '<span class="sigil">' +
    o.icon +
    "</span><b>" +
    o.name +
    "</b><span>" +
    o.description +
    "</span>";
  b.onclick = () => {
    b.blur();
    begin(o);
  };
  $("trials").append(b);
}
try {
  render = await openStage(
    $("world"),
    () => {
      pause();
      $("headline").textContent = "Graphics disconnected";
      $("report").textContent = "Reload to reopen the arena.";
      $("primary").disabled = true;
    },
    "rift.wgsl",
  );
  document.querySelectorAll(".trial").forEach((b) => (b.disabled = false));
  $("load").textContent = "Free solo trials · Mouse, touch, keys or webcam";
  requestAnimationFrame(frame);
} catch (e) {
  $("load").textContent = e.message;
}
